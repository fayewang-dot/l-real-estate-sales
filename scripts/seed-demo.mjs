import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const slug = "south-yarra-demo-prestige";
const DATA_DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "proposals.json");

const proposal = {
  id: randomUUID(),
  slug,
  status: "published",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  published_at: new Date().toISOString(),
  owner_name: "James & Sarah Mitchell",
  owner_email: "vendor@example.com",
  property_address: "42 Toorak Road West",
  suburb: "South Yarra",
  postcode: "3141",
  property_type: "Apartment",
  beds: 3,
  baths: 2,
  car_spaces: 2,
  land_size_sqm: "",
  estimate_low: 1850000,
  estimate_high: 2050000,
  special_features:
    "North-facing living, Miele kitchen, resort-style amenities, walk to Chapel Street",
  hero_image_url:
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1920&q=85",
  agent_name: "Alexandra Chen",
  agent_phone: "0412 345 678",
  agent_email: "alexandra@example.com",
  agency_name: "L Real Estate",
  commission_pct: 1.65,
  marketing_budget: 8500,
  comparables: [
    {
      address: "18 Domain Road, South Yarra",
      sale_price: "$1,925,000",
      sold_date: "Feb 2026",
      days_on_market: 24,
      beds: 3,
      notes: "Similar aspect",
    },
  ],
  matched_sold_ids: ["south-yarra-prestige", "docklands-889-collins"],
  generated: {
    hero_headline: "Elevated South Yarra living on Toorak Road West",
    hero_statement:
      "A considered campaign for 42 Toorak Road West — positioned for discerning owner-occupiers, with disciplined price guidance and buyer competition at the centre of our method.",
    strategic_approach: {
      overview:
        "Selling at this level requires precision across positioning, competition, and negotiation. Our objective is the strongest achievable result — not simply a sale.",
      positioning:
        "We will anchor your residence within current South Yarra evidence so qualified buyers recognise value from the first inspection.",
      buyer_competition:
        "Our focus is parallel engagement among serious purchasers before terms are discussed — protecting your leverage.",
      negotiation:
        "Every offer is assessed against buyer capacity, settlement risk, and live market feedback, with transparent counsel throughout.",
    },
    market_insights:
      "South Yarra's owner-occupier corridor continues to absorb well-presented stock where pricing respects recent transactions.\n\nThree-bedroom apartments with secure parking and natural light remain tightly contested among upgraders and selective investors.",
    market_commentary:
      "International enquiry remains material for assets with strong amenity and transport connectivity — particularly where presentation supports premium portal performance.",
    strategic_positioning:
      "Our guide reflects specification, presentation quality, and the most recent comparable evidence. We will validate buyer response at launch.\n\nPositioning within buyer expectation accelerates inspections; competition then governs the final result.",
    pricing_psychology:
      "The guide is not the highest number we hope for — it is the range where value is recognised and multiple parties engage.",
    buyer_competition:
      "The L Real Estate Buyer Competition System™ sequences exposure and engagement so no single buyer defines your outcome.\n\nWeekly reporting tracks inspection quality and offer proximity before momentum is lost.",
    marketing_ecosystem:
      "Your campaign integrates realestate.com.au and Domain premium placement with WeChat and RED distribution, supported by our qualified buyer database.\n\nProfessional photography and 3D tour assets are non-negotiable at this price point.",
    buyer_network:
      "We maintain active relationships with migration partners and investors targeting Melbourne's inner south and CBD corridors.",
    campaign_intro:
      "The campaign peaks attention at launch, sustains inspection momentum, and converts serious interest within a defined window.",
    campaign_weeks: [
      {
        period: "Week 1–2",
        title: "Preparation",
        description: "Authority, photography, 3D tour, and launch collateral.",
      },
      {
        period: "Week 3",
        title: "Property launch",
        description: "Premium portal placement and coordinated outreach.",
      },
      {
        period: "Week 3–5",
        title: "Open inspections",
        description: "Structured inspections with weekly vendor reporting.",
      },
      {
        period: "Week 5–6",
        title: "Negotiation",
        description: "Offer management and competition leverage.",
      },
    ],
    case_study: {
      title: "Buyer competition in practice",
      address: "2801N/889 Collins Street, Docklands",
      initial_estimate: "$850,000 – $900,000",
      final_result: "$938,000 — strongest result in the building",
      narrative:
        "Multiple inspections created parallel interest before terms were requested. Structured negotiation converted competition into a result above the initial guide.",
      outcomes: [
        "Strong launch enquiry",
        "Multiple qualified inspections",
        "Result above initial guide",
      ],
    },
    why_choose_us: [
      "Evidence-led South Yarra pricing",
      "International buyer network",
      "Integrated marketing ecosystem",
      "Director-level negotiation",
    ],
    vendor_commitment:
      "Alexandra Chen will lead your campaign personally — right pricing, right buyers, disciplined negotiation.",
    final_recommendation:
      "We recommend proceeding with the proposed guide and campaign structure. Upon your approval, preparation commences immediately.\n\nOur focus is singular: the strongest achievable result for 42 Toorak Road West.",
    key_highlights: [
      "Buyer Competition System™",
      "Agency sold-record evidence",
      "Multi-channel international reach",
      "Structured six-week campaign",
      "Director-led negotiation",
    ],
  },
};

let store = { proposals: [] };
try {
  store = JSON.parse(await readFile(FILE, "utf8"));
} catch {
  /* empty */
}

store.proposals = store.proposals.filter((p) => p.slug !== slug);
store.proposals.push(proposal);

await mkdir(DATA_DIR, { recursive: true });
await writeFile(FILE, JSON.stringify(store, null, 2));
console.log(`Demo presentation: /p/${slug}`);
