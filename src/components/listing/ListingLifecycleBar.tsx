"use client";

import type { Listing, ListingLifecycleStatus } from "@/types/listing";
import {
  LIFECYCLE_STATUSES,
  archiveListing,
  lifecycleLabelEn,
  resetLifecycleToAuto,
  setLifecycleStatusManual,
  unarchiveListing,
} from "@/lib/lifecycle";
import { LifecycleBadge } from "./LifecycleBadge";

export function ListingLifecycleBar({
  listing,
  onUpdate,
}: {
  listing: Listing;
  onUpdate: (listing: Listing) => void | Promise<void>;
}) {
  const isArchived = listing.lifecycleStatus === "archived";

  const handleStatusChange = async (status: ListingLifecycleStatus) => {
    if (status === listing.lifecycleStatus) return;
    const next =
      status === "archived"
        ? archiveListing(listing)
        : setLifecycleStatusManual(listing, status);
    await onUpdate(next);
  };

  const handleArchive = async () => {
    if (
      !confirm(
        "Archive this listing? It will move to the Archived page but all data is kept."
      )
    ) {
      return;
    }
    await onUpdate(archiveListing(listing));
  };

  const handleUnarchive = async () => {
    await onUpdate(unarchiveListing(listing));
  };

  const handleAuto = async () => {
    await onUpdate(resetLifecycleToAuto(listing));
  };

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Lifecycle status</h2>
        <LifecycleBadge status={listing.lifecycleStatus} />
      </div>

      <div>
        <label className="label">Status</label>
        <select
          className="input text-sm"
          value={listing.lifecycleStatus}
          onChange={(e) =>
            handleStatusChange(e.target.value as ListingLifecycleStatus)
          }
          disabled={isArchived}
        >
          {LIFECYCLE_STATUSES.filter((s) => s !== "archived").map((s) => (
            <option key={s} value={s}>
              {lifecycleLabelEn(s)}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          {listing.lifecycleStatusManual
            ? "Manual — workflow changes will not update this status."
            : "Auto — updates when you complete key workflow steps."}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {!listing.lifecycleStatusManual && !isArchived && (
          <span className="text-xs text-slate-500 self-center">
            Follows workflow
          </span>
        )}
        {listing.lifecycleStatusManual && !isArchived && (
          <button
            type="button"
            className="btn-secondary text-xs py-1.5 px-3"
            onClick={handleAuto}
          >
            Reset to auto
          </button>
        )}
        {!isArchived ? (
          <button
            type="button"
            className="btn-secondary text-xs py-1.5 px-3"
            onClick={handleArchive}
          >
            Archive
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary text-xs py-1.5 px-3"
            onClick={handleUnarchive}
          >
            Unarchive
          </button>
        )}
      </div>

      {listing.archivedAt && (
        <p className="text-xs text-slate-500">
          Archived {new Date(listing.archivedAt).toLocaleString("en-AU")}
        </p>
      )}
    </div>
  );
}
