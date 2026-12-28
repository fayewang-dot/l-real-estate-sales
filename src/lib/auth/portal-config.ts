import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from "fs";
import { randomUUID } from "crypto";
import path from "path";
import { hashPortalPassword, isPasswordHash } from "./portal-password";

export type PortalRole = "super_admin" | "admin" | "user";
export const FAYE_ADMIN_EMAIL = "faye@lreproperty.com.au";
export interface PortalCredential {
  email: string;
  password: string;
  role: PortalRole;
  disabled?: boolean;
  mustResetPassword?: boolean;
  sessionVersion?: string;
  resetHash?: string;
  resetExpiresAt?: number;
  resetRequestedAt?: number;
}
function dataDir(): string { return process.env.LISTINGS_DATA_DIR ?? process.env.DATA_DIR ?? path.join(process.cwd(), "data"); }
function usersFile(): string { return path.join(dataDir(), "portal-users.json"); }

export function normalizeLoginEmail(email: string): string { return email.trim().toLowerCase(); }
export function getSuperAdminEmail(): string { return normalizeLoginEmail(process.env.PORTAL_SUPER_ADMIN_EMAIL ?? "fayewfayew@gmail.com"); }
export function isCompanyLoginEmail(email: string): boolean { return /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@lreproperty\.com\.au$/i.test(normalizeLoginEmail(email)); }
function validRole(value: unknown): PortalRole { return value === "super_admin" || value === "admin" ? value : "user"; }
function normalizeUsers(value: unknown): PortalCredential[] {
  if (!Array.isArray(value)) throw Error("Invalid portal users file");
  return value.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map(item => ({
      email: typeof item.email === "string" ? normalizeLoginEmail(item.email) : "",
      password: typeof item.password === "string" ? item.password : "",
      role: validRole(item.role),
      disabled: item.disabled === true,
      mustResetPassword: item.mustResetPassword === true,
      sessionVersion: typeof item.sessionVersion === "string" ? item.sessionVersion : "0",
      resetHash: typeof item.resetHash === "string" ? item.resetHash : undefined,
      resetExpiresAt: typeof item.resetExpiresAt === "number" ? item.resetExpiresAt : undefined,
      resetRequestedAt: typeof item.resetRequestedAt === "number" ? item.resetRequestedAt : undefined,
    }))
    .filter(item => item.email && item.password)
    .map(item => item.email === FAYE_ADMIN_EMAIL || item.email === getSuperAdminEmail() ? { ...item, role:"super_admin" as const, disabled:false } : item);
}
function readUsersFile(): PortalCredential[] | null {
  const file = usersFile();
  // A present empty or corrupt file must never resurrect deleted environment users.
  if (!existsSync(file)) return null;
  return normalizeUsers(JSON.parse(readFileSync(file, "utf8")));
}
function readEnvironmentUsers(): PortalCredential[] {
  const raw = process.env.PORTAL_LOGIN_USERS_JSON?.trim();
  if (raw) return normalizeUsers(JSON.parse(raw));
  const email = normalizeLoginEmail(process.env.PORTAL_LOGIN_EMAIL ?? FAYE_ADMIN_EMAIL);
  const password = (process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD)?.trim();
  return password ? normalizeUsers([{ email, password, role: "admin" }]) : [];
}
export function getPortalCredentials(): PortalCredential[] | null {
  const users = readUsersFile() ?? readEnvironmentUsers();
  return users.length > 0 ? users : null;
}
export function getPortalUser(email: string): PortalCredential | null {
  return getPortalCredentials()?.find(user => user.email === normalizeLoginEmail(email)) ?? null;
}
export function isActivePortalUser(email: string): boolean {
  const user = getPortalUser(email);
  return Boolean(user && !user.disabled && !user.mustResetPassword);
}
export function publicPortalUser(user: PortalCredential) {
  return { email:user.email, role:user.role, disabled:user.disabled === true, mustResetPassword:user.mustResetPassword === true };
}
export function savePortalCredentials(users: PortalCredential[]): void {
  const normalized = normalizeUsers(users).map(user => ({ ...user, password: isPasswordHash(user.password) ? user.password : hashPortalPassword(user.password.trim()) }));
  const dir = dataDir(); mkdirSync(dir,{recursive:true,mode:0o700});
  const temp = usersFile() + "." + randomUUID() + ".tmp";
  try { writeFileSync(temp,JSON.stringify(normalized,null,2),{encoding:"utf8",mode:0o600,flag:"wx"}); renameSync(temp,usersFile()); }
  finally { if (existsSync(temp)) unlinkSync(temp); }
}
export function invalidatePortalUser(user: PortalCredential): PortalCredential {
  return { ...user, sessionVersion:randomUUID(), resetHash:undefined, resetExpiresAt:undefined, resetRequestedAt:undefined };
}
