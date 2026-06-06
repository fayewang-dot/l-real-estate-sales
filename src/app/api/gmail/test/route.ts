import { NextResponse } from "next/server";
import { getSmtpConfig, getGoogleOAuthConfig } from "@/lib/gmail/config";
import { verifySmtpCredentials } from "@/lib/gmail/verify-smtp";
import { getGmailTokens } from "@/lib/gmail/session";

export async function GET() {
  const smtp = getSmtpConfig();
  const oauthConfigured = Boolean(getGoogleOAuthConfig());
  const tokens = await getGmailTokens();
  const oauthConnected = Boolean(tokens?.refresh_token || tokens?.access_token);

  let smtpTest: Awaited<ReturnType<typeof verifySmtpCredentials>> | null = null;
  if (smtp) {
    smtpTest = await verifySmtpCredentials(smtp.user, smtp.appPassword);
  }

  const canSend =
    oauthConnected || (smtpTest?.ok ?? false);

  return NextResponse.json({
    canSend,
    smtp: smtp
      ? {
          email: smtp.user,
          test: smtpTest,
        }
      : null,
    oauth: {
      configured: oauthConfigured,
      connected: oauthConnected,
      email: tokens?.email ?? null,
    },
    recommendation: !canSend
      ? oauthConfigured
        ? "connect_oauth"
        : "new_app_password"
      : oauthConnected
        ? "oauth_ok"
        : "smtp_ok",
  });
}
