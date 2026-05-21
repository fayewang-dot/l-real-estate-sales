import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const PORTAL_COOKIE = "lre-portal-session";

export function getPortalPassword(): string {
  return process.env.PORTAL_PASSWORD?.trim() || "lre-sales-demo";
}

export async function isPortalAuthed(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(PORTAL_COOKIE)?.value === "1";
}

export async function requirePortalAuth(nextPath?: string): Promise<void> {
  if (!(await isPortalAuthed())) {
    const login = new URL("/portal/login", process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
    if (nextPath) login.searchParams.set("next", nextPath);
    redirect(login.pathname + login.search);
  }
}
