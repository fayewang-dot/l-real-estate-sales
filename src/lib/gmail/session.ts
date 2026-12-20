import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getPortalSession } from "@/lib/auth/portal-session";
import { getGoogleOAuthConfig } from "./config";
import { clearVolumeOAuthForEmail, readVolumeOAuth, readVolumeOAuthForEmail, writeVolumeOAuthForEmail } from "./oauth-storage";

export const GMAIL_COOKIE = "sales_os_gmail";
export const OAUTH_STATE_COOKIE = "sales_os_oauth_state";
export interface GmailTokens { access_token: string; refresh_token?: string; expiry_date?: number; email?: string; }
function getSecret(): string { return process.env.GMAIL_SESSION_SECRET ?? process.env.GOOGLE_CLIENT_SECRET ?? "dev-only-change-me"; }
function seal(payload: GmailTokens): string { const data = Buffer.from(JSON.stringify(payload)).toString("base64url"); const sig = createHmac("sha256", getSecret()).update(data).digest("base64url"); return data + "." + sig; }
function unseal(token: string): GmailTokens | null {
  const [data, sig] = token.split("."); if (!data || !sig) return null;
  const expected = createHmac("sha256", getSecret()).update(data).digest("base64url");
  try { if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null; } catch { return null; }
  try { return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as GmailTokens; } catch { return null; }
}
function sameEmail(a: string | undefined, b: string): boolean { return Boolean(a) && a!.trim().toLowerCase() === b.trim().toLowerCase(); }

export async function getGmailTokens(): Promise<GmailTokens | null> {
  const sessionEmail = (await getPortalSession())?.email ?? "";
  if (sessionEmail) {
    const scoped = readVolumeOAuthForEmail(sessionEmail);
    if (scoped) return scoped;
  }
  const jar = await cookies();
  const raw = jar.get(GMAIL_COOKIE)?.value;
  if (raw) {
    const fromCookie = unseal(raw);
    if (fromCookie && (!sessionEmail || sameEmail(fromCookie.email, sessionEmail))) return fromCookie;
  }
  if (!sessionEmail) {
    const legacy = readVolumeOAuth();
    if (legacy) return legacy;
  }
  const refresh = process.env.GMAIL_REFRESH_TOKEN?.trim();
  if (refresh && getGoogleOAuthConfig()) return { access_token: "", refresh_token: refresh, email: process.env.GMAIL_USER?.trim() };
  return null;
}

export async function setGmailTokens(tokens: GmailTokens): Promise<void> {
  const sessionEmail = (await getPortalSession())?.email ?? "";
  const accountEmail = tokens.email ?? sessionEmail;
  if (accountEmail) writeVolumeOAuthForEmail(accountEmail, tokens);
  (await cookies()).set(GMAIL_COOKIE, seal(tokens), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function clearGmailTokens(): Promise<void> {
  const sessionEmail = (await getPortalSession())?.email ?? "";
  if (sessionEmail) clearVolumeOAuthForEmail(sessionEmail);
  (await cookies()).delete(GMAIL_COOKIE);
}
