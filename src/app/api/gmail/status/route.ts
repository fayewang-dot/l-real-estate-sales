import { NextResponse } from "next/server";
import {
  getSmtpConfig,
  isGmailConfigured,
  getGoogleOAuthConfig,
} from "@/lib/gmail/config";
import { getGmailTokens } from "@/lib/gmail/session";
import { verifySmtpCredentials } from "@/lib/gmail/verify-smtp";

export async function GET() {
  const tokens = await getGmailTokens();
  const smtp = getSmtpConfig();
  const oauthConnected = Boolean(
    tokens?.refresh_token || tokens?.access_token
  );

  let smtpOk = false;
  let smtpHint: string | undefined;
  if (smtp) {
    const v = await verifySmtpCredentials(smtp.user, smtp.appPassword);
    smtpOk = v.ok;
    if (!v.ok) smtpHint = v.hint;
  }

  const connected = oauthConnected || smtpOk;

  return NextResponse.json({
    configured: isGmailConfigured(),
    mode: oauthConnected ? "oauth" : smtpOk ? "smtp" : getGoogleOAuthConfig() ? "oauth" : "smtp",
    connected,
    canSend: connected,
    smtpOk,
    smtpHint,
    oauthConfigured: Boolean(getGoogleOAuthConfig()),
    email: tokens?.email ?? smtp?.user ?? null,
  });
}
