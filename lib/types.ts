export type ProposalStatus = "draft" | "published";
export type ProposalLanguage = "en" | "zh" | "bilingual";
export type ContentLocale = "en" | "zh";

export type SalesRecord = {
  id: string;
  address: string;
  suburb: string;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  carSpaces: number;
  landSize: number | null;
  internalSize: number | null;
  soldPrice: number;
  soldDate: string | null;
  imageUrl: string | null;
  manualImageUrl: string | null;
  highlights: string[];
  listingUrl: string;
  agency: string;
  agent: string | null;
  prestigeScore: number;
  isFeatured: boolean;
  scrapedAt: string;
};

export type ComparableRow = {
  address: string;
  sale_price: string;
  sold_date: string;
  days_on_market: number;
  beds: number;
  notes: string;
};

export type StrategicApproach = {
  overview: string;
  positioning: string;
  buyer_competition: string;
  negotiation: string;
};

export type CaseStudyContent = {
  title: string;
  address: string;
  initial_estimate: string;
  final_result: string;
  narrative: string;
  outcomes: string[];
};

export type CampaignWeek = {
  period: string;
  title: string;
  description: string;
};

export type FeesContent = {
  commission_pct: number;
  marketing_budget: number;
  narrative: string;
};

export type NextStepsContent = {
  narrative: string;
  cta_label: string;
};

export type LocaleGeneratedContent = {
  hero_headline: string;
  hero_statement: string;
  executive_recommendation: string;
  strategic_approach: StrategicApproach;
  market_insights: string;
  market_commentary: string;
  strategic_positioning: string;
  pricing_psychology: string;
  buyer_competition: string;
  buyer_network: string;
  marketing_ecosystem: string;
  professional_marketing: string;
  campaign_intro: string;
  campaign_weeks: CampaignWeek[];
  case_study: CaseStudyContent;
  buyer_competition_effect: string;
  why_choose_us: string[];
  fees: FeesContent;
  next_steps: NextStepsContent;
  vendor_commitment: string;
  final_recommendation: string;
  key_highlights: string[];
};

export type GeneratedContent = {
  en: LocaleGeneratedContent;
  zh?: LocaleGeneratedContent;
};

export type PropertyInput = {
  owner_name: string;
  owner_email: string;
  property_address: string;
  suburb: string;
  postcode: string;
  property_type: string;
  beds: number;
  baths: number;
  car_spaces: number;
  land_size_sqm: string;
  estimate_low: number;
  estimate_high: number;
  special_features: string;
  hero_image_url: string;
  agent_name: string;
  agent_phone: string;
  agent_email: string;
  agency_name: string;
  commission_pct: number;
  marketing_budget: number;
  comparables: ComparableRow[];
  proposal_language: ProposalLanguage;
  selected_sales_ids: string[];
};

export type Proposal = PropertyInput & {
  id: string;
  slug: string;
  status: ProposalStatus;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  generated: GeneratedContent | null;
};

export type PresentationData = Proposal & {
  prestige_comparables: SalesRecord[];
  agency_top_sales: SalesRecord[];
};
