import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

export interface StoredSmtpConfig {
  user: string;
  appPassword: string;
}

function dataDir(): string {
  return (
    process.env.LISTINGS_DATA_DIR ??
    process.env.DATA_DIR ??
    path.join(process.cwd(), "data")
  );
}

const SMTP_FILE = () => path.join(dataDir(), "gmail-smtp.json");

export function readVolumeSmtp(): StoredSmtpConfig | null {
  const file = SMTP_FILE();
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8")) as {
      user?: string;
      appPassword?: string;
    };
    const user = parsed.user?.trim();
    const appPassword = parsed.appPassword?.replace(/\s/g, "").trim();
    if (!user || !appPassword) return null;
    return { user, appPassword };
  } catch {
    return null;
  }
}

export function writeVolumeSmtp(config: StoredSmtpConfig): void {
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    SMTP_FILE(),
    JSON.stringify(
      { user: config.user.trim(), appPassword: config.appPassword.trim() },
      null,
      2
    ),
    "utf8"
  );
}

export function clearVolumeSmtp(): void {
  const file = SMTP_FILE();
  if (existsSync(file)) {
    writeFileSync(file, "{}", "utf8");
  }
}
