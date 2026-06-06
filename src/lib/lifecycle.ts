import type { Listing, ListingLifecycleStatus } from "@/types/listing";
import { createAuditEntry } from "./listing-factory";

const CAMPAIGN_LIVE = "Campaign live" as const;
const OFFER_SIGNED = "Offer signed" as const;
const UNCONDITIONAL = "Unconditional checked" as const;
const SETTLEMENT = "Settlement complete" as const;

export const LIFECYCLE_STATUSES: ListingLifecycleStatus[] = [
  "pre_market",
  "on_market",
  "conditional_sold",
  "unconditional_sold",
  "settled",
  "archived",
];

export const LIFECYCLE_LABELS: Record<
  ListingLifecycleStatus,
  { en: string; zh: string }
> = {
  pre_market: { en: "Pre-market", zh: "没上市" },
  on_market: { en: "On market", zh: "上市" },
  conditional_sold: { en: "Conditional sold", zh: "有条件成交" },
  unconditional_sold: { en: "Unconditional sold", zh: "无条件成交" },
  settled: { en: "Settled", zh: "已交割" },
  archived: { en: "Archived", zh: "已归档" },
};

export function lifecycleLabelEn(status: ListingLifecycleStatus): string {
  return LIFECYCLE_LABELS[status].en;
}

/** Distinct badge colours per lifecycle stage */
export const LIFECYCLE_BADGE_CLASS: Record<ListingLifecycleStatus, string> = {
  pre_market:
    "bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-300 font-medium",
  on_market:
    "bg-sky-100 text-sky-900 ring-1 ring-inset ring-sky-400 font-medium",
  conditional_sold:
    "bg-orange-100 text-orange-950 ring-1 ring-inset ring-orange-400 font-medium",
  unconditional_sold:
    "bg-violet-100 text-violet-950 ring-1 ring-inset ring-violet-400 font-medium",
  settled:
    "bg-emerald-100 text-emerald-900 ring-1 ring-inset ring-emerald-500 font-medium",
  archived:
    "bg-neutral-200 text-neutral-700 ring-1 ring-inset ring-neutral-400 font-medium",
};

/** Derive lifecycle from workflow stages (ignores archived / manual). */
export function deriveLifecycleStatus(listing: Listing): ListingLifecycleStatus {
  const done = listing.completedStages;

  if (done.includes(SETTLEMENT)) return "settled";
  if (done.includes(UNCONDITIONAL)) return "unconditional_sold";
  if (done.includes(OFFER_SIGNED)) return "conditional_sold";
  if (done.includes(CAMPAIGN_LIVE)) return "on_market";
  return "pre_market";
}

export function isListingArchived(listing: Listing): boolean {
  return listing.lifecycleStatus === "archived" || Boolean(listing.archivedAt);
}

/** Apply auto lifecycle from workflow unless manual or archived. */
export function syncListingLifecycle(listing: Listing): Listing {
  if (listing.lifecycleStatus === "archived" || listing.archivedAt) {
    return listing.lifecycleStatus === "archived"
      ? listing
      : {
          ...listing,
          lifecycleStatus: "archived",
        };
  }

  if (listing.lifecycleStatusManual) {
    return listing;
  }

  const next = deriveLifecycleStatus(listing);
  if (next === listing.lifecycleStatus) {
    return listing;
  }

  return { ...listing, lifecycleStatus: next };
}

export function archiveListing(listing: Listing): Listing {
  const now = new Date().toISOString();
  return {
    ...listing,
    lifecycleStatus: "archived",
    lifecycleStatusManual: true,
    archivedAt: now,
    updatedAt: now,
    auditTrail: [
      ...listing.auditTrail,
      createAuditEntry("Listing archived", "Moved to archived list"),
    ],
  };
}

export function unarchiveListing(listing: Listing): Listing {
  const now = new Date().toISOString();
  const base = {
    ...listing,
    lifecycleStatusManual: false,
    archivedAt: "",
    updatedAt: now,
  };
  const synced = syncListingLifecycle({
    ...base,
    lifecycleStatus: deriveLifecycleStatus(base),
  });
  return {
    ...synced,
    auditTrail: [
      ...listing.auditTrail,
      createAuditEntry(
        "Listing unarchived",
        `Status restored to ${LIFECYCLE_LABELS[synced.lifecycleStatus].en}`
      ),
    ],
  };
}

export function setLifecycleStatusManual(
  listing: Listing,
  status: ListingLifecycleStatus
): Listing {
  const now = new Date().toISOString();
  const isArchive = status === "archived";

  return {
    ...listing,
    lifecycleStatus: status,
    lifecycleStatusManual: true,
    archivedAt: isArchive ? listing.archivedAt || now : "",
    updatedAt: now,
    auditTrail: [
      ...listing.auditTrail,
      createAuditEntry(
        "Lifecycle status changed",
        `Set to ${LIFECYCLE_LABELS[status].en} (manual)`
      ),
    ],
  };
}

export function resetLifecycleToAuto(listing: Listing): Listing {
  const synced = syncListingLifecycle({
    ...listing,
    lifecycleStatusManual: false,
    archivedAt: "",
    lifecycleStatus: deriveLifecycleStatus(listing),
  });
  return {
    ...synced,
    auditTrail: [
      ...listing.auditTrail,
      createAuditEntry(
        "Lifecycle status auto",
        `Following workflow → ${LIFECYCLE_LABELS[synced.lifecycleStatus].en}`
      ),
    ],
  };
}
