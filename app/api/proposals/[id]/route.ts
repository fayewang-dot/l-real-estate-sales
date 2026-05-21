import { NextResponse } from "next/server";
import { getProposalById, publishProposal, updateProposal } from "@/lib/store";
import type { PropertyInput } from "@/lib/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const proposal = await getProposalById(id);
  if (!proposal) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ proposal });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const body = (await request.json()) as {
    property?: PropertyInput;
    action?: "publish";
  };

  if (body.action === "publish") {
    const published = await publishProposal(id);
    if (!published) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ proposal: published });
  }

  if (body.property) {
    const updated = await updateProposal(id, body.property);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ proposal: updated });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
