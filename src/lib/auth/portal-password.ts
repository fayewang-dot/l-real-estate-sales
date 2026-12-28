import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
export const MIN_PASSWORD_LENGTH = 12;
export function validNewPassword(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= MIN_PASSWORD_LENGTH && value.length <= 256;
}
export function validInitialPassword(value: unknown): value is string { return typeof value === "string" && value.trim().length >= 8 && value.length <= 256; }
export function isPasswordHash(value: string): boolean { return /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(value); }
export function hashPortalPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return "scrypt$" + salt + "$" + scryptSync(password, salt, 64).toString("hex");
}
export function verifyPortalPassword(input: string, stored: string): boolean {
  if (input.length > 256) return false;
  if (isPasswordHash(stored)) {
    const [, salt, expected] = stored.split("$");
    return timingSafeEqual(scryptSync(input, salt, 64), Buffer.from(expected, "hex"));
  }
  // Legacy environment credentials can still sign in until they are migrated.
  const a = Buffer.from(input.trim()), b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}
