import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getPortalSession, type PortalSession } from "@/lib/auth/portal-session";
import { getGoogleOAuthConfig } from "./config";
import { clearVolumeOAuthForEmail, readVolumeOAuthForEmail, writeVolumeOAuthForEmail } from "./oauth-storage";

export const GMAIL_COOKIE = "sales_os_gmail";
export const OAUTH_STATE_COOKIE = "sales_os_oauth_state";
export interface GmailTokens { access_token: string; refresh_token?: string; expiry_date?: number; email?: string; client_id?: string; team_send_enabled?: boolean; }

export function sameEmail(a: string | undefined, b: string | undefined): boolean {
  return typeof a === "string" && typeof b === "string" && a.trim() !== "" && a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function stateBinding(state: string, session: PortalSession): string {
  const secret = process.env.GMAIL_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) throw new Error("Gmail session secret missing or too short");
  return createHmac("sha256", secret).update(JSON.stringify([state, session.email, session.loggedInAt])).digest("hex");
}
export function matchesState(state: string, saved: string, session: PortalSession): boolean {
  try {
    const expected = stateBinding(state, session);
    return saved.length === expected.length && timingSafeEqual(Buffer.from(saved), Buffer.from(expected));
  } catch { return false; }
}

export async function getGmailTokens(): Promise<GmailTokens | null> {
  const session = await getPortalSession();
  const clientId = getGoogleOAuthConfig()?.clientId;
  if (!session || !clientId) return null;
  const token = readVolumeOAuthForEmail(session.email);
  if (!token?.refresh_token || !sameEmail(token.email, session.email) || token.client_id !== clientId) return null;
  return token;
}

export async function setGmailTokens(tokens: GmailTokens): Promise<void> {
  const session = await getPortalSession();
  const clientId = getGoogleOAuthConfig()?.clientId;
  if (!session || !clientId || !sameEmail(tokens.email, session.email) || tokens.client_id !== clientId || !tokens.refresh_token) {
    throw new Error("Mailbox identity mismatch or invalid authorization");
  }
  writeVolumeOAuthForEmail(session.email, { ...tokens, email: session.email, team_send_enabled: false });
  (await cookies()).delete(GMAIL_COOKIE);
}

export async function clearGmailTokens(): Promise<void> {
  const session = await getPortalSession();
  if (!session) throw new Error("Unauthorized");
  clearVolumeOAuthForEmail(session.email);
  const jar = await cookies();
  jar.delete(GMAIL_COOKIE);
  jar.delete(OAUTH_STATE_COOKIE);
}
