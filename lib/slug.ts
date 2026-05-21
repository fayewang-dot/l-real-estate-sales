import { randomBytes } from "crypto";

export function buildProposalSlug(
  suburb: string,
  address: string
): string {
  const suburbPart = suburb
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24);

  const streetPart = address
    .toLowerCase()
    .replace(/\d+/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 20);

  const suffix = randomBytes(3).toString("hex");
  return [suburbPart || "melbourne", streetPart || "property", suffix]
    .filter(Boolean)
    .join("-");
}
