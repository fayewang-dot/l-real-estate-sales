import { NextResponse } from "next/server";
import {
  filterSalesRecords,
  getAllSalesRecords,
  matchPrestigeSales,
} from "@/lib/sales-records";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const records = await getAllSalesRecords();

  if (searchParams.get("auto") === "1") {
    const matched = matchPrestigeSales(
      records,
      {
        suburb: searchParams.get("suburb") ?? "",
        property_type: searchParams.get("propertyType") ?? "Apartment",
        beds: Number(searchParams.get("bedrooms") ?? "2"),
        estimate_low: Number(searchParams.get("estimateLow") ?? "0"),
        estimate_high: Number(searchParams.get("estimateHigh") ?? "0"),
        selected_sales_ids: [],
      } as Parameters<typeof matchPrestigeSales>[1],
      [],
      6
    );
    return NextResponse.json({ records: matched });
  }

  const filtered = filterSalesRecords(records, {
    suburb: searchParams.get("suburb") ?? undefined,
    propertyType: searchParams.get("propertyType") ?? undefined,
    bedrooms: searchParams.get("bedrooms") ? Number(searchParams.get("bedrooms")) : undefined,
    minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    sort: (searchParams.get("sort") as "prestige" | "price_desc" | "newest") ?? "prestige",
    limit: 24,
  });

  return NextResponse.json({ records: filtered });
}
