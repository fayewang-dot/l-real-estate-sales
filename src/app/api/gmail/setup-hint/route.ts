import { NextResponse } from "next/server";
import { existsSync } from "fs";
import { join } from "path";
import {
  getGoogleOAuthConfig,
  getSmtpConfig,
  isGmailConfigured,
} from "@/lib/gmail/config";
import { isRailwayEnvironment } from "@/lib/gmail/oauth-storage";

export async function GET() {
  const envPath = join(process.cwd(), ".env.local");
  const envExists = existsSync(envPath);
  const smtp = getSmtpConfig();
  const oauthConfigured = Boolean(getGoogleOAuthConfig());
  const railway = isRailwayEnvironment();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    (railway ? "https://listings.lrealestate.com.au" : "http://localhost:3000");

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
    configured: isGmailConfigured(),
    oauthConfigured,
    smtpConfigured: Boolean(smtp),
    railway,
    missing,
    redirectUri,
    oauthSetupTarget: railway ? "Railway Variables" : ".env.local",
  });
}
