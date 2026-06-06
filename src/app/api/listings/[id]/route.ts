import { NextRequest, NextResponse } from "next/server";
import type { Listing } from "@/types/listing";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import {
  deleteListing,
  getListingById,
  readAllListings,
  saveListing,
} from "@/lib/storage/server-listings";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, context: RouteContext) {
  const { response } = await requirePortalSession();
  if (response) return response;

  const { id } = await context.params;
  const listing = await getListingById(id);
  if (!listing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ listing });
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const { response } = await requirePortalSession();
  if (response) return response;

  const { id } = await context.params;
  let body: Listing;
  try {
    body = (await req.json()) as Listing;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (body.id !== id) {
    return NextResponse.json({ error: "ID mismatch" }, { status: 400 });
  }

  const listing = await saveListing(body);
  return NextResponse.json({ listing });
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  const { response } = await requirePortalSession();
  if (response) return response;

  const { id } = await context.params;
  const existing = await getListingById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await deleteListing(id);
  return NextResponse.json({ ok: true });
}
