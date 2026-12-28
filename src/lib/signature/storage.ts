import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync } from "fs";
import { createHash, randomUUID } from "crypto";
import path from "path";
import { defaultSignature, validateSignatureFields, type EmailSignature } from "./format";

function fileFor(email: string): string {
  const dir = process.env.LISTINGS_DATA_DIR ?? process.env.DATA_DIR ?? path.join(process.cwd(), "data");
  return path.join(dir, "email-signatures", createHash("sha256").update(email.trim().toLowerCase()).digest("hex") + ".json");
}
export function readSignature(email: string): EmailSignature {
  email = email.trim().toLowerCase();
  const file = fileFor(email);
  if (!existsSync(file)) return defaultSignature(email);
  return { email, ...validateSignatureFields(JSON.parse(readFileSync(file,"utf8"))) };
}
export function writeSignature(email: string, input: unknown): EmailSignature {
  const fields = validateSignatureFields(input);
  email = email.trim().toLowerCase();
  const file = fileFor(email);
  mkdirSync(path.dirname(file), {recursive:true,mode:0o700});
  const temp = file+"."+randomUUID()+".tmp";
  try { writeFileSync(temp,JSON.stringify(fields),{encoding:"utf8",mode:0o600,flag:"wx"});renameSync(temp,file); }
  finally { if (existsSync(temp)) unlinkSync(temp); }
  return {email,...fields};
}

export function signatureVersion(signature: EmailSignature): string { return createHash("sha256").update(JSON.stringify(signature)).digest("hex"); }
