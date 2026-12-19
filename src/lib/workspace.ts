import type { ListingOwner } from "@/types/listing";

export const WORKSPACES: ListingOwner[] = ["faye", "june", "justin"];

export const WORKSPACE_LABELS: Record<string, string> = {
  faye: "Faye",
  june: "June",
  justin: "Justin",
  sales: "June",
};

export function workspacePath(owner: ListingOwner): string {
  return `/${owner}`;
}

export function isListingOwner(value: string): value is ListingOwner {
  return /^[a-z0-9][a-z0-9-]*$/.test(value) && value !== "summary";
}
