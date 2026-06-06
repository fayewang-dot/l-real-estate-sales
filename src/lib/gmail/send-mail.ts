import { getGmailConnectionMode, getSmtpConfig } from "./config";
import { sendGmailMessage } from "./client";
import { sendViaSmtp } from "./smtp";
import { getGmailTokens, setGmailTokens } from "./session";

/** Sends any workflow email (ad fee, offer, settlement, etc.) via OAuth or SMTP. */
export async function sendWorkflowEmail(options: {
  to: string | string[];
  subject: string;
  body: string;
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
      });
      if (result.refreshed) {
        await setGmailTokens(result.refreshed);
      }
      return { messageId: result.messageId, mode: "oauth" };
    } catch (oauthErr) {
      if (!smtp) throw oauthErr;
      console.warn(
        "Gmail OAuth send failed, falling back to SMTP:",
        oauthErr instanceof Error ? oauthErr.message : oauthErr
      );
    }
  }

  if (smtp) {
    const result = await sendViaSmtp(options);
    return { ...result, mode: "smtp" };
  }

  throw new Error(
    "Gmail not set up. Open Settings → Gmail — enter Gmail + App Password (16 chars), or Connect with Google. Enable 2FA first, then create an App Password at myaccount.google.com/apppasswords."
  );
}

/** @deprecated use sendWorkflowEmail */
export const sendAdvertisingEmail = sendWorkflowEmail;

export function getActiveSendMode(): "smtp" | "oauth" | "none" {
  return getGmailConnectionMode();
}
