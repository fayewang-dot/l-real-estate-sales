"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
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
import type { Listing, ListingLifecycleStatus, ListingOwner } from "@/types/listing";
import { useListings } from "@/lib/hooks/use-listings";
import { listingRepo } from "@/lib/storage";
import { workflowProgress } from "@/lib/workflow";
import { WORKSPACE_LABELS, workspacePath } from "@/lib/workspace";

type ListView = "mine" | "other" | "all";

function ListingCard({
  listing,
  showOwner,
  onStatusChange,
}: {
  listing: Listing;
  showOwner: boolean;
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
          {showOwner && (
            <p className="mt-1 text-xs text-slate-400">
              {WORKSPACE_LABELS[listing.owner]}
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

function WorkspaceListingsContent({ workspace }: { workspace: ListingOwner }) {
  const { listings, loading, refresh } = useListings();
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewArchived = searchParams.get("view") === "archived";
  const listView = (searchParams.get("list") as ListView) || "mine";
  const other: ListingOwner = workspace === "faye" ? "sales" : "faye";
  const basePath = workspacePath(workspace);

  const filtered = useMemo(() => {
    let rows = listings.filter((l) =>
      viewArchived ? isListingArchived(l) : !isListingArchived(l)
    );
    if (listView === "mine") rows = rows.filter((l) => l.owner === workspace);
    else if (listView === "other") rows = rows.filter((l) => l.owner === other);
    return rows;
  }, [listings, viewArchived, listView, workspace, other]);

  const createListing = async () => {
    const listing = createEmptyListing({ owner: workspace });
    await listingRepo.save(listing);
    await refresh();
    router.push(`/listings/${listing.id}`);
  };

  const saveListing = async (listing: Listing) => {
    await listingRepo.save(listing);
    await refresh();
  };

  const tabClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium ${
      active
        ? "bg-brand-600 text-white"
        : "border border-surface-border bg-white text-slate-600 hover:bg-slate-50"
    }`;

  const listHref = (view: ListView) =>
    view === "mine" ? basePath : `${basePath}?list=${view}`;

  return (
    <>
      <PageHeader
        title={`${WORKSPACE_LABELS[workspace]} listings`}
        description={
          viewArchived
            ? "Archived properties"
            : `${WORKSPACE_LABELS[workspace]} workspace — add and manage listings`
        }
        backHref="/portal"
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
        <Link href={listHref("mine")} className={tabClass(listView === "mine" && !viewArchived)}>
          {WORKSPACE_LABELS[workspace]} / 我的
        </Link>
        <Link
          href={listView === "other" && !viewArchived ? `${basePath}?list=other` : `${basePath}?list=other`}
          className={tabClass(listView === "other" && !viewArchived)}
        >
          {WORKSPACE_LABELS[other]} / 对方
        </Link>
        <Link
          href={`${basePath}?list=all`}
          className={tabClass(listView === "all" && !viewArchived)}
        >
          All / 全部
        </Link>
        <Link
          href={`${basePath}?view=archived`}
          className={tabClass(viewArchived)}
        >
          Archived / 已归档
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading listings…</p>
      ) : filtered.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-slate-600">
            {viewArchived ? "No archived listings." : "No listings in this view."}
          </p>
          {!viewArchived && listView === "mine" && (
            <button type="button" className="btn-primary mt-4" onClick={createListing}>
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
              showOwner={listView === "all" || listView === "other"}
              onStatusChange={saveListing}
            />
          ))}
        </ul>
      )}
    </>
  );
}

export function WorkspaceListingsPage({ workspace }: { workspace: ListingOwner }) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <WorkspaceListingsContent workspace={workspace} />
    </Suspense>
  );
}
