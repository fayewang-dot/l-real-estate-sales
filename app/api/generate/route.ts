import { NextResponse } from "next/server";
import { generateProposalContent } from "@/lib/claude";
import { getAllSalesRecords, matchPrestigeSales } from "@/lib/sales-records";
import { getProposalById, saveGenerated, updateProposal } from "@/lib/store";
import type { PropertyInput } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      proposalId?: string;
      property: PropertyInput;
    };

    if (!body.property?.property_address?.trim()) {
      return NextResponse.json(
        { error: "Property address is required" },
        { status: 400 }
      );
    }

    const records = await getAllSalesRecords();
    const selected = matchPrestigeSales(
      records,
      body.property,
      body.property.selected_sales_ids ?? [],
      8
    );

    const generated = await generateProposalContent(body.property, selected);

    if (body.proposalId) {
      await updateProposal(body.proposalId, body.property);
      await saveGenerated(body.proposalId, generated);
      const saved = await getProposalById(body.proposalId);
      if (!saved) {
        return NextResponse.json({ error: "Proposal not found" }, { status: 404 });
      }
      return NextResponse.json({ generated, proposal: saved });
    }

    return NextResponse.json({ generated });
  } catch (err) {
    console.error("[generate]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 500 }
    );
  }
}
