import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { NextResponse } from "next/server";
import { clearGmailTokens } from "@/lib/gmail/session";

export async function POST() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  await clearGmailTokens();
  return NextResponse.json({ ok: true });
}
