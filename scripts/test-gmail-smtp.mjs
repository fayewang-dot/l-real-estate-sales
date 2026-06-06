import nodemailer from "nodemailer";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

function loadEnv() {
  const path = join(process.cwd(), ".env.local");
  if (!existsSync(path)) return {};
  const vars = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0) vars[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return vars;
}

async function tryTransport(label, options) {
  const transport = nodemailer.createTransport(options);
  try {
    await transport.verify();
    console.log(`OK: ${label}`);
    return true;
  } catch (e) {
    console.log(`FAIL: ${label} — ${e.message}`);
    return false;
  } finally {
    transport.close();
  }
}

const env = loadEnv();
const user = env.GMAIL_USER;
const pass = (env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");

if (!user || !pass) {
  console.log("No GMAIL_USER or GMAIL_APP_PASSWORD in .env.local");
  process.exit(1);
}

console.log(`Testing SMTP for: ${user}`);
console.log(`App password length: ${pass.length}`);

const auth = { user, pass };
const tls = { minVersion: "TLSv1.2", rejectUnauthorized: false };

const attempts = [
  ["587 STARTTLS", { host: "smtp.gmail.com", port: 587, secure: false, requireTLS: true, auth, tls }],
  ["465 SSL", { host: "smtp.gmail.com", port: 465, secure: true, auth, tls }],
];

let anyOk = false;
for (const [label, opts] of attempts) {
  if (await tryTransport(label, opts)) anyOk = true;
}

process.exit(anyOk ? 0 : 1);
