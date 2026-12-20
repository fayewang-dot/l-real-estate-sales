import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

export type PortalRole = "super_admin" | "admin" | "user";

export interface PortalCredential {
  email: string;
  password: string;
  role: PortalRole;
}

function dataDir(): string {
  return (
    process.env.LISTINGS_DATA_DIR ??
    process.env.DATA_DIR ??
    path.join(process.cwd(), "data")
  );
}

function usersFile(): string {
  return path.join(dataDir(), "portal-users.json");
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getSuperAdminEmail(): string {
  return normalizeLoginEmail(
    process.env.PORTAL_SUPER_ADMIN_EMAIL ?? "fayewfayew@gmail.com"
  );
}

export function isCompanyLoginEmail(email: string): boolean {
  return normalizeLoginEmail(email).endsWith("@lreproperty.com.au");
}

function validRole(value: unknown): PortalRole {
  return value === "super_admin" || value === "admin" ? value : "user";
}

function normalizeUsers(value: unknown): PortalCredential[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map((item) => ({
      email: typeof item.email === "string" ? normalizeLoginEmail(item.email) : "",
      password: typeof item.password === "string" ? item.password.trim() : "",
      role: validRole(item.role),
    }))
    .filter((item) => item.email && item.password)
    .map((item) =>
      item.email === getSuperAdminEmail() ? { ...item, role: "super_admin" as const } : item
    );
}

function readUsersFile(): PortalCredential[] | null {
  const file = usersFile();
  if (!existsSync(file)) return null;
  try {
    const users = normalizeUsers(JSON.parse(readFileSync(file, "utf8")));
    return users.length > 0 ? users : null;
  } catch {
    return null;
  }
}

function readEnvironmentUsers(): PortalCredential[] {
  const raw = process.env.PORTAL_LOGIN_USERS_JSON?.trim();
  if (raw) {
    try {
      const users = normalizeUsers(JSON.parse(raw));
      if (users.length > 0) return users;
    } catch {
      /* fall through to the legacy single-account variables */
    }
  }

  const email = normalizeLoginEmail(
    process.env.PORTAL_LOGIN_EMAIL ?? "faye@lreproperty.com.au"
  );
  const password = (process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD)?.trim();
  return password
    ? [{ email, password, role: email === getSuperAdminEmail() ? "super_admin" : "admin" }]
    : [];
}

export function getPortalCredentials(): PortalCredential[] | null {
  const users = readUsersFile() ?? readEnvironmentUsers();
  return users.length > 0 ? users : null;
}

export function getPortalUser(email: string): PortalCredential | null {
  return getPortalCredentials()?.find(
    (user) => normalizeLoginEmail(user.email) === normalizeLoginEmail(email)
  ) ?? null;
}

export function savePortalCredentials(users: PortalCredential[]): void {
  const normalized = normalizeUsers(users);
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  writeFileSync(usersFile(), JSON.stringify(normalized, null, 2), "utf8");
}
