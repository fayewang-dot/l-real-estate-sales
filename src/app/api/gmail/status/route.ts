import { readSignature, signatureVersion } from "@/lib/signature/storage";
import { NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { getGmailTokens } from "@/lib/gmail/session";
import { availableSenders } from "@/lib/gmail/team-send";
import { isRailwayEnvironment } from "@/lib/gmail/oauth-storage";
export async function GET() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  const tokens = await getGmailTokens();
  const oauthConnected = Boolean(tokens?.refresh_token);
  const oauthConfigured = Boolean(getGoogleOAuthConfig());
  const senders = await availableSenders();
  const signatures = Object.fromEntries(senders.map(email=>[email, readSignature(email)]));
  const signatureVersions = Object.fromEntries(Object.entries(signatures).map(([email,signature])=>[email,signatureVersion(signature)]));
  return NextResponse.json({ senders, signatures, signatureVersions, teamSendEnabled: tokens?.team_send_enabled === true, configured: oauthConfigured, mode: oauthConfigured ? "oauth" : "none", connected: senders.length > 0, canSend: senders.length > 0, smtpOk: false, oauthConfigured, oauthConnected, railway: isRailwayEnvironment(), email: tokens?.email ?? null, loginEmail: session.email }, {headers:{"Cache-Control":"no-store"}});
}
