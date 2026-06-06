import type { ListingLifecycleStatus } from "@/types/listing";
import {
  LIFECYCLE_BADGE_CLASS,
  lifecycleLabelEn,
} from "@/lib/lifecycle";

export function LifecycleBadge({
  status,
  size = "default",
}: {
  status: ListingLifecycleStatus;
  size?: "default" | "sm";
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full ${size === "sm" ? "px-2 py-0.5 text-[10px]" : "badge px-2.5 py-1 text-xs"} ${LIFECYCLE_BADGE_CLASS[status]}`}
    >
      {lifecycleLabelEn(status)}
    </span>
  );
}
