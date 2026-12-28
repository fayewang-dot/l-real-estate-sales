import { NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { verifyConnectedMailbox } from "@/lib/gmail/client";
import { getGmailTokens } from "@/lib/gmail/session";
export async function GET() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  const tokens = await getGmailTokens();
  let connected = false;
  if (tokens) {
    try { connected = await verifyConnectedMailbox(tokens); } catch { /* fail closed */ }
  }
  return NextResponse.json({ canSend: connected, smtp: null, oauth: { configured: Boolean(getGoogleOAuthConfig()), connected, email: tokens?.email ?? null }, recommendation: connected ? "oauth_ok" : "connect_oauth" });
}
