import { NextRequest, NextResponse } from "next/server";
import { getPortalCredentials, normalizeLoginEmail } from "@/lib/auth/portal-config";
import { takeAuthAttempt } from "@/lib/auth/auth-throttle";
import { createHash } from "crypto";
import { verifyPortalPassword } from "@/lib/auth/portal-password";
import { setPortalSession } from "@/lib/auth/portal-session";

export async function POST(req: NextRequest) {
  const users = getPortalCredentials();
  if (!users) return NextResponse.json({ error: "Portal login is not configured on the server." }, { status: 503 });
  let body: { email?: string; password?: string };
  try { body = (await req.json()) as { email?: string; password?: string }; } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  if (!body || typeof body.email !== "string" || typeof body.password !== "string" || body.email.length > 320 || body.password.length > 256) return NextResponse.json({error:"Invalid email or password."},{status:401});
  const email = normalizeLoginEmail(body.email);
  const password = body.password;
  if (!takeAuthAttempt("login-global",120,60_000) || !takeAuthAttempt("login:"+createHash("sha256").update(email).digest("hex"),15,5*60_000)) return NextResponse.json({error:"Too many sign-in attempts. Try again in a few minutes."},{status:429});
  const user = users.find((candidate) => !candidate.disabled && email === normalizeLoginEmail(candidate.email) && verifyPortalPassword(password, candidate.password));
  if (!user) return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  if (user.mustResetPassword) return NextResponse.json({error:"For security, verify your company email and set your own password before signing in.",requiresReset:true},{status:403});
  await setPortalSession({ email, role: user.role, loggedInAt: new Date().toISOString() });
  return NextResponse.json({ ok: true, email, role: user.role });
}
