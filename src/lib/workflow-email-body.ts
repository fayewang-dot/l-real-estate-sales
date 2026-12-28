import { stripLegacySignature } from "@/lib/signature/format";
import type { Listing } from "@/types/listing";

export const MAX_EMAIL_BODY_LENGTH = 100_000;
const KINDS = new Set(["ad-fee","offer-instruction","offer-signed-deposit","deposit-payment","accountant-deposit-receipt","sold-update","pre-settlement","vendor-bank","accountant-deposit"]);

export function validEmailBodyKey(key: unknown): key is string {
  return typeof key === "string" && (KINDS.has(key) || /^inline:[^\x00-\x1f]{1,200}$/.test(key));
}

export function bodyOverride(listing: Listing, key: string): string | null {
  const value = listing.workflowEmailBodyOverrides?.[key];
  return typeof value === "string" ? value : null;
}

export function withBodyOverride(listing: Listing, key: string, value: string | null): Listing {
  const overrides = { ...listing.workflowEmailBodyOverrides };
  if (value === null) delete overrides[key];
  else overrides[key] = value;
  return { ...listing, workflowEmailBodyOverrides: overrides, updatedAt: new Date().toISOString() };
}

export function composeEmailBody(template: string, override: string | null, additional = ""): string {
  const body = stripLegacySignature(override ?? template);
  return additional.trim() ? `${body}\n\n${additional.trim()}` : body;
}
