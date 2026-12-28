import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { publicOrigin } from "@/lib/auth/public-origin";
const PORTAL_COOKIE = "sales_os_portal";

const PUBLIC_PATHS = ["/login", "/forgot-password", "/reset-password"];

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname === "/api/auth/portal/login") return true;
  if (pathname === "/api/auth/portal/session") return true;
  if (pathname === "/api/auth/portal/forgot-password" || pathname === "/api/auth/portal/reset-password") return true;
  return false;
}

async function hasPortalCookie(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(PORTAL_COOKIE)?.value;
  const secret = process.env.PORTAL_SESSION_SECRET?.trim() || process.env.GMAIL_SESSION_SECRET?.trim();
  if (!token || !secret || secret.length < 32) return false;
  try {
    const parts = token.split(".");
    if (parts.length !== 2 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return false;
    const [data, signature] = parts;
    const decode = (value: string) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", key, decode(signature), new TextEncoder().encode(data))) return false;
    const payload = JSON.parse(new TextDecoder().decode(decode(data)));
    const issued = Date.parse(payload.loggedInAt);
    return typeof payload.email === "string" && payload.email.length > 0 && Number.isFinite(issued) && issued <= Date.now() + 60_000 && Date.now() - issued <= 30 * 86400_000;
  } catch { return false; }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    (!pathname.startsWith("/api/") && /\.[a-zA-Z0-9]+$/.test(pathname))
  ) {
    return NextResponse.next();
  }

  if (!(await hasPortalCookie(request))) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", publicOrigin(request.nextUrl.origin));
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
