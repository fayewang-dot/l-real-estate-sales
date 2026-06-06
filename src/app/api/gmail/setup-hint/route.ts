import { NextResponse } from "next/server";
import { existsSync } from "fs";
import { join } from "path";
import { isGmailConfigured } from "@/lib/gmail/config";

export async function GET() {
  const envPath = join(process.cwd(), ".env.local");
  const envExists = existsSync(envPath);
  const configured = isGmailConfigured();

  let missing: string[] = [];
  if (!envExists) missing.push(".env.local file");
  if (envExists && !configured) {
    missing.push("GOOGLE_CLIENT_ID");
    missing.push("GOOGLE_CLIENT_SECRET");
  }

  return NextResponse.json({
    envExists,
    configured,
    missing,
    redirectUri: "http://localhost:3000/api/auth/google/callback",
  });
}
