import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/auth/portal-session";

export async function GET() {
  const session = await getPortalSession();
  if (!session) {
    return NextResponse.json({ authenticated: false });
  }
  return NextResponse.json({ authenticated: true, email: session.email, role: session.role });
}
