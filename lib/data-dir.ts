import path from "path";

/** Persistent data root (Railway Volume: set DATA_DIR=/data). */
export function getDataDir(): string {
  return process.env.DATA_DIR?.trim() || path.join(process.cwd(), ".data");
}
