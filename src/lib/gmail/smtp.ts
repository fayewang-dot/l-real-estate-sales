import { getSmtpConfig } from "./config";
import { createGmailTransport } from "./transport";

export async function sendViaSmtp(options: {
  to: string | string[];
  subject: string;
  body: string;
  from?: string;
  cc?: string | string[];
  bcc?: string | string[];
}): Promise<{ messageId?: string }> {
  const config = getSmtpConfig();
  if (!config) {
    throw new Error("Gmail SMTP not configured");
  }

  const transport = createGmailTransport({
    user: config.user,
    pass: config.appPassword,
  });

  const to = Array.isArray(options.to) ? options.to.join(", ") : options.to;

  const info = await transport.sendMail({
    from: options.from || `Faye Wang <${config.user}>`,
    to,
    cc: options.cc,
    bcc: options.bcc,
    subject: options.subject,
    text: options.body,
  });

  return { messageId: info.messageId };
}
