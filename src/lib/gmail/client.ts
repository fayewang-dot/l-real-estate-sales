import MailComposer from "nodemailer/lib/mail-composer";
import path from "path";
import { signatureText, signatureHtml, stripLegacySignature, type EmailSignature } from "@/lib/signature/format";
import { google } from "googleapis";
import { getGoogleOAuthConfig } from "./config";
import { sameEmail, type GmailTokens } from "./session";

export function createOAuth2Client() {
  const config = getGoogleOAuthConfig();
  if (!config) throw new Error("Gmail is not configured");
  return new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri
  );
}

export function getAuthUrl(state: string, email: string): string {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state,
    login_hint: email,
  });
}

export async function exchangeCodeForTokens(code: string) {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: "v2", auth: client });
  const profile = await oauth2.userinfo.get();
  const email = profile.data.email;
  if (!email || profile.data.verified_email !== true || !tokens.access_token) throw new Error("Unverified Google mailbox");
  return {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token ?? undefined,
    expiry_date: tokens.expiry_date ?? undefined,
    email,
    client_id: getGoogleOAuthConfig()!.clientId,
  } satisfies GmailTokens;
}

export async function getAuthorizedClient(stored: GmailTokens) {
  const client = createOAuth2Client();
  client.setCredentials({
    access_token: stored.access_token,
    refresh_token: stored.refresh_token,
    expiry_date: stored.expiry_date,
  });

  if (
    stored.expiry_date &&
    stored.expiry_date < Date.now() + 60_000 &&
    stored.refresh_token
  ) {
    const { credentials } = await client.refreshAccessToken();
    client.setCredentials(credentials);
    return {
      client,
      refreshed: {
        access_token: credentials.access_token!,
        refresh_token: credentials.refresh_token ?? stored.refresh_token,
        expiry_date: credentials.expiry_date ?? undefined,
        email: stored.email,
        client_id: stored.client_id,
      } satisfies GmailTokens,
    };
  }

  return { client, refreshed: null as GmailTokens | null };
}

function encodeMimeMessage(raw: string): string {
  return Buffer.from(raw)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sendGmailMessage(
  stored: GmailTokens,
  options: { to: string; subject: string; body: string; from?: string; cc?: string | string[]; bcc?: string | string[]; signature?: EmailSignature }
): Promise<{ refreshed: GmailTokens | null; messageId?: string }> {
  if (!stored.email || (options.from && !sameEmail(options.from, stored.email))) throw new Error("Sender must match connected mailbox");
  const headers = [options.to, options.subject, ...[options.cc, options.bcc].flatMap(v => Array.isArray(v) ? v : v ? [v] : [])];
  if (headers.some(value => /[\r\n]/.test(value))) throw new Error("Invalid mail header");
  const { client, refreshed } = await getAuthorizedClient(stored);
  const gmail = google.gmail({ version: "v1", auth: client });

  if (options.signature && !sameEmail(options.signature.email, stored.email)) throw new Error("Signature must match connected mailbox");
  const cid = "lre-email-signature-logo";
  const buildSignedMime = async (signature: EmailSignature) => {
    const node = new MailComposer({
    from: stored.email, to: options.to, cc: options.cc, bcc: options.bcc, subject: options.subject,
    text: stripLegacySignature(options.body)+"\n\n"+signatureText(signature),
    html: signatureHtml(options.body,signature,cid),
    attachments: signature.showLogo ? [{filename:"lre-logo.png",path:path.join(process.cwd(),"public","logo","email-signature.png"),cid,contentType:"image/png"}] : [],
    }).compile();
    node.keepBcc = true; // Gmail API needs envelope recipients in the raw MIME.
    return (await node.build()).toString("utf8");
  };
  const mime = options.signature ? await buildSignedMime(options.signature) : [
    `To: ${options.to}`,
    `From: ${stored.email}`,
    ...(options.cc && (Array.isArray(options.cc) ? options.cc.length : options.cc) ? [`Cc: ${Array.isArray(options.cc) ? options.cc.join(", ") : options.cc}`] : []),
    ...(options.bcc && (Array.isArray(options.bcc) ? options.bcc.length : options.bcc) ? [`Bcc: ${Array.isArray(options.bcc) ? options.bcc.join(", ") : options.bcc}`] : []),
    `Subject: ${options.subject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    options.body,
  ].join("\r\n");

  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: encodeMimeMessage(mime) },
  });

  return { refreshed, messageId: res.data.id ?? undefined };
}

/** Provider-side check without sending or reading a message. */
export async function verifyConnectedMailbox(stored: GmailTokens): Promise<boolean> {
  const { client } = await getAuthorizedClient(stored);
  const profile = await google.oauth2({ version: "v2", auth: client }).userinfo.get();
  return profile.data.verified_email === true && sameEmail(profile.data.email ?? undefined, stored.email);
}
