import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import type { GmailTokens } from "./session";

function dataDir(): string {
  return (
    process.env.LISTINGS_DATA_DIR ??
    process.env.DATA_DIR ??
    path.join(process.cwd(), "data")
  );
}

const OAUTH_FILE = () => path.join(dataDir(), "gmail-oauth.json");

export function readVolumeOAuth(): GmailTokens | null {
  const file = OAUTH_FILE();
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as GmailTokens;
    if (!parsed.refresh_token && !parsed.access_token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeVolumeOAuth(tokens: GmailTokens): void {
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  writeFileSync(OAUTH_FILE(), JSON.stringify(tokens, null, 2), "utf8");
}

export function clearVolumeOAuth(): void {
  const file = OAUTH_FILE();
  if (existsSync(file)) {
    writeFileSync(file, "{}", "utf8");
  }
}

export function isRailwayEnvironment(): boolean {
  return Boolean(process.env.RAILWAY_ENVIRONMENT);
}
