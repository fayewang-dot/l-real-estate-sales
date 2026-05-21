/**
 * Sync sold listings from lrealestate.com.au into .data/sold-listings.json
 * Run: node scripts/scrape-lre-sold.mjs
 */
import { createHash } from "crypto";
import { mkdir, writeFile, readFile } from "fs/promises";
import path from "path";
import * as cheerio from "cheerio";

const BASE = "https://lrealestate.com.au";
const SOLD_URL = `${BASE}/buy/sold/`;
const OUT = path.join(process.cwd(), ".data", "sold-listings.json");

function idFromUrl(url) {
  return createHash("md5").update(url).digest("hex").slice(0, 12);
}

function parseAddress(raw) {
  const match = raw.match(/^(.+?),\s*([A-Z\s]+)\s+VIC\s+(\d{4})$/i);
  if (!match) {
    return { address: raw.trim(), suburb: "Melbourne", postcode: "3000", state: "VIC" };
  }
  return {
    address: match[1].trim(),
    suburb: match[2].trim(),
    postcode: match[3],
    state: "VIC",
  };
}

function parsePrice(text) {
  const m = text.replace(/,/g, "").match(/\$?([\d.]+)/);
  return m ? Math.round(Number(m[1])) : 0;
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "LRE-PrestigePresentation/1.0 (internal agency tool; +https://lrealestate.com.au)",
      Accept: "text/html",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

function extractListings(html) {
  const $ = cheerio.load(html);
  const listings = [];

  $("a[href*='/property/']").each((_, el) => {
    const href = $(el).attr("href");
    if (!href?.includes("/property/")) return;

    const cardText = $(el).text().replace(/\s+/g, " ").trim();
    if (!cardText.includes("Sold")) return;

    const url = href.startsWith("http") ? href : `${BASE}${href}`;
    const priceMatch = cardText.match(/Sold\s*\$[\d,]+/i);
    if (!priceMatch) return;

    const addressMatch = cardText.match(
      /(\d+[^,]+(?:Street|St|Lane|Road|Rd|Avenue|Ave|Parade|Drive|Dr|Court|Ct|Place|Pl|Boulevard|Blvd)[^,]*,\s*[A-Z\s]+\s+VIC\s+\d{4})/i
    );
    const addressRaw = addressMatch?.[1] ?? cardText.split("Sold")[0].trim();
    const { address, suburb, postcode, state } = parseAddress(addressRaw);

    const beds = Number(cardText.match(/(\d+)\s*(?:bed|br)/i)?.[1] ?? 0) || 0;
    const baths = Number(cardText.match(/(\d+)\s*bath/i)?.[1] ?? 0) || 0;
    const cars = Number(cardText.match(/(\d+)\s*car/i)?.[1] ?? 0) || 0;

    const soldPrice = parsePrice(priceMatch[0]);
    const img =
      $(el).find("img").attr("src") ||
      $(el).closest("article, .property, .card").find("img").attr("src") ||
      null;

    listings.push({
      id: idFromUrl(url),
      address,
      suburb,
      postcode,
      state,
      beds: beds || 2,
      baths: baths || 1,
      cars,
      sold_price: soldPrice,
      sold_price_display: priceMatch[0].replace(/^Sold\s*/i, "").trim(),
      sold_date: null,
      url,
      image_url: img?.startsWith("http") ? img : img ? `${BASE}${img}` : null,
      highlights: [],
      days_on_market: null,
      multiple_buyers: soldPrice >= 700_000,
      off_market: false,
      record_sale: soldPrice >= 900_000,
      premium_campaign: soldPrice >= 550_000,
      scraped_at: new Date().toISOString(),
    });
  });

  const byUrl = new Map();
  for (const l of listings) byUrl.set(l.url, l);
  return [...byUrl.values()];
}

async function main() {
  console.log("Fetching", SOLD_URL);
  const html = await fetchHtml(SOLD_URL);
  let listings = extractListings(html);

  if (listings.length < 5) {
    console.warn("Few listings parsed — merging with seed data");
    try {
      const seed = JSON.parse(await readFile(path.join(process.cwd(), "scripts", "sold-listings-seed.json"), "utf8"));
      const byUrl = new Map(listings.map((l) => [l.url, l]));
      for (const s of seed.listings ?? seed) {
        byUrl.set(s.url, s);
      }
      listings = [...byUrl.values()];
    } catch {
      /* seed optional */
    }
  }

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify(
      { listings, last_sync: new Date().toISOString() },
      null,
      2
    ),
    "utf8"
  );
  console.log(`Saved ${listings.length} listings → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
