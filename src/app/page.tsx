"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { createEmptyListing } from "@/lib/listing-factory";
import {
  LIFECYCLE_BADGE_CLASS,
  LIFECYCLE_STATUSES,
  archiveListing,
  isListingArchived,
  lifecycleLabelEn,
  setLifecycleStatusManual,
} from "@/lib/lifecycle";
import type { Listing, ListingLifecycleStatus } from "@/types/listing";
import { useListings } from "@/lib/hooks/use-listings";
import { listingRepo } from "@/lib/storage";
import { workflowProgress } from "@/lib/workflow";

function ListingCard({
  listing,
  onStatusChange,
}: {
  listing: Listing;
  onStatusChange: (listing: Listing) => void | Promise<void>;
}) {
  const progress = workflowProgress(listing);
  const address = listing.propertyAddress || "Untitled property";

  const handleStatusChange = async (status: ListingLifecycleStatus) => {
    if (status === listing.lifecycleStatus) return;
    const next =
      status === "archived"
        ? archiveListing(listing)
        : setLifecycleStatusManual(listing, status);
    await onStatusChange(next);
  };

  return (
    <li className="card">
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/listings/${listing.id}`}
          className="min-w-0 flex-1 transition-opacity hover:opacity-80"
        >
          <h2 className="truncate font-medium text-slate-900">{address}</h2>
          {listing.vendorName && (
            <p className="mt-1 truncate text-sm text-slate-500">
              {listing.vendorName}
            </p>
          )}
        </Link>
        <select
          className={`max-w-[9.5rem] shrink-0 cursor-pointer rounded-md border-0 py-0.5 pl-2 pr-1 text-[11px] font-medium leading-tight focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1 ${LIFECYCLE_BADGE_CLASS[listing.lifecycleStatus]}`}
          value={listing.lifecycleStatus}
          aria-label="Listing status"
          onChange={(e) =>
            handleStatusChange(e.target.value as ListingLifecycleStatus)
          }
        >
          {LIFECYCLE_STATUSES.map((status) => (
            <option key={status} value={status}>
              {lifecycleLabelEn(status)}
            </option>
          ))}
        </select>
      </div>

      <Link
        href={`/listings/${listing.id}`}
        className="mt-3 block transition-opacity hover:opacity-80"
      >
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="badge bg-brand-50 text-brand-700">{progress}%</span>
          <span>{listing.completedStages.length} stages done</span>
          {listing.purchasePrice && <span>· {listing.purchasePrice}</span>}
        </div>
        <p className="mt-2 text-xs text-slate-400">
          Updated {new Date(listing.updatedAt).toLocaleDateString("en-AU")}
        </p>
      </Link>
    </li>
  );
}

function ListingsDashboardContent() {
  const { listings, loading, refresh } = useListings();
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewArchived = searchParams.get("view") === "archived";

  const filtered = useMemo(
    () =>
      listings.filter((l) =>
        viewArchived ? isListingArchived(l) : !isListingArchived(l)
      ),
    [listings, viewArchived]
  );

  const createListing = async () => {
    const listing = createEmptyListing();
    await listingRepo.save(listing);
    await refresh();
    router.push(`/listings/${listing.id}`);
  };

  const saveListing = async (listing: Listing) => {
    await listingRepo.save(listing);
    await refresh();
  };

  return (
    <>
      <PageHeader
        title={viewArchived ? "Archived listings" : "Listings"}
        description={
          viewArchived
            ? "Completed or archived properties"
            : "Operational dashboard — property sales workflow"
        }
        action={
          !viewArchived ? (
            <button
              type="button"
              className="btn-primary w-full sm:w-auto"
              onClick={createListing}
            >
              + New listing
            </button>
          ) : undefined
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <Link
          href="/"
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            !viewArchived
              ? "bg-brand-600 text-white"
              : "border border-surface-border bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Active / 进行中
        </Link>
        <Link
          href="/?view=archived"
          className={`rounded-lg px-4 py-2 text-sm font-medium ${
            viewArchived
              ? "bg-brand-600 text-white"
              : "border border-surface-border bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Archived / 已归档
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading listings…</p>
      ) : filtered.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-slate-600">
            {viewArchived ? "No archived listings." : "No active listings."}
          </p>
          {!viewArchived && (
            <button
              type="button"
              className="btn-primary mt-4"
              onClick={createListing}
            >
              Create first listing
            </button>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtered.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onStatusChange={saveListing}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export default function ListingsDashboardPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <ListingsDashboardContent />
    </Suspense>
  );
}
