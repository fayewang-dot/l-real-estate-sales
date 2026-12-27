import { getGoogleOAuthConfig } from "./config";
import { sendGmailMessage } from "./client";
import { resolveAuthorizedSender } from "./team-send";
import { auditSend, newAuditId } from "./send-audit";

/** Explicitly authorized sender; OAuth token never leaves the server. */
export async function sendWorkflowEmail(options: {
  to: string | string[]; subject: string; body: string; from?: string;
  cc?: string | string[]; bcc?: string | string[];
}): Promise<{ messageId?: string; mode: "smtp" | "oauth"; sender: string; actor: string }> {
  const { actor, sender, tokens } = await resolveAuthorizedSender(options.from);
  const id = newAuditId();
  // Fail closed before Gmail if we cannot record who requested the send.
  auditSend({ id, actor, sender, status: "attempt" });
  let result;
  try {
    result = await sendGmailMessage(tokens, {
      ...options, to: Array.isArray(options.to) ? options.to.join(", ") : options.to, from: sender,
    });
  } catch (error) {
    try { auditSend({ id, actor, sender, status: "failed" }); } catch { console.error("Gmail audit write failed"); }
    throw error;
  }
  // Avoid an accidental duplicate send if only the post-send log fails.
  try { auditSend({ id, actor, sender, status: "sent", messageId: result.messageId }); } catch { console.error("Gmail audit write failed after send"); }
  return { messageId: result.messageId, mode: "oauth", sender, actor };
}
export const sendAdvertisingEmail = sendWorkflowEmail;
export function getActiveSendMode(): "smtp" | "oauth" | "none" {
  return getGoogleOAuthConfig() ? "oauth" : "none";
}
