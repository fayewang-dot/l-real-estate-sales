import { readEnvLocal } from "./env-file";

export const GMAIL_SCOPES = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/userinfo.email",
];

function isRealCredential(value: string | undefined): boolean {
  if (!value?.trim()) return false;
  const v = value.trim().toLowerCase();
  if (v.includes("your-client-id") || v.includes("your-client-secret")) {
    return false;
  }
  if (v === "change-me" || v.startsWith("change-me-to")) return false;
  return true;
}

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ??
    "http://localhost:3000/api/auth/google/callback";

  if (!isRealCredential(clientId) || !isRealCredential(clientSecret)) {
    return null;
  }

  return { clientId: clientId!.trim(), clientSecret: clientSecret!.trim(), redirectUri };
}

export interface SmtpConfig {
  user: string;
  appPassword: string;
}

export function getSmtpConfig(): SmtpConfig | null {
  const vars = readEnvLocal();
  const user = vars.GMAIL_USER ?? process.env.GMAIL_USER;
  const appPassword =
    vars.GMAIL_APP_PASSWORD ?? process.env.GMAIL_APP_PASSWORD;
  if (!user?.trim() || !appPassword?.trim()) return null;
  return {
    user: user.trim(),
    appPassword: appPassword.replace(/\s/g, "").trim(),
  };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export function isGmailConfigured(): boolean {
  return getGoogleOAuthConfig() !== null || isSmtpConfigured();
}

/** Sync hint only; send path checks OAuth cookies first in send-mail.ts */
export function getGmailConnectionMode(): "smtp" | "oauth" | "none" {
  if (getGoogleOAuthConfig()) return "oauth";
  if (isSmtpConfigured()) return "smtp";
  return "none";
}
