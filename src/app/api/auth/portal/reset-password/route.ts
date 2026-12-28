import { NextRequest, NextResponse } from "next/server";
import { publicOrigin } from "@/lib/auth/public-origin";
import { completePasswordReset } from "@/lib/auth/password-reset";
import { clearPortalSession } from "@/lib/auth/portal-session";
export async function POST(req:NextRequest) {
  if(req.headers.get("origin")!==publicOrigin(req.nextUrl.origin)) return NextResponse.json({error:"Invalid origin"},{status:403});
  try {
    const body=await req.json();
    if(completePasswordReset(body?.token,body?.password)) {
      await clearPortalSession();
      return NextResponse.json({ok:true});
    }
  } catch { /* prevent information leakage */ }
  return NextResponse.json({error:"Link is invalid or expired, or password does not meet requirements."},{status:400});
}
