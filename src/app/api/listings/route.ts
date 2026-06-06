import { NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { readAllListings } from "@/lib/storage/server-listings";

export async function GET() {
  const { response } = await requirePortalSession();
  if (response) return response;

  const listings = await readAllListings();
  listings.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  return NextResponse.json({ listings });
}
