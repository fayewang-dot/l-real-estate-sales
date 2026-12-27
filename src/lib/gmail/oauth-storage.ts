import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from "fs";
import path from "path";
import type { GmailTokens } from "./session";

function dataDir(): string { return process.env.LISTINGS_DATA_DIR ?? process.env.DATA_DIR ?? path.join(process.cwd(), "data"); }
function accountDir(): string { return path.join(dataDir(), "gmail-accounts-v2"); }
function normalize(email: string): string { return email.trim().toLowerCase(); }
function accountFile(email: string): string { return path.join(accountDir(), createHash("sha256").update(normalize(email)).digest("hex") + ".json"); }
function key(): Buffer {
  const secret = process.env.GMAIL_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) throw new Error("Gmail storage secret missing or too short");
  return createHash("sha256").update("gmail-account-storage-v2\0").update(secret).digest();
}
export function readVolumeOAuthForEmail(email: string): GmailTokens | null {
  try {
    const stored = JSON.parse(readFileSync(accountFile(email), "utf8")) as { iv: string; tag: string; ciphertext: string };
    const cipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(stored.iv, "hex"));
    cipher.setAAD(Buffer.from(normalize(email)));
    cipher.setAuthTag(Buffer.from(stored.tag, "hex"));
    return JSON.parse(Buffer.concat([cipher.update(Buffer.from(stored.ciphertext, "base64")), cipher.final()]).toString("utf8")) as GmailTokens;
  } catch { return null; }
}
export function writeVolumeOAuthForEmail(email: string, tokens: GmailTokens): void {
  if (!tokens.email || normalize(tokens.email) !== normalize(email)) throw new Error("Mailbox mismatch");
  mkdirSync(accountDir(), { recursive: true, mode: 0o700 });
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(normalize(email)));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(tokens), "utf8"), cipher.final()]);
  const file = accountFile(email);
  const temp = file + "." + randomBytes(8).toString("hex") + ".tmp";
  try {
    writeFileSync(temp, JSON.stringify({ iv: iv.toString("hex"), tag: cipher.getAuthTag().toString("hex"), ciphertext: ciphertext.toString("base64") }), { mode: 0o600, flag: "wx" });
    renameSync(temp, file);
  } finally { if (existsSync(temp)) unlinkSync(temp); }
}
export function clearVolumeOAuthForEmail(email: string): void {
  try { unlinkSync(accountFile(email)); }
  catch (err) { if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err; }
}
export function isRailwayEnvironment(): boolean { return Boolean(process.env.RAILWAY_ENVIRONMENT); }
