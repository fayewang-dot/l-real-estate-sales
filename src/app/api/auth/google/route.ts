import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isGmailConfigured } from "@/lib/gmail/config";
import { getAuthUrl } from "@/lib/gmail/client";
import { OAUTH_STATE_COOKIE } from "@/lib/gmail/session";

export async function GET() {
  if (!isGmailConfigured()) {
    return NextResponse.json(
      {
        error:
          "Gmail not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.local",
      },
      { status: 503 }
    );
  }

  const state = randomBytes(16).toString("hex");
  const jar = await cookies();
  jar.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return NextResponse.redirect(getAuthUrl(state));
}
