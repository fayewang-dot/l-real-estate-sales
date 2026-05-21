/**
 * Crawl lrealestate.com.au sold listings — detail pages for accurate images.
 * Run: npm run scrape-sales
 */
import { createHash } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import * as cheerio from "cheerio";

const BASE = "https://lrealestate.com.au";
const SOLD_URL = `${BASE}/buy/sold/`;
const OUT = path.join(process.cwd(), ".data", "sales-records.json");
const OVERRIDES = path.join(process.cwd(), ".data", "sales-image-overrides.json");
const SEED = path.join(process.cwd(), "scripts", "sales-records-seed.json");

const REJECT = /logo|placeholder|default|icon|avatar|profile|brand|favicon|sprite|badge|watermark|agent/i;
const PRESTIGE_SUBURBS = new Set([
  "toorak", "south yarra", "brighton", "malvern", "armadale", "kew",
  "camberwell", "albert park", "melbourne", "docklands", "southbank",
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function idFromUrl(url) {
  return createHash("md5").update(url).digest("hex").slice(0, 12);
}

function prestigeScore(r) {
  let s = Math.min(r.soldPrice / 100_000, 80);
  if (PRESTIGE_SUBURBS.has(r.suburb.toLowerCase())) s += 20;
  if (r.landSize > 400) s += 10;
  if (/house|penthouse/i.test(r.propertyType)) s += 8;
  if (r.soldDate && r.soldDate >= "2025") s += 12;
  return Math.round(s);
}

function rejectUrl(url) {
  if (!url?.trim()) return true;
  return REJECT.test(url.toLowerCase());
}

function absUrl(href) {
  if (!href) return null;
  if (href.startsWith("http")) return href;
  return `${BASE}${href.startsWith("/") ? "" : "/"}${href}`;
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "LRealEstateSales/1.0 (agency internal)",
      Accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
  return res.text();
}

function collectListingUrls(html) {
  const $ = cheerio.load(html);
  const urls = new Set();
  $("a[href*='/property/']").each((_, el) => {
    const href = $(el).attr("href");
    if (href?.includes("/property/")) urls.add(absUrl(href.split("?")[0]));
  });
  return [...urls];
}

function pickImage($, pageUrl) {
  const candidates = [];

  const og = $('meta[property="og:image"]').attr("content");
  if (og) candidates.push(absUrl(og));

  $("[class*='gallery'] img, [class*='slider'] img, [class*='carousel'] img, .property-gallery img, article img").each((_, el) => {
    const src = $(el).attr("src") || $(el).attr("data-src") || $(el).attr("data-lazy-src");
    if (src) candidates.push(absUrl(src));
  });

  $("img").each((_, el) => {
    const src = $(el).attr("src") || $(el).attr("data-src");
    if (src && /upload|media|property|listing|image/i.test(src)) {
      candidates.push(absUrl(src));
    }
  });

  for (const url of candidates) {
    if (url && !rejectUrl(url)) {
      try {
        const u = new URL(url);
        if (u.hostname.includes("lrealestate") || u.pathname.match(/\.(jpg|jpeg|png|webp)/i)) {
          return url;
        }
      } catch {
        /* skip */
      }
    }
  }
  return null;
}

function parseDetail(html, url) {
  const $ = cheerio.load(html);
  const text = $("body").text().replace(/\s+/g, " ");

  const title =
    $("h1").first().text().trim() ||
    $('meta[property="og:title"]').attr("content") ||
    "";
  const addressMatch = title.match(/(.+?),\s*([A-Z\s]+)\s+VIC\s+(\d{4})/i);
  const address = addressMatch?.[1]?.trim() ?? title.split(",")[0]?.trim() ?? "";
  const suburb = addressMatch?.[2]?.trim() ?? "Melbourne";

  const priceMatch = text.match(/Sold\s*\$[\d,]+/i) || text.match(/\$[\d,]+/);
  const soldPrice = priceMatch
    ? Number(priceMatch[0].replace(/[^0-9]/g, ""))
    : 0;

  const beds = Number(text.match(/(\d+)\s*(?:bed|br|bedroom)/i)?.[1] ?? 0);
  const baths = Number(text.match(/(\d+)\s*bath/i)?.[1] ?? 0);
  const cars = Number(text.match(/(\d+)\s*car/i)?.[1] ?? 0);

  const typeMatch = text.match(/(apartment|house|townhouse|penthouse|unit|villa)/i);
  const propertyType = typeMatch
    ? typeMatch[1].charAt(0).toUpperCase() + typeMatch[1].slice(1).toLowerCase()
    : "Apartment";

  const imageUrl = pickImage($, url);

  const record = {
    id: idFromUrl(url),
    address,
    suburb,
    propertyType,
    bedrooms: beds || 2,
    bathrooms: baths || 1,
    carSpaces: cars,
    landSize: null,
    internalSize: null,
    soldPrice,
    soldDate: null,
    imageUrl,
    manualImageUrl: null,
    highlights: [],
    listingUrl: url,
    agency: "L Real Estate",
    agent: null,
    prestigeScore: 0,
    isFeatured: soldPrice >= 750_000,
    scrapedAt: new Date().toISOString(),
  };
  record.prestigeScore = prestigeScore(record);
  return record;
}

async function loadOverrides() {
  try {
    return JSON.parse(await readFile(OVERRIDES, "utf8"));
  } catch {
    return {};
  }
}

function applyOverrides(records, overrides) {
  return records.map((r) => {
    const o = overrides[r.id];
    if (o?.manualImageUrl) return { ...r, manualImageUrl: o.manualImageUrl };
    return r;
  });
}

async function main() {
  const maxDetail = Number(process.env.SCRAPE_MAX ?? "30");
  console.log("Listing index:", SOLD_URL);

  let records = [];
  try {
    const indexHtml = await fetchHtml(SOLD_URL);
    const urls = collectListingUrls(indexHtml).slice(0, maxDetail);
    console.log(`Found ${urls.length} property URLs (max ${maxDetail})`);

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      try {
        console.log(`[${i + 1}/${urls.length}] ${url}`);
        const html = await fetchHtml(url);
        const record = parseDetail(html, url);
        if (record.soldPrice > 0 && record.address) records.push(record);
        await sleep(400);
      } catch (e) {
        console.warn("  skip:", e.message);
      }
    }
  } catch (e) {
    console.warn("Index crawl failed:", e.message);
  }

  if (records.length < 3) {
    console.log("Merging seed records");
    try {
      const seed = JSON.parse(await readFile(SEED, "utf8"));
      const byUrl = new Map(records.map((r) => [r.listingUrl, r]));
      for (const s of seed.records ?? []) {
        if (!byUrl.has(s.listingUrl)) byUrl.set(s.listingUrl, s);
      }
      records = [...byUrl.values()];
    } catch {
      /* no seed */
    }
  }

  const overrides = await loadOverrides();
  records = applyOverrides(records, overrides);

  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(
    OUT,
    JSON.stringify({ records, lastSync: new Date().toISOString() }, null, 2),
    "utf8"
  );
  console.log(`Saved ${records.length} records → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
