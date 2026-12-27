import { appendFileSync, mkdirSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
type RecordData = { id: string; actor: string; sender: string; status: "attempt" | "sent" | "failed"; messageId?: string };
export function auditSend(record: RecordData) {
  const dir = process.env.LISTINGS_DATA_DIR ?? process.env.DATA_DIR ?? path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  appendFileSync(path.join(dir, "gmail-send-audit.jsonl"), JSON.stringify({ ...record, time: new Date().toISOString() }) + "\n", { mode: 0o600 });
}
export function newAuditId() { return randomUUID(); }
