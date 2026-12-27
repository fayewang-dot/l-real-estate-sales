import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { getAuthUrl } from "@/lib/gmail/client";
import { OAUTH_STATE_COOKIE, stateBinding } from "@/lib/gmail/session";

import { requirePortalSession } from "@/lib/auth/require-portal-session";

export async function GET() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  if (!getGoogleOAuthConfig()) {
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
  jar.set(OAUTH_STATE_COOKIE, stateBinding(state, session), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return NextResponse.redirect(getAuthUrl(state, session.email));
}
