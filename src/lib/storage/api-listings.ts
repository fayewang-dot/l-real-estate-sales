import type { Listing } from "@/types/listing";
import type { ListingRepository } from "./types";

async function parseJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      typeof data === "object" && data && "error" in data && data.error
        ? String(data.error)
        : `Request failed (${res.status})`
    );
  }
  return data;
}

export const apiListingRepository: ListingRepository = {
  async getAll() {
    const data = await parseJson<{ listings: Listing[] }>(
      await fetch("/api/listings", { cache: "no-store" })
    );
    return data.listings;
  },

  async getById(id: string) {
    const res = await fetch(`/api/listings/${id}`, { cache: "no-store" });
    if (res.status === 404) return null;
    const data = await parseJson<{ listing: Listing }>(res);
    return data.listing;
  },

  async save(listing: Listing) {
    await parseJson<{ listing: Listing }>(
      await fetch(`/api/listings/${listing.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(listing),
      })
    );
  },

  async delete(id: string) {
    await parseJson<{ ok: boolean }>(
      await fetch(`/api/listings/${id}`, { method: "DELETE" })
    );
  },
};

const MIGRATION_FLAG = "sales-os-listings-migrated";

export async function migrateLocalListingsIfNeeded(): Promise<void> {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(MIGRATION_FLAG)) return;

  const raw = localStorage.getItem("sales-os-listings");
  if (!raw) {
    localStorage.setItem(MIGRATION_FLAG, "1");
    return;
  }

  try {
    const listings = JSON.parse(raw) as Listing[];
    if (!Array.isArray(listings) || listings.length === 0) {
      localStorage.setItem(MIGRATION_FLAG, "1");
      return;
    }

    const res = await fetch("/api/listings/migrate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listings }),
    });
    if (res.ok) localStorage.setItem(MIGRATION_FLAG, "1");
  } catch {
    // Retry on next load
  }
}
