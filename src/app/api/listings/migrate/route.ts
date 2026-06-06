import { NextRequest, NextResponse } from "next/server";
import type { Listing } from "@/types/listing";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import {
  readAllListings,
  replaceAllListings,
} from "@/lib/storage/server-listings";
import { normalizeListing } from "@/lib/storage/normalize-listing";

export async function POST(req: NextRequest) {
  const { response } = await requirePortalSession();
  if (response) return response;

  let body: { listings?: Listing[] };
  try {
    body = (await req.json()) as { listings?: Listing[] };
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const incoming = Array.isArray(body.listings) ? body.listings : [];
  if (incoming.length === 0) {
    return NextResponse.json({ imported: 0 });
  }

  const existing = await readAllListings();
  const byId = new Map(existing.map((l) => [l.id, l]));

  for (const item of incoming) {
    const normalized = normalizeListing(item);
    if (!byId.has(normalized.id)) {
      byId.set(normalized.id, normalized);
    }
  }

  const merged = Array.from(byId.values());
  await replaceAllListings(merged);

  return NextResponse.json({
    imported: merged.length - existing.length,
    total: merged.length,
  });
}
