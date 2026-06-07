import { NextRequest, NextResponse } from "next/server";
import {
  getPortalCredentials,
  normalizeLoginEmail,
} from "@/lib/auth/portal-config";
import {
  safeEqual,
  setPortalSession,
} from "@/lib/auth/portal-session";

export async function POST(req: NextRequest) {
  const creds = getPortalCredentials();
  if (!creds) {
    return NextResponse.json(
      { error: "Portal login is not configured on the server." },
      { status: 503 }
    );
  }

  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = normalizeLoginEmail(body.email ?? "");
  const password = body.password?.trim() ?? "";

  if (
    email !== normalizeLoginEmail(creds.email) ||
    !safeEqual(password, creds.password)
  ) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await setPortalSession({
    email,
    loggedInAt: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, email });
}
