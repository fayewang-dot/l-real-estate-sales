import { NextRequest, NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { setTeamSending } from "@/lib/gmail/team-send";
export async function POST(request: NextRequest) {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  if (request.headers.get("origin") !== (process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin : request.nextUrl.origin)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("enabled" in body) || typeof body.enabled !== "boolean" || Object.keys(body).some(key => key !== "enabled")) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try { await setTeamSending(body.enabled); return NextResponse.json({ ok: true }); }
  catch { return NextResponse.json({ error: "Connect your own company mailbox first." }, { status: 403 }); }
}
