import type { ComparableRow, PropertyInput } from "@/lib/types";

function emptyComparable(): ComparableRow {
  return {
    address: "",
    sale_price: "",
    sold_date: "",
    days_on_market: 0,
    beds: 3,
    notes: "",
  };
}

export function defaultPropertyInput(): PropertyInput {
  return {
    owner_name: "",
    owner_email: "",
    property_address: "",
    suburb: "South Yarra",
    postcode: "3141",
    property_type: "Apartment",
    beds: 3,
    baths: 2,
    car_spaces: 2,
    land_size_sqm: "",
    estimate_low: 1_850_000,
    estimate_high: 2_050_000,
    special_features: "",
    hero_image_url: "",
    agent_name: "",
    agent_phone: "",
    agent_email: "",
    agency_name: "L Real Estate Sales",
    commission_pct: 1.65,
    marketing_budget: 8_500,
    comparables: [emptyComparable()],
    proposal_language: "en",
    selected_sales_ids: [],
  };
}
