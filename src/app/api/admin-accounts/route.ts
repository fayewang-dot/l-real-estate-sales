import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPortalCredentials, getPortalUser, isCompanyLoginEmail, normalizeLoginEmail, savePortalCredentials, publicPortalUser, invalidatePortalUser } from "@/lib/auth/portal-config";
import { validInitialPassword, hashPortalPassword } from "@/lib/auth/portal-password";
import { getPortalSession } from "@/lib/auth/portal-session";
import { clearVolumeOAuthForEmail } from "@/lib/gmail/oauth-storage";
import { publicOrigin } from "@/lib/auth/public-origin";

function denied() { return NextResponse.json({ error:"Super admin permission required." },{status:403}); }
function bad(error:string,status=400) { return NextResponse.json({error},{status}); }
async function authorized(request?: NextRequest) {
  return (await getPortalSession())?.role === "super_admin" &&
    (!request || request.headers.get("origin") === publicOrigin(request.nextUrl.origin));
}
function safeUsers() { return (getPortalCredentials() ?? []).map(publicPortalUser); }
function ok() { return NextResponse.json({ok:true,users:safeUsers()}); }
async function parse(request:NextRequest):Promise<Record<string,unknown>|null> {
  try { const body=await request.json(); return body && typeof body==="object" && !Array.isArray(body)?body:null; }
  catch { return null; }
}
export async function GET() {
  if (!await authorized()) return denied();
  return NextResponse.json({users:safeUsers()});
}
export async function POST(request:NextRequest) {
  if (!await authorized(request)) return denied();
  const body=await parse(request);
  if (!body || typeof body.email!=="string" || !validInitialPassword(body.password)) return bad("A valid company email and temporary password of at least 8 characters are required.");
  const email=normalizeLoginEmail(body.email);
  if (!isCompanyLoginEmail(email)) return bad("Use an @lreproperty.com.au email.");
  if (body.role!==undefined && body.role!=="admin" && body.role!=="user") return bad("Invalid role.");
  const users=getPortalCredentials()??[];
  if (users.some(user=>user.email===email)) return bad("Account already exists.",409);
  // Recreated login must never inherit an old mailbox authorization.
  clearVolumeOAuthForEmail(email);
  savePortalCredentials([...users,{email,password:hashPortalPassword(body.password),role:body.role==="admin"?"admin":"user",sessionVersion:randomUUID(),disabled:false,mustResetPassword:true}]);
  return ok();
}
export async function PATCH(request:NextRequest) {
  if (!await authorized(request)) return denied();
  const body=await parse(request);
  if (!body || typeof body.email!=="string" || Object.keys(body).some(k=>!["email","password","disabled","role"].includes(k))) return bad("Invalid request.");
  const email=normalizeLoginEmail(body.email), existing=getPortalUser(email);
  if (!existing) return bad("Account not found.",404);
  if (existing.role==="super_admin") return bad("Super admin is protected.");
  if (body.password!==undefined && !validInitialPassword(body.password)) return bad("Temporary password must be at least 8 characters.");
  if (body.disabled!==undefined && typeof body.disabled!=="boolean") return bad("Invalid account status.");
  if (body.role!==undefined && body.role!=="admin" && body.role!=="user") return bad("Invalid role.");
  if (body.password===undefined && body.disabled===undefined && body.role===undefined) return bad("No changes.");
  const updated=invalidatePortalUser({...existing,
    password:typeof body.password==="string"?hashPortalPassword(body.password):existing.password,
    mustResetPassword:typeof body.password==="string"?true:existing.mustResetPassword,
    disabled:typeof body.disabled==="boolean"?body.disabled:existing.disabled,
    role:body.role==="admin"||body.role==="user"?body.role:existing.role,
  });
  if (updated.disabled) clearVolumeOAuthForEmail(email);
  savePortalCredentials((getPortalCredentials()??[]).map(user=>user.email===email?updated:user));
  return ok();
}
export async function DELETE(request:NextRequest) {
  if (!await authorized(request)) return denied();
  const email=normalizeLoginEmail(request.nextUrl.searchParams.get("email")??"");
  const existing=getPortalUser(email);
  if (!existing) return bad("Account not found.",404);
  if (existing.role==="super_admin") return bad("Super admin is protected.");
  clearVolumeOAuthForEmail(email);
  savePortalCredentials((getPortalCredentials()??[]).filter(user=>user.email!==email));
  return ok();
}
