import { getGoogleOAuthConfig } from "./config";
import { sendGmailMessage } from "./client";
import { getGmailTokens, sameEmail } from "./session";

/** Workflow messages use only the authenticated employee's verified Gmail mailbox. */
export async function sendWorkflowEmail(options: {
  to: string | string[];
  subject: string;
  body: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
}): Promise<{ messageId?: string; mode: "smtp" | "oauth" }> {
  const tokens = await getGmailTokens();
  if (!tokens?.email) throw new Error("Connect your own Gmail mailbox in Settings first");
  if (options.from && !sameEmail(options.from, tokens.email)) throw new Error("Sender must match connected mailbox");
  const result = await sendGmailMessage(tokens, {
    ...options,
    to: Array.isArray(options.to) ? options.to.join(", ") : options.to,
    from: tokens.email,
  });
  // Do not re-persist tokens after a send: a concurrent disconnect must stay disconnected.
  return { messageId: result.messageId, mode: "oauth" };
}
export const sendAdvertisingEmail = sendWorkflowEmail;
export function getActiveSendMode(): "smtp" | "oauth" | "none" {
  return getGoogleOAuthConfig() ? "oauth" : "none";
}
