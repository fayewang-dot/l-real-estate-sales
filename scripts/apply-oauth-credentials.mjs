/**
 * Merge Google OAuth credentials into .env.local and Railway (production).
 * Usage:
 *   node scripts/apply-oauth-credentials.mjs <CLIENT_ID> <CLIENT_SECRET>
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import { join } from "path";
import { execSync } from "child_process";

const clientId = process.argv[2]?.trim();
const clientSecret = process.argv[3]?.trim();

if (!clientId || !clientSecret) {
  console.error(
    "Usage: node scripts/apply-oauth-credentials.mjs <CLIENT_ID> <CLIENT_SECRET>"
  );
  process.exit(1);
}

const envPath = join(process.cwd(), ".env.local");
const lines = existsSync(envPath)
  ? readFileSync(envPath, "utf8").split("\n")
  : ["# Sales OS - local secrets (do not commit)", ""];

const updates = {
  GOOGLE_CLIENT_ID: clientId,
  GOOGLE_CLIENT_SECRET: clientSecret,
  GOOGLE_REDIRECT_URI: "http://localhost:3000/api/auth/google/callback",
};

let sessionSecret = "";
for (const line of lines) {
  const m = line.match(/^GMAIL_SESSION_SECRET=(.*)$/);
  if (m?.[1]?.trim()) sessionSecret = m[1].trim();
}
if (!sessionSecret) {
  sessionSecret = [...Array(32)]
    .map(() => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"[Math.floor(Math.random() * 62)])
    .join("");
  updates.GMAIL_SESSION_SECRET = sessionSecret;
}

const keys = new Set(Object.keys(updates));
const out = [];
const seen = new Set();

for (const line of lines) {
  const trimmed = line.trim();
  const eq = trimmed.indexOf("=");
  if (eq > 0) {
    const key = trimmed.slice(0, eq).trim();
    if (keys.has(key)) {
      if (!seen.has(key)) {
        out.push(`${key}=${updates[key]}`);
        seen.add(key);
      }
      continue;
    }
  }
  out.push(line);
}

for (const [key, value] of Object.entries(updates)) {
  if (!seen.has(key)) out.push(`${key}=${value}`);
}

writeFileSync(envPath, out.join("\n").replace(/\n*$/, "\n"), "utf8");
console.log("Updated .env.local with OAuth credentials");

try {
  execSync(
    `railway variables set GOOGLE_CLIENT_ID="${clientId}" GOOGLE_CLIENT_SECRET="${clientSecret}" GOOGLE_REDIRECT_URI="https://listings.lrealestate.com.au/api/auth/google/callback" GMAIL_SESSION_SECRET="${sessionSecret || updates.GMAIL_SESSION_SECRET}"`,
    { stdio: "inherit", cwd: process.cwd() }
  );
  console.log("Updated Railway variables");
} catch (e) {
  console.warn("Railway variables update failed — run railway login if needed");
}

console.log("\nNext steps:");
console.log("1. Local: restart dev (npm run dev:clean) → http://localhost:3000/settings/gmail → Google 登录连接");
console.log("2. Production: railway up → https://listings.lrealestate.com.au/settings/gmail → Google 登录连接");
