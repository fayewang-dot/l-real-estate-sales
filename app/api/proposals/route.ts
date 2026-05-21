import { NextResponse } from "next/server";
import { createProposal, listProposals } from "@/lib/store";
import type { PropertyInput } from "@/lib/types";

export async function GET() {
  const proposals = await listProposals();
  return NextResponse.json({ proposals });
}

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as PropertyInput;
    if (!input.property_address?.trim() || !input.suburb?.trim()) {
      return NextResponse.json(
        { error: "Address and suburb are required" },
        { status: 400 }
      );
    }
    const proposal = await createProposal(input);
    return NextResponse.json({ proposal });
  } catch (err) {
    console.error("[proposals POST]", err);
    return NextResponse.json({ error: "Failed to save proposal" }, { status: 500 });
  }
}
