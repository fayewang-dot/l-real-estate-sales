import type { ListingOwner } from "@/types/listing";

export const WORKSPACES: ListingOwner[] = ["faye", "sales"];

export const WORKSPACE_LABELS: Record<ListingOwner, string> = {
  faye: "Faye",
  sales: "Sales",
};

export function workspacePath(owner: ListingOwner): string {
  return `/${owner}`;
}

export function isListingOwner(value: string): value is ListingOwner {
  return value === "faye" || value === "sales";
}
