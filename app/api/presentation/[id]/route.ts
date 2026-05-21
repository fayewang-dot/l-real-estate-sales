import { NextResponse } from "next/server";
import { buildPresentationData } from "@/lib/presentation";
import { getProposalById } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const proposal = await getProposalById(id);
  if (!proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const data = await buildPresentationData(proposal);
  return NextResponse.json({ data });
}
