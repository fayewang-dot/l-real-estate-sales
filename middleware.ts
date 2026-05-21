import { NextResponse, type NextRequest } from "next/server";

const PORTAL_COOKIE = "lre-portal-session";
const PROTECTED = ["/portal", "/create"];

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED.some(
    (p) => path === p || path.startsWith(`${p}/`)
  );
  const isLogin = path === "/portal/login";
  const authed = request.cookies.get(PORTAL_COOKIE)?.value === "1";

  if (isLogin && authed) {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  if (isProtected && !isLogin && !authed) {
    const login = new URL("/portal/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal/:path*", "/create"],
};
