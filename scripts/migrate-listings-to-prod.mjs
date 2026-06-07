/**
 * One-off: push local data/listings.json to production via /api/listings/migrate
 * Usage: node scripts/migrate-listings-to-prod.mjs [baseUrl]
 */
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const base =
  process.argv[2]?.replace(/\/$/, "") ??
  process.env.MIGRATE_TARGET_URL ??
  "https://listings.lrealestate.com.au";

const email = process.env.PORTAL_LOGIN_EMAIL ?? "faye.wang@lrealestate.com.au";
const password = process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD;

if (!password) {
  console.error("Set PORTAL_LOGIN_PASSWORD or PORTAL_PASSWORD in env");
  process.exit(1);
}

const listingsPath = join(__dirname, "..", "data", "listings.json");
const listings = JSON.parse(readFileSync(listingsPath, "utf8"));

if (!Array.isArray(listings) || listings.length === 0) {
  console.error("No listings in", listingsPath);
  process.exit(1);
}

const loginRes = await fetch(`${base}/api/auth/portal/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});

if (!loginRes.ok) {
  console.error("Login failed", loginRes.status, await loginRes.text());
  process.exit(1);
}

const setCookie = loginRes.headers.getSetCookie?.() ?? [];
const cookie = setCookie.map((c) => c.split(";")[0]).join("; ");
if (!cookie) {
  console.error("No session cookie from login");
  process.exit(1);
}

const migrateRes = await fetch(`${base}/api/listings/migrate`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Cookie: cookie,
  },
  body: JSON.stringify({ listings }),
});

const body = await migrateRes.json();
if (!migrateRes.ok) {
  console.error("Migrate failed", migrateRes.status, body);
  process.exit(1);
}

console.log("Migrated to", base);
console.log("Imported:", body.imported, "Total:", body.total);
console.log(
  "Addresses:",
  listings.map((l) => l.propertyAddress || l.id).join("\n  - ")
);
