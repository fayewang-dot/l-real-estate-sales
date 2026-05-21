/** Static narrative frameworks from L Real Estate Appraisal Sales handbook */

export const BUYER_COMPETITION_STEPS = [
  {
    step: "01",
    title: "Market positioning",
    body: "Calibrate the property within current suburb evidence so qualified buyers recognise value immediately.",
  },
  {
    step: "02",
    title: "Buyer exposure",
    body: "Deploy multi-channel reach across portals, database, and international networks aligned to your buyer profile.",
  },
  {
    step: "03",
    title: "Buyer engagement",
    body: "Structure inspections and feedback loops to identify serious purchasers and buying intent early.",
  },
  {
    step: "04",
    title: "Competition creation",
    body: "Convert parallel interest into structured competition — the mechanism that protects your final result.",
  },
  {
    step: "05",
    title: "Strategic negotiation",
    body: "Negotiate from strength with transparent vendor communication at every decision point.",
  },
] as const;

export const PRICING_LADDER = [
  { label: "Above optimal range", effect: "Buyer hesitation · reduced inspection velocity" },
  { label: "Optimal positioning", effect: "Strong enquiry · qualified inspections" },
  { label: "Competition zone", effect: "Multiple interested parties · negotiation leverage" },
  { label: "Maximum achievable result", effect: "Structured offers · premium settlement terms" },
] as const;

export const MARKETING_CHANNELS = [
  { name: "realestate.com.au", category: "Portal", weight: 45 },
  { name: "Domain", category: "Portal", weight: 18 },
  { name: "WeChat / RED", category: "International", weight: 12 },
  { name: "Buyer database", category: "Network", weight: 10 },
  { name: "Social media", category: "Digital", weight: 10 },
  { name: "Migration & partners", category: "Network", weight: 5 },
] as const;

export const DEFAULT_CAMPAIGN_WEEKS = [
  {
    period: "Week 1–2",
    title: "Preparation",
    description: "Authority, photography, 3D tour, copy, and launch collateral.",
  },
  {
    period: "Week 3",
    title: "Property launch",
    description: "Premium portal placement and coordinated buyer outreach.",
  },
  {
    period: "Week 3–5",
    title: "Open inspections",
    description: "Structured inspections with weekly vendor reporting and buyer qualification.",
  },
  {
    period: "Week 5–6",
    title: "Negotiation & exchange",
    description: "Offer management, competition leverage, and settlement pathway.",
  },
] as const;

export const WHY_CHOOSE_PILLARS = [
  "Deep Melbourne micro-market knowledge",
  "Asian & international buyer network",
  "Multi-channel marketing ecosystem",
  "Structured negotiation discipline",
] as const;
