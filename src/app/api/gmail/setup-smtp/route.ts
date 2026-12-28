import { NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
async function disabled() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  return NextResponse.json({ error: "Shared SMTP disabled; connect your own Google mailbox." }, { status: 405 });
}
export async function POST() { return disabled(); }
export async function DELETE() { return disabled(); }
