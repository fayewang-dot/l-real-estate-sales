import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";

const execAsync = promisify(exec);

export async function POST() {
  if (process.env.NODE_ENV === "production" && !process.env.ALLOW_SALES_SYNC) {
    return NextResponse.json({ error: "Sync disabled in production" }, { status: 403 });
  }

  try {
    const script = path.join(process.cwd(), "scripts", "scrape-sold-listings.mjs");
    const { stdout, stderr } = await execAsync(`node "${script}"`, {
      cwd: process.cwd(),
      timeout: 120_000,
    });
    return NextResponse.json({ ok: true, stdout, stderr });
  } catch (err) {
    console.error("[sales-sync]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
