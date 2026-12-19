import {
  getGmailConnectionMode,
  getGoogleOAuthConfig,
  getSmtpConfig,
} from "./config";
import { sendGmailMessage } from "./client";
import { sendViaSmtp } from "./smtp";
import { getGmailTokens, setGmailTokens } from "./session";
import { isRailwayEnvironment } from "./oauth-storage";

/** Sends any workflow email (ad fee, offer, settlement, etc.) via OAuth or SMTP. */
export async function sendWorkflowEmail(options: {
  to: string | string[];
  subject: string;
  body: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
}): Promise<{ messageId?: string; mode: "smtp" | "oauth" }> {
  const tokens = await getGmailTokens();
  const smtp = getSmtpConfig();

  if (tokens?.refresh_token || tokens?.access_token) {
    try {
      const to = Array.isArray(options.to) ? options.to.join(", ") : options.to;
      const result = await sendGmailMessage(tokens, {
        to,
        subject: options.subject,
        body: options.body,
        from: options.from,
        cc: options.cc,
        bcc: options.bcc,
      });
      if (result.refreshed) {
        await setGmailTokens(result.refreshed);
      }
      return { messageId: result.messageId, mode: "oauth" };
    } catch (oauthErr) {
      if (!smtp || isRailwayEnvironment()) throw oauthErr;
      console.warn(
        "Gmail OAuth send failed, falling back to SMTP:",
        oauthErr instanceof Error ? oauthErr.message : oauthErr
      );
    }
  }

  if (smtp) {
    if (isRailwayEnvironment() && !getGoogleOAuthConfig()) {
      throw new Error(
        "Railway blocks SMTP on Hobby plan. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on Railway, then open Settings → Gmail → Connect with Google."
      );
    }
    if (isRailwayEnvironment()) {
      throw new Error(
        "Railway blocks SMTP on Hobby plan. Open Settings → Gmail → Connect with Google (uses Gmail API over HTTPS)."
      );
    }
    const result = await sendViaSmtp(options);
    return { ...result, mode: "smtp" };
  }

  throw new Error(
    isRailwayEnvironment()
      ? "Gmail not connected. On Railway: set GOOGLE_CLIENT_ID/SECRET, then Settings → Gmail → Connect with Google."
      : "Gmail not set up. Open Settings → Gmail — enter Gmail + App Password (16 chars), or Connect with Google."
  );
}

/** @deprecated use sendWorkflowEmail */
export const sendAdvertisingEmail = sendWorkflowEmail;

export function getActiveSendMode(): "smtp" | "oauth" | "none" {
  return getGmailConnectionMode();
}
