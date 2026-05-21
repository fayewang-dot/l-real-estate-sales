import { promises as fs } from "fs";
import path from "path";
import { getDataDir } from "@/lib/data-dir";
import type { PropertyInput, SalesRecord } from "@/lib/types";

const DATA_FILE = path.join(getDataDir(), "sales-records.json");
const OVERRIDES_FILE = path.join(getDataDir(), "sales-image-overrides.json");

type Store = { records: SalesRecord[]; lastSync: string | null };
type Overrides = Record<string, { manualImageUrl?: string }>;

const PRESTIGE_SUBURBS = new Set(
  [
    "toorak",
    "south yarra",
    "brighton",
    "malvern",
    "armadale",
    "kew",
    "camberwell",
    "albert park",
    "prahran",
    "hawthorn",
    "melbourne",
    "docklands",
    "southbank",
  ].map((s) => s.toLowerCase())
);

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Store | { listings?: SalesRecord[] };
    if ("records" in parsed && Array.isArray(parsed.records)) return parsed;
    if ("listings" in parsed && parsed.listings) {
      return { records: migrateListings(parsed.listings), lastSync: null };
    }
    return { records: [], lastSync: null };
  } catch {
    return { records: [], lastSync: null };
  }
}

function migrateListings(old: Array<Record<string, unknown>>): SalesRecord[] {
  return old.map((l) => ({
    id: String(l.id ?? ""),
    address: String(l.address ?? ""),
    suburb: String(l.suburb ?? ""),
    propertyType: String(l.propertyType ?? l.property_type ?? "Apartment"),
    bedrooms: Number(l.bedrooms ?? l.beds ?? 0),
    bathrooms: Number(l.bathrooms ?? l.baths ?? 0),
    carSpaces: Number(l.carSpaces ?? l.cars ?? 0),
    landSize: l.landSize != null ? Number(l.landSize) : null,
    internalSize: l.internalSize != null ? Number(l.internalSize) : null,
    soldPrice: Number(l.soldPrice ?? l.sold_price ?? 0),
    soldDate: l.soldDate != null ? String(l.soldDate) : l.sold_date != null ? String(l.sold_date) : null,
    imageUrl: l.imageUrl != null ? String(l.imageUrl) : l.image_url != null ? String(l.image_url) : null,
    manualImageUrl: l.manualImageUrl != null ? String(l.manualImageUrl) : null,
    highlights: Array.isArray(l.highlights) ? (l.highlights as string[]) : [],
    listingUrl: String(l.listingUrl ?? l.url ?? ""),
    agency: String(l.agency ?? "L Real Estate"),
    agent: l.agent != null ? String(l.agent) : null,
    prestigeScore: Number(l.prestigeScore ?? l.prestige_score ?? 0),
    isFeatured: Boolean(l.isFeatured ?? l.record_sale),
    scrapedAt: String(l.scrapedAt ?? l.scraped_at ?? new Date().toISOString()),
  }));
}

async function readOverrides(): Promise<Overrides> {
  try {
    const raw = await fs.readFile(OVERRIDES_FILE, "utf8");
    return JSON.parse(raw) as Overrides;
  } catch {
    return {};
  }
}

export async function applyOverrides(records: SalesRecord[]): Promise<SalesRecord[]> {
  const overrides = await readOverrides();
  return records.map((r) => {
    const o = overrides[r.id];
    if (!o?.manualImageUrl) return r;
    return { ...r, manualImageUrl: o.manualImageUrl };
  });
}

export async function getAllSalesRecords(): Promise<SalesRecord[]> {
  const store = await readStore();
  return applyOverrides(store.records);
}

export async function getStoreMeta() {
  const store = await readStore();
  const records = await applyOverrides(store.records);
  return { count: records.length, lastSync: store.lastSync };
}

export type SalesFilter = {
  suburb?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  sort?: "prestige" | "price_desc" | "price_asc" | "newest";
  limit?: number;
};

export function filterSalesRecords(
  records: SalesRecord[],
  filter: SalesFilter
): SalesRecord[] {
  let result = [...records];

  if (filter.suburb?.trim()) {
    const s = filter.suburb.toLowerCase();
    result = result.filter((r) => r.suburb.toLowerCase().includes(s));
  }
  if (filter.propertyType?.trim()) {
    const t = filter.propertyType.toLowerCase();
    result = result.filter((r) => r.propertyType.toLowerCase().includes(t));
  }
  if (filter.bedrooms != null && filter.bedrooms > 0) {
    result = result.filter((r) => Math.abs(r.bedrooms - filter.bedrooms!) <= 1);
  }
  if (filter.minPrice != null) {
    result = result.filter((r) => r.soldPrice >= filter.minPrice!);
  }
  if (filter.maxPrice != null) {
    result = result.filter((r) => r.soldPrice <= filter.maxPrice!);
  }

  switch (filter.sort) {
    case "price_desc":
      result.sort((a, b) => b.soldPrice - a.soldPrice);
      break;
    case "price_asc":
      result.sort((a, b) => a.soldPrice - b.soldPrice);
      break;
    case "newest":
      result.sort((a, b) => (b.soldDate ?? "").localeCompare(a.soldDate ?? ""));
      break;
    default:
      result.sort((a, b) => b.prestigeScore - a.prestigeScore);
  }

  return result.slice(0, filter.limit ?? 100);
}

export function matchPrestigeSales(
  records: SalesRecord[],
  input: Pick<PropertyInput, "suburb" | "property_type" | "beds" | "estimate_low" | "estimate_high">,
  selectedIds: string[],
  limit = 6
): SalesRecord[] {
  if (selectedIds.length > 0) {
    const selected = selectedIds
      .map((id) => records.find((r) => r.id === id))
      .filter((r): r is SalesRecord => Boolean(r));
    if (selected.length > 0) return selected.slice(0, limit);
  }

  const suburbNorm = input.suburb.toLowerCase();
  const guideMid = (input.estimate_low + input.estimate_high) / 2;

  return filterSalesRecords(records, { limit: 50 })
    .map((r) => {
      let score = r.prestigeScore;
      if (r.suburb.toLowerCase() === suburbNorm) score += 40;
      else if (r.suburb.toLowerCase().includes(suburbNorm)) score += 20;
      if (Math.abs(r.bedrooms - input.beds) <= 1) score += 15;
      const priceDiff = Math.abs(r.soldPrice - guideMid) / Math.max(guideMid, 1);
      if (priceDiff < 0.25) score += 25;
      else if (priceDiff < 0.4) score += 10;
      if (r.propertyType.toLowerCase().includes(input.property_type.toLowerCase().slice(0, 4)))
        score += 10;
      return { r, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.r);
}

export async function getAgencyTopSales(limit = 4): Promise<SalesRecord[]> {
  const records = await getAllSalesRecords();
  return [...records].sort((a, b) => b.soldPrice - a.soldPrice).slice(0, limit);
}

export function calculatePrestigeScore(record: {
  soldPrice: number;
  suburb: string;
  landSize: number | null;
  propertyType: string;
  soldDate: string | null;
}): number {
  let score = Math.min(record.soldPrice / 100_000, 80);
  if (PRESTIGE_SUBURBS.has(record.suburb.toLowerCase())) score += 20;
  if (record.landSize && record.landSize > 400) score += 10;
  const type = record.propertyType.toLowerCase();
  if (type.includes("house") || type.includes("penthouse")) score += 8;
  if (record.soldDate) {
    const year = Number(record.soldDate.slice(0, 4));
    if (year >= 2025) score += 12;
    else if (year >= 2024) score += 6;
  }
  return Math.round(score);
}

export async function writeSalesRecords(
  records: SalesRecord[],
  lastSync: string
): Promise<void> {
  const dir = path.dirname(DATA_FILE);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify({ records, lastSync }, null, 2),
    "utf8"
  );
}
