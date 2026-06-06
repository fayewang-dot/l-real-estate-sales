import { NextResponse } from "next/server";
import { getPortalSession } from "@/lib/auth/portal-session";

export async function requirePortalSession() {
  const session = await getPortalSession();
  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, response: null };
}
