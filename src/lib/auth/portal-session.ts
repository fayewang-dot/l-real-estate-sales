import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getPortalUser, normalizeLoginEmail, type PortalRole } from "./portal-config";

export const PORTAL_COOKIE = "sales_os_portal";

export interface PortalSession {
  email: string;
  role: PortalRole;
  loggedInAt: string;
  sessionVersion?: string;
}

function getSecret(): string {
  const secret = process.env.PORTAL_SESSION_SECRET?.trim() || process.env.GMAIL_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) throw new Error("Portal session secret missing or too short");
  return secret;
}

function seal(payload: PortalSession): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(data).digest("base64url");
  return data + "." + sig;
}

function unseal(token: string): PortalSession | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  try {
    const expected = createHmac("sha256", getSecret()).update(data).digest("base64url"); if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null; } catch { return null; }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Partial<PortalSession>;
    if (typeof parsed.email !== "string" || typeof parsed.loggedInAt !== "string") return null;
    const issued = Date.parse(parsed.loggedInAt);
    if (!Number.isFinite(issued) || issued > Date.now() + 60_000 || Date.now() - issued > 30 * 86400_000) return null;
    const email = normalizeLoginEmail(parsed.email);
    const user = getPortalUser(email);
    if (!user || user.disabled || user.mustResetPassword || (parsed.sessionVersion ?? "0") !== (user.sessionVersion ?? "0")) return null;
    return { email, role: user.role, loggedInAt: parsed.loggedInAt, sessionVersion:user.sessionVersion ?? "0" };
  } catch { return null; }
}

export async function getPortalSession(): Promise<PortalSession | null> {
  const raw = (await cookies()).get(PORTAL_COOKIE)?.value;
  return raw ? unseal(raw) : null;
}

export async function setPortalSession(session: PortalSession): Promise<void> {
  (await cookies()).set(PORTAL_COOKIE, seal({ ...session, sessionVersion:getPortalUser(session.email)?.sessionVersion ?? "0" }), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function clearPortalSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(PORTAL_COOKIE);
  jar.delete("sales_os_oauth_state");
  jar.delete("sales_os_gmail");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a); const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
