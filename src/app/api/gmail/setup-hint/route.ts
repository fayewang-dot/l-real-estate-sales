import { NextResponse } from "next/server";
import { existsSync } from "fs";
import { join } from "path";
import {
  getGoogleOAuthConfig,
} from "@/lib/gmail/config";
import { isRailwayEnvironment } from "@/lib/gmail/oauth-storage";

import { requirePortalSession } from "@/lib/auth/require-portal-session";

export async function GET() {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  const envPath = join(process.cwd(), ".env.local");
  const envExists = existsSync(envPath);
  const oauthConfigured = Boolean(getGoogleOAuthConfig());
  const railway = isRailwayEnvironment();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    (railway ? "https://listings.lreproperty.com.au" : "http://localhost:3000");

  const redirectUri = `${appUrl}/api/auth/google/callback`;

  let missing: string[] = [];
  if (!oauthConfigured) {
    missing.push("GOOGLE_CLIENT_ID");
    missing.push("GOOGLE_CLIENT_SECRET");
  }
  if (railway && !process.env.GMAIL_SESSION_SECRET?.trim()) {
    missing.push("GMAIL_SESSION_SECRET");
  }

  return NextResponse.json({
    envExists,
    configured: oauthConfigured,
    oauthConfigured,
    smtpConfigured: false,
    railway,
    missing,
    redirectUri,
    oauthSetupTarget: railway ? "Railway Variables" : ".env.local",
  });
}
