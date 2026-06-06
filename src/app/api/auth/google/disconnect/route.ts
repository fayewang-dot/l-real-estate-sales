import { NextResponse } from "next/server";
import { clearGmailTokens } from "@/lib/gmail/session";

export async function POST() {
  await clearGmailTokens();
  return NextResponse.json({ ok: true });
}
