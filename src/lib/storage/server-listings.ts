import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { withBodyOverride } from "@/lib/workflow-email-body";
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
  const temporary = LISTINGS_FILE + "." + randomUUID() + ".tmp";
  try {
    await fs.writeFile(temporary, JSON.stringify(listings, null, 2), { encoding: "utf8", mode: 0o600, flag: "wx" });
    await fs.rename(temporary, LISTINGS_FILE);
  } finally { await fs.rm(temporary, { force: true }); }
}

export async function getListingById(id: string): Promise<Listing | null> {
  const listings = await readAllListings();
  return listings.find((l) => l.id === id) ?? null;
}

let writes: Promise<unknown> = Promise.resolve();
function serialize<T>(operation: () => Promise<T>): Promise<T> {
  const result = writes.then(operation);
  writes = result.catch(() => undefined);
  return result;
}

export async function saveListing(listing: Listing): Promise<Listing> {
  return serialize(async () => {
  const normalized = normalizeListing(listing);
  const listings = await readAllListings();
  const idx = listings.findIndex((l) => l.id === normalized.id);
  if (idx >= 0) {
    // Full-listing saves must not replace independently saved email drafts.
    normalized.workflowEmailBodyOverrides = listings[idx].workflowEmailBodyOverrides ?? {};
    listings[idx] = normalized;
  }
  else listings.push(normalized);
  await writeAllListings(listings);
  return normalized;
  });
}

export async function deleteListing(id: string): Promise<void> {
  return serialize(async () => {
  const listings = await readAllListings();
  await writeAllListings(listings.filter((l) => l.id !== id));
  });
}

export async function replaceAllListings(listings: Listing[]): Promise<number> {
  return serialize(async () => {
    const existing = await readAllListings();
    const merged = new Map(existing.map(l => [l.id, l]));
    for (const item of listings.map(normalizeListing)) if (!merged.has(item.id)) merged.set(item.id, item);
    await writeAllListings([...merged.values()]);
    return merged.size;
  });
}

export async function saveWorkflowEmailBody(id: string, key: string, value: string | null): Promise<Listing | null> {
  return serialize(async () => {
    const listings = await readAllListings();
    const index = listings.findIndex(l => l.id === id);
    if (index < 0) return null;
    const updated = withBodyOverride(listings[index], key, value);
    listings[index] = updated;
    await writeAllListings(listings);
    return updated;
  });
}
