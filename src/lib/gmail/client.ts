import { google } from "googleapis";
import { getGoogleOAuthConfig } from "./config";
import type { GmailTokens } from "./session";

export function createOAuth2Client() {
  const config = getGoogleOAuthConfig();
  if (!config) throw new Error("Gmail is not configured");
  return new google.auth.OAuth2(
    config.clientId,
    config.clientSecret,
    config.redirectUri
  );
}

export function getAuthUrl(state: string): string {
  const client = createOAuth2Client();
  return client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state,
  });
}

export async function exchangeCodeForTokens(code: string) {
  const client = createOAuth2Client();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  let email: string | undefined;
  try {
    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const profile = await oauth2.userinfo.get();
    email = profile.data.email ?? undefined;
  } catch {
    /* optional */
  }

  return {
    access_token: tokens.access_token!,
    refresh_token: tokens.refresh_token ?? undefined,
    expiry_date: tokens.expiry_date ?? undefined,
    email,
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
  options: { to: string; subject: string; body: string; from?: string; cc?: string | string[]; bcc?: string | string[] }
): Promise<{ refreshed: GmailTokens | null; messageId?: string }> {
  const { client, refreshed } = await getAuthorizedClient(stored);
  const gmail = google.gmail({ version: "v1", auth: client });

  const mime = [
    `To: ${options.to}`,
    ...(options.from ? [`From: ${options.from}`] : []),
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
