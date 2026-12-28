import { createHash, randomBytes, timingSafeEqual } from "crypto";
import { FAYE_ADMIN_EMAIL, getPortalCredentials, getPortalUser, isCompanyLoginEmail, normalizeLoginEmail, savePortalCredentials, invalidatePortalUser } from "./portal-config";
import { hashPortalPassword, validNewPassword } from "./portal-password";
import { takeAuthAttempt } from "./auth-throttle";
import { readVolumeOAuthForEmail } from "@/lib/gmail/oauth-storage";
import { getGoogleOAuthConfig } from "@/lib/gmail/config";
import { sendGmailMessage } from "@/lib/gmail/client";
import { publicOrigin } from "./public-origin";
import { auditSend, newAuditId } from "@/lib/gmail/send-audit";
const TOKEN_TTL=15*60_000, RESEND_DELAY=2*60_000;
const digest=(token:string)=>createHash("sha256").update(token).digest("hex");

/** Only registered active company staff can receive a fixed-purpose reset email.
 * No caller-supplied recipient, sender, subject or message beyond the registered login identifier. */
export async function requestPasswordReset(input:string, requestOrigin:string):Promise<void> {
  const email=normalizeLoginEmail(input);
  if(!takeAuthAttempt("reset-global",30,15*60_000) || !takeAuthAttempt("reset:"+digest(email),3,15*60_000)) return;
  if (!isCompanyLoginEmail(email)) return;
  const user=getPortalUser(email), sender=getPortalUser(FAYE_ADMIN_EMAIL);
  if(!user||user.disabled||!sender||sender.disabled||Date.now()-(user.resetRequestedAt??0)<RESEND_DELAY) return;
  const token=readVolumeOAuthForEmail(FAYE_ADMIN_EMAIL);
  if(!token?.refresh_token||token.email?.toLowerCase()!==FAYE_ADMIN_EMAIL||token.client_id!==getGoogleOAuthConfig()?.clientId||token.team_send_enabled!==true) return;
  const secret=randomBytes(32).toString("base64url"), hash=digest(secret), time=Date.now();
  const link=new URL("/reset-password",publicOrigin(requestOrigin));
  // A fragment is never sent in URL paths, proxy logs or referrers.
  link.hash="token="+secret;
  savePortalCredentials((getPortalCredentials()??[]).map(u=>u.email===email?{...u,resetHash:hash,resetExpiresAt:time+TOKEN_TTL,resetRequestedAt:time}:u));
  const id=newAuditId();
  try {
    auditSend({id,actor:"SYSTEM:password-reset",sender:FAYE_ADMIN_EMAIL,status:"attempt"});
    const result=await sendGmailMessage(token,{to:user.email,from:FAYE_ADMIN_EMAIL,subject:"LRE Sales Task Flow - Password reset",body:"A password reset was requested for your LRE Sales Task Flow account.\n\nOpen this one-time link within 15 minutes:\n"+link.toString()+"\n\nIf you did not request this, ignore this email. Never share the link."});
    auditSend({id,actor:"SYSTEM:password-reset",sender:FAYE_ADMIN_EMAIL,status:"sent",messageId:result.messageId});
  } catch {
    // Never disclose token or provider errors. Clear only this still-current token.
    const current=getPortalUser(email);
    if(current?.resetHash===hash) savePortalCredentials((getPortalCredentials()??[]).map(u=>u.email===email?{...u,resetHash:undefined,resetExpiresAt:undefined}:u));
    try { auditSend({id,actor:"SYSTEM:password-reset",sender:FAYE_ADMIN_EMAIL,status:"failed"}); } catch { /* no secrets logged */ }
  }
}
export function completePasswordReset(token:unknown,password:unknown):boolean {
  if(typeof token!=="string"||! /^[A-Za-z0-9_-]{43}$/.test(token)||!validNewPassword(password)||!takeAuthAttempt("reset-complete",60,15*60_000)) return false;
  const hash=digest(token), users=getPortalCredentials()??[];
  const user=users.find(u=>!u.disabled && isCompanyLoginEmail(u.email) && u.resetExpiresAt && u.resetExpiresAt>Date.now() && /^[a-f0-9]{64}$/.test(u.resetHash??"") && timingSafeEqual(Buffer.from(u.resetHash!,"hex"),Buffer.from(hash,"hex")));
  if(!user) return false;
  const updated=invalidatePortalUser({...user,password:hashPortalPassword(password),mustResetPassword:false});
  savePortalCredentials(users.map(u=>u.email===user.email?updated:u));
  return true;
}
