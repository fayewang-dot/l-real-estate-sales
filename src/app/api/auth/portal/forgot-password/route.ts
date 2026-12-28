import { NextRequest, NextResponse } from "next/server";
import { publicOrigin } from "@/lib/auth/public-origin";
import { requestPasswordReset } from "@/lib/auth/password-reset";
export async function POST(req:NextRequest) {
  if(req.headers.get("origin")!==publicOrigin(req.nextUrl.origin)) return NextResponse.json({error:"Invalid origin"},{status:403});
  try {
    const body=await req.json();
    if(typeof body?.email!=="string"||body.email.length>320) return NextResponse.json({error:"Invalid email"},{status:400});
    await requestPasswordReset(body.email,req.nextUrl.origin);
  } catch { /* identical response for unknown, disabled and unavailable mailboxes */ }
  return NextResponse.json({ok:true});
}
