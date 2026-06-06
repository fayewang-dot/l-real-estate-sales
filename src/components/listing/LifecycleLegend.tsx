"use client";

import type { ListingLifecycleStatus } from "@/types/listing";
import {
  LIFECYCLE_BADGE_CLASS,
  LIFECYCLE_STATUSES,
  lifecycleLabelEn,
} from "@/lib/lifecycle";

const WORKFLOW_HINT: Record<
  Exclude<ListingLifecycleStatus, "archived">,
  string
> = {
  pre_market: "Before Campaign live",
  on_market: "Campaign live completed",
  conditional_sold: "Offer signed completed",
  unconditional_sold: "Unconditional checked completed",
  settled: "Settlement complete completed",
};

export function LifecycleLegend() {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {LIFECYCLE_STATUSES.map((status) => (
        <span
          key={status}
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs ${LIFECYCLE_BADGE_CLASS[status]}`}
          title={
            status === "archived"
              ? "Manual archive"
              : WORKFLOW_HINT[status as Exclude<ListingLifecycleStatus, "archived">]
          }
        >
          {lifecycleLabelEn(status)}
        </span>
      ))}
    </div>
  );
}
