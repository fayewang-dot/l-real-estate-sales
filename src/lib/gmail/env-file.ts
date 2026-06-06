import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const ENV_PATH = join(process.cwd(), ".env.local");

export function readEnvLocal(): Record<string, string> {
  if (!existsSync(ENV_PATH)) return {};
  const text = readFileSync(ENV_PATH, "utf8");
  const vars: Record<string, string> = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    vars[key] = value;
  }
  return vars;
}

export function writeEnvLocal(updates: Record<string, string>): void {
  const existing = readEnvLocal();
  const merged = { ...existing, ...updates };
  const lines = [
    "# Sales OS - local secrets (do not commit)",
    "",
    ...Object.entries(merged).map(([k, v]) => `${k}=${v}`),
    "",
  ];
  writeFileSync(ENV_PATH, lines.join("\n"), "utf8");
}

export function envLocalExists(): boolean {
  return existsSync(ENV_PATH);
}
