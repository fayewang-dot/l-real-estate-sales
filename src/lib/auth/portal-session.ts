import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import type { PortalRole } from "./portal-config";

export const PORTAL_COOKIE = "sales_os_portal";

export interface PortalSession {
  email: string;
  role: PortalRole;
  loggedInAt: string;
}

function getSecret(): string {
  return process.env.PORTAL_SESSION_SECRET ?? process.env.GMAIL_SESSION_SECRET ?? process.env.GOOGLE_CLIENT_SECRET ?? "dev-only-change-me";
}

function seal(payload: PortalSession): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(data).digest("base64url");
  return data + "." + sig;
}

function unseal(token: string): PortalSession | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = createHmac("sha256", getSecret()).update(data).digest("base64url");
  try { if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null; } catch { return null; }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as Partial<PortalSession>;
    return { email: parsed.email ?? "", role: parsed.role === "super_admin" || parsed.role === "admin" ? parsed.role : "user", loggedInAt: parsed.loggedInAt ?? "" };
  } catch { return null; }
}

export async function getPortalSession(): Promise<PortalSession | null> {
  const raw = (await cookies()).get(PORTAL_COOKIE)?.value;
  return raw ? unseal(raw) : null;
}

export async function setPortalSession(session: PortalSession): Promise<void> {
  (await cookies()).set(PORTAL_COOKIE, seal(session), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function clearPortalSession(): Promise<void> { (await cookies()).delete(PORTAL_COOKIE); }

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a); const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
