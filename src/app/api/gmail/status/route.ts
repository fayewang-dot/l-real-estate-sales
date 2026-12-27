import { NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { getGmailTokens } from "@/lib/gmail/session";
import { isRailwayEnvironment } from "@/lib/gmail/oauth-storage";
export async function GET() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  const tokens = await getGmailTokens();
  const oauthConnected = Boolean(tokens?.refresh_token);
  const oauthConfigured = Boolean(getGoogleOAuthConfig());
  return NextResponse.json({ configured: oauthConfigured, mode: oauthConfigured ? "oauth" : "none", connected: oauthConnected, canSend: oauthConnected, smtpOk: false, oauthConfigured, oauthConnected, railway: isRailwayEnvironment(), email: tokens?.email ?? null, loginEmail: session.email });
}
