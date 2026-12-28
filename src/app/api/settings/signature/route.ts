import { NextRequest, NextResponse } from "next/server";
import { requirePortalSession } from "@/lib/auth/require-portal-session";
import { readSignature, writeSignature } from "@/lib/signature/storage";
export async function GET() {
  const {session,response}=await requirePortalSession();
  if (!session) return response;
  return NextResponse.json({signature:readSignature(session.email)}, {headers:{"Cache-Control":"no-store"}});
}
export async function PUT(request: NextRequest) {
  const {session,response}=await requirePortalSession();
  if (!session) return response;
  const origin=process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).origin : request.nextUrl.origin;
  if (request.headers.get("origin")!==origin) return NextResponse.json({error:"Invalid origin"},{status:403});
  try { return NextResponse.json({signature:writeSignature(session.email,await request.json())}); }
  catch { return NextResponse.json({error:"Invalid signature or unable to save."},{status:400}); }
}
