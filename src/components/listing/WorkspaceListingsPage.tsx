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
import type { Listing, ListingLifecycleStatus, ListingOwner } from "@/types/listing";
import { useListings } from "@/lib/hooks/use-listings";
import { listingRepo } from "@/lib/storage";
import { workflowProgress } from "@/lib/workflow";
import { WORKSPACE_LABELS, workspacePath } from "@/lib/workspace";

type ListView = "mine" | "other" | "all";

const DASHBOARD_SECTIONS: Array<{
  status: ListingLifecycleStatus;
  title: string;
  description: string;
}> = [
  { status: "pre_market", title: "Pre-market", description: "Preparing to list" },
  { status: "on_market", title: "On market", description: "Currently being marketed" },
  {
    status: "conditional_sold",
    title: "Conditional sold",
    description: "Waiting for conditions to become unconditional",
  },
  {
    status: "unconditional_sold",
    title: "Unconditional sold",
    description: "Waiting for settlement",
  },
  { status: "settled", title: "Settled", description: "Settlement completed" },
];

function dateOnly(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function daysFromToday(value: string): number | null {
  const date = dateOnly(value);
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((date.getTime() - today.getTime()) / 86400000);
}

function formatDate(value: string): string {
  const date = dateOnly(value);
  return date ? date.toLocaleDateString("en-AU") : "Date not entered";
}

function calendarUrl(listing: Listing, kind: "unconditional" | "settlement") {
  const date = kind === "unconditional" ? listing.unconditionalDate : listing.settlementDate;
  if (!date) return null;
  const end = new Date(`${date}T00:00:00`);
  end.setDate(end.getDate() + 1);
  const dateEnd = end.toISOString().slice(0, 10).replace(/-/g, "");
  const dateStart = date.replace(/-/g, "");
  const title = kind === "unconditional" ? "Unconditional date" : "Settlement";
  const text = `${title} - ${listing.propertyAddress || "Property"}`;
  const details = `Vendor: ${listing.vendorName || ""}\nBuyer: ${listing.buyerName || ""}\nProperty: ${listing.propertyAddress || ""}`;
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(text)}&dates=${dateStart}/${dateEnd}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(listing.propertyAddress)}`;
}

function dueLabel(days: number | null, dateLabel: string): string | null {
  if (days === null) return null;
  if (days < 0) return `Overdue (${dateLabel})`;
  if (days === 0) return `Today (${dateLabel})`;
  if (days === 1) return `Tomorrow (${dateLabel})`;
  if (days <= 3) return `Due in ${days} days (${dateLabel})`;
  return null;
}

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
  const dateRows = [
    { kind: "unconditional" as const, label: "Unconditional date", value: listing.unconditionalDate },
    { kind: "settlement" as const, label: "Settlement date", value: listing.settlementDate },
  ];
  const dateTone = (value: string) => {
    const days = daysFromToday(value);
    if (days === null) return "text-slate-500";
    if (days < 0 || days === 0) return "font-semibold text-red-700";
    if (days <= 3) return "font-semibold text-amber-700";
    return "text-slate-500";
  };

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
        <div className="mt-2 space-y-1">
          {dateRows.map((row) => {
            const days = daysFromToday(row.value);
            const reminder = dueLabel(days, formatDate(row.value));
            return (
              <p key={row.kind} className={`text-xs ${dateTone(row.value)}`}>
                {row.label}: {formatDate(row.value)}${reminder ? ` — ${reminder}` : ""}
              </p>
            );
          })}
        </div>
      </Link>
      {dateRows.some((row) => row.value) && (
        <div className="mt-2 flex flex-wrap gap-3">
          {dateRows.filter((row) => row.value).map((row) => (
            <a
              key={row.kind}
              className="text-xs font-medium text-brand-700 underline"
              href={calendarUrl(listing, row.kind) ?? "#"}
              target="_blank"
              rel="noreferrer"
            >
              Add {row.kind} to Google Calendar
            </a>
          ))}
        </div>
      )}
    </li>
  );
}

function DashboardSection({
  title,
  description,
  listings,
  showOwner,
  onStatusChange,
}: {
  title: string;
  description: string;
  listings: Listing[];
  showOwner: boolean;
  onStatusChange: (listing: Listing) => void | Promise<void>;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{description}</p>
        </div>
        <span className="text-xs text-slate-400">{listings.length}</span>
      </div>
      {listings.length === 0 ? (
        <p className="rounded-lg border border-dashed border-surface-border px-3 py-3 text-xs text-slate-400">
          No listings
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {listings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              showOwner={showOwner}
              onStatusChange={onStatusChange}
            />
          ))}
        </ul>
      )}
    </section>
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

  const grouped = useMemo(() => {
    const sortByRelevantDate = (status: ListingLifecycleStatus) => (a: Listing, b: Listing) => {
      const field = status === "settled" ? "settlementDate" : "unconditionalDate";
      const aTime = dateOnly(a[field])?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bTime = dateOnly(b[field])?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return aTime - bTime || b.updatedAt.localeCompare(a.updatedAt);
    };
    return DASHBOARD_SECTIONS.map((section) => ({
      ...section,
      listings: filtered
        .filter((listing) => listing.lifecycleStatus === section.status)
        .sort(section.status === "conditional_sold" || section.status === "unconditional_sold" || section.status === "settled" ? sortByRelevantDate(section.status) : (a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    }));
  }, [filtered]);

  const dueSoon = useMemo(
    () =>
      filtered.filter((listing) => {
        if (listing.lifecycleStatus !== "conditional_sold" && listing.lifecycleStatus !== "unconditional_sold") return false;
        const date = listing.lifecycleStatus === "conditional_sold" ? listing.unconditionalDate : listing.settlementDate;
        const days = daysFromToday(date);
        return days !== null && days <= 3;
      }),
    [filtered]
  );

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
      ) : viewArchived ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtered.map((listing) => (
            <ListingCard key={listing.id} listing={listing} showOwner={listView === "all" || listView === "other"} onStatusChange={saveListing} />
          ))}
        </ul>
      ) : (
        <div className="space-y-6">
          {dueSoon.length > 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
              <p className="font-semibold">Upcoming actions</p>
              <p className="mt-1 text-xs">These unconditional and settlement dates are today or within 3 days. Contact the solicitor early where needed.</p>
            </div>
          )}
          {grouped.map((section) => (
            <DashboardSection key={section.status} title={section.title} description={section.description} listings={section.listings} showOwner={listView === "all" || listView === "other"} onStatusChange={saveListing} />
          ))}
        </div>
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
