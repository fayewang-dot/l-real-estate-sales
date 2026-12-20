import { NextRequest, NextResponse } from "next/server";
import { getPortalCredentials, getPortalUser, isCompanyLoginEmail, normalizeLoginEmail, savePortalCredentials, type PortalRole } from "@/lib/auth/portal-config";
import { getPortalSession } from "@/lib/auth/portal-session";

function unauthorized() { return NextResponse.json({ error: "Super admin permission required." }, { status: 403 }); }
async function requireSuperAdmin() {
  const session = await getPortalSession();
  return session?.role === "super_admin" ? session : null;
}
function safeUsers() {
  return (getPortalCredentials() ?? []).map(({ password: _password, ...user }) => user);
}

export async function GET() {
  if (!(await requireSuperAdmin())) return unauthorized();
  return NextResponse.json({ users: safeUsers() });
}

export async function POST(request: NextRequest) {
  if (!(await requireSuperAdmin())) return unauthorized();
  const body = (await request.json()) as { email?: string; password?: string; role?: PortalRole };
  const email = normalizeLoginEmail(body.email ?? "");
  const password = body.password?.trim() ?? "";
  if (!isCompanyLoginEmail(email)) return NextResponse.json({ error: "New login emails must end with @lreproperty.com.au." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  const users = getPortalCredentials() ?? [];
  if (users.some((user) => normalizeLoginEmail(user.email) === email)) return NextResponse.json({ error: "This login email already exists." }, { status: 409 });
  savePortalCredentials([...users, { email, password, role: body.role === "admin" ? ("admin" as const) : ("user" as const) }]);
  return NextResponse.json({ ok: true, users: safeUsers() });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireSuperAdmin())) return unauthorized();
  const body = (await request.json()) as { email?: string; password?: string; role?: PortalRole };
  const email = normalizeLoginEmail(body.email ?? "");
  const existing = getPortalUser(email);
  if (!existing) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (existing.role === "super_admin") return NextResponse.json({ error: "The super admin account cannot be changed here." }, { status: 400 });
  if (body.password !== undefined && body.password.trim().length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  const users = (getPortalCredentials() ?? []).map((user) => user.email === existing.email ? { ...user, ...(body.password?.trim() ? { password: body.password.trim() } : {}), role: body.role === "admin" ? ("admin" as const) : ("user" as const) } : user);
  savePortalCredentials(users);
  return NextResponse.json({ ok: true, users: safeUsers() });
}

export async function DELETE(request: NextRequest) {
  if (!(await requireSuperAdmin())) return unauthorized();
  const email = normalizeLoginEmail(request.nextUrl.searchParams.get("email") ?? "");
  const existing = getPortalUser(email);
  if (!existing) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  if (existing.role === "super_admin") return NextResponse.json({ error: "The super admin account cannot be deleted." }, { status: 400 });
  savePortalCredentials((getPortalCredentials() ?? []).filter((user) => user.email !== existing.email));
  return NextResponse.json({ ok: true, users: safeUsers() });
}
