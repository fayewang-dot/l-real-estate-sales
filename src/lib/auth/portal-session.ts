import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const PORTAL_COOKIE = "sales_os_portal";

export interface PortalSession {
  email: string;
  loggedInAt: string;
}

function getSecret(): string {
  return (
    process.env.PORTAL_SESSION_SECRET ??
    process.env.GMAIL_SESSION_SECRET ??
    process.env.GOOGLE_CLIENT_SECRET ??
    "dev-only-change-me"
  );
}

function seal(payload: PortalSession): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function unseal(token: string): PortalSession | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = createHmac("sha256", getSecret()).update(data).digest("base64url");
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  } catch {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as PortalSession;
  } catch {
    return null;
  }
}

export async function getPortalSession(): Promise<PortalSession | null> {
  const jar = await cookies();
  const raw = jar.get(PORTAL_COOKIE)?.value;
  if (!raw) return null;
  return unseal(raw);
}

export async function setPortalSession(session: PortalSession): Promise<void> {
  const jar = await cookies();
  jar.set(PORTAL_COOKIE, seal(session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearPortalSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(PORTAL_COOKIE);
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
