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
      setListing(current => current?.id === updated.id ? { ...updated, workflowEmailBodyOverrides: current.workflowEmailBodyOverrides } : updated);
    },
    []
  );

  const applyEmailBody = useCallback((updated: Listing, emailKey: string) => {
    setListing(current => {
      if (!current || current.id !== updated.id) return current;
      const overrides = { ...current.workflowEmailBodyOverrides };
      const body = updated.workflowEmailBodyOverrides?.[emailKey];
      if (typeof body === "string") overrides[emailKey] = body;
      else delete overrides[emailKey];
      return { ...current, workflowEmailBodyOverrides: overrides, updatedAt: updated.updatedAt };
    });
  }, []);
  return { listing, loading, refresh, save, applyEmailBody };
}
