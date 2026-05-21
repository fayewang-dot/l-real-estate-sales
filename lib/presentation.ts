import {
  getAgencyTopSales,
  getAllSalesRecords,
  matchPrestigeSales,
} from "@/lib/sales-records";
import type { PresentationData, Proposal } from "@/lib/types";

export async function buildPresentationData(
  proposal: Proposal
): Promise<PresentationData> {
  const records = await getAllSalesRecords();
  const prestige_comparables = matchPrestigeSales(
    records,
    proposal,
    proposal.selected_sales_ids,
    6
  );
  const agency_top_sales = await getAgencyTopSales(4);

  return {
    ...proposal,
    prestige_comparables,
    agency_top_sales,
  };
}
