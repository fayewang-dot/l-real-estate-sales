"use client";

import { useCallback, useEffect, useState } from "react";
import type { Listing } from "@/types/listing";
import { listingRepo } from "@/lib/storage";
import { migrateLocalListingsIfNeeded } from "@/lib/storage/api-listings";

export function useListings() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      await migrateLocalListingsIfNeeded();
      const data = await listingRepo.getAll();
      setListings(data);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { listings, loading, refresh };
}

export function useListing(id: string | undefined) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!id) {
      setListing(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await listingRepo.getById(id);
      setListing(data);
    } catch {
      setListing(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(
    async (updated: Listing) => {
      await listingRepo.save(updated);
      setListing(updated);
    },
    []
  );

  return { listing, loading, refresh, save };
}
