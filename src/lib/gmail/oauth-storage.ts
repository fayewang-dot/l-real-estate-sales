import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { GmailTokens } from "./session";

function dataDir(): string { return process.env.LISTINGS_DATA_DIR ?? process.env.DATA_DIR ?? path.join(process.cwd(), "data"); }
const oauthFile = () => path.join(dataDir(), "gmail-oauth.json");
type TokenStore = { accounts?: Record<string, GmailTokens>; access_token?: string; refresh_token?: string; expiry_date?: number; email?: string };
function key(email: string): string { return email.trim().toLowerCase(); }
function readStore(): TokenStore {
  const file = oauthFile();
  if (!existsSync(file)) return {};
  try { return JSON.parse(readFileSync(file, "utf8")) as TokenStore; } catch { return {}; }
}
function writeStore(store: TokenStore): void {
  const dir = dataDir(); mkdirSync(dir, { recursive: true });
  writeFileSync(oauthFile(), JSON.stringify(store, null, 2), "utf8");
}
export function readVolumeOAuth(): GmailTokens | null {
  const store = readStore();
  if (store.access_token || store.refresh_token) return store as GmailTokens;
  const first = Object.values(store.accounts ?? {})[0];
  return first?.refresh_token || first?.access_token ? first : null;
}
export function readVolumeOAuthForEmail(email: string): GmailTokens | null {
  const token = readStore().accounts?.[key(email)];
  return token?.refresh_token || token?.access_token ? token : null;
}
export function writeVolumeOAuth(tokens: GmailTokens): void { writeStore(tokens); }
export function writeVolumeOAuthForEmail(email: string, tokens: GmailTokens): void {
  const store = readStore(); store.accounts = { ...(store.accounts ?? {}), [key(email)]: tokens }; writeStore(store);
}
export function clearVolumeOAuth(): void { writeStore({}); }
export function clearVolumeOAuthForEmail(email: string): void {
  const store = readStore(); if (store.accounts) delete store.accounts[key(email)]; writeStore(store);
}
export function isRailwayEnvironment(): boolean { return Boolean(process.env.RAILWAY_ENVIRONMENT); }
