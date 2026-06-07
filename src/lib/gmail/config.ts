import { readEnvLocal } from "./env-file";
import { readVolumeSmtp } from "./smtp-storage";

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
  // 1) Railway / server env (survives redeploy when set as Variables)
  const envUser = process.env.GMAIL_USER?.trim();
  const envPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "").trim();
  if (envUser && envPass) {
    return { user: envUser, appPassword: envPass };
  }

  // 2) Volume at DATA_DIR (survives redeploy; written from Settings → Gmail)
  const volume = readVolumeSmtp();
  if (volume) return volume;

  // 3) Local .env.local (dev)
  const vars = readEnvLocal();
  const user = vars.GMAIL_USER?.trim();
  const appPassword = vars.GMAIL_APP_PASSWORD?.replace(/\s/g, "").trim();
  if (!user || !appPassword) return null;
  return { user, appPassword };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

export function isGmailConfigured(): boolean {
  if (getGoogleOAuthConfig()) return true;
  if (isSmtpConfigured()) return true;
  return false;
}

/** Sync hint only; send path checks OAuth cookies first in send-mail.ts */
export function getGmailConnectionMode(): "smtp" | "oauth" | "none" {
  if (getGoogleOAuthConfig()) return "oauth";
  if (isSmtpConfigured()) return "smtp";
  return "none";
}
