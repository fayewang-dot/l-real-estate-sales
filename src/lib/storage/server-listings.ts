import { promises as fs } from "fs";
import path from "path";
import type { Listing } from "@/types/listing";
import { normalizeListing } from "./normalize-listing";

const DATA_DIR =
  process.env.LISTINGS_DATA_DIR ??
  process.env.DATA_DIR ??
  path.join(process.cwd(), "data");
const LISTINGS_FILE = path.join(DATA_DIR, "listings.json");

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readAllListings(): Promise<Listing[]> {
  try {
    const raw = await fs.readFile(LISTINGS_FILE, "utf8");
    return (JSON.parse(raw) as Listing[]).map(normalizeListing);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw err;
  }
}

async function writeAllListings(listings: Listing[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(LISTINGS_FILE, JSON.stringify(listings, null, 2), "utf8");
}

export async function getListingById(id: string): Promise<Listing | null> {
  const listings = await readAllListings();
  return listings.find((l) => l.id === id) ?? null;
}

export async function saveListing(listing: Listing): Promise<Listing> {
  const normalized = normalizeListing(listing);
  const listings = await readAllListings();
  const idx = listings.findIndex((l) => l.id === normalized.id);
  if (idx >= 0) listings[idx] = normalized;
  else listings.push(normalized);
  await writeAllListings(listings);
  return normalized;
}

export async function deleteListing(id: string): Promise<void> {
  const listings = await readAllListings();
  await writeAllListings(listings.filter((l) => l.id !== id));
}

export async function replaceAllListings(listings: Listing[]): Promise<number> {
  const normalized = listings.map(normalizeListing);
  await writeAllListings(normalized);
  return normalized.length;
}
