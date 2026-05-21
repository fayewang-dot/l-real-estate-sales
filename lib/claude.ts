import Anthropic from "@anthropic-ai/sdk";
import { DEFAULT_CAMPAIGN_WEEKS } from "@/lib/appraisal-content";
import { buildComparablePromptBlock } from "@/lib/content";
import type {
  GeneratedContent,
  LocaleGeneratedContent,
  PropertyInput,
  ProposalLanguage,
  SalesRecord,
} from "@/lib/types";
import { formatAudRange } from "@/lib/format";

const MODEL = "claude-sonnet-4-20250514";

const LOCALE_SCHEMA = `{
  "hero_headline": "string",
  "hero_statement": "string",
  "executive_recommendation": "string",
  "strategic_approach": { "overview": "string", "positioning": "string", "buyer_competition": "string", "negotiation": "string" },
  "market_insights": "string",
  "market_commentary": "string",
  "strategic_positioning": "string",
  "pricing_psychology": "string",
  "buyer_competition": "string",
  "buyer_network": "string",
  "marketing_ecosystem": "string",
  "professional_marketing": "string",
  "campaign_intro": "string",
  "campaign_weeks": [{"period":"string","title":"string","description":"string"}],
  "case_study": { "title": "string", "address": "string", "initial_estimate": "string", "final_result": "string", "narrative": "string", "outcomes": ["string"] },
  "buyer_competition_effect": "string",
  "why_choose_us": ["string","string","string","string"],
  "fees": { "commission_pct": number, "marketing_budget": number, "narrative": "string" },
  "next_steps": { "narrative": "string", "cta_label": "string" },
  "vendor_commitment": "string",
  "final_recommendation": "string",
  "key_highlights": ["string"]
}`;

function buildPrompt(
  input: PropertyInput,
  sales: SalesRecord[],
  lang: ProposalLanguage
): string {
  const compEn = buildComparablePromptBlock(sales, "en");
  const compZh = buildComparablePromptBlock(sales, "zh");

  const langInstruction =
    lang === "zh"
      ? "Write ALL content in polished Simplified Chinese for high-end Melbourne Chinese-speaking property owners. Natural, premium, strategic — not literal translation."
      : lang === "bilingual"
        ? `Return JSON: { "en": ${LOCALE_SCHEMA}, "zh": ${LOCALE_SCHEMA} }. English: director-level Australian prestige agent. Chinese: polished Simplified Chinese, same strategic tone.`
        : "Write ALL content in Australian English. Director-level prestige agent tone.";

  return `You are a director at L Real Estate Sales, Melbourne (Marshall White / Kay & Burton calibre).

${langInstruction}

FORBIDDEN: dream home, stunning, amazing opportunity, hype, exclamation marks, AI tone.

Property: ${input.property_address}, ${input.suburb} ${input.postcode}
Type: ${input.property_type} · ${input.beds}/${input.baths}/${input.car_spaces}
Guide: ${formatAudRange(input.estimate_low, input.estimate_high)}
Vendor: ${input.owner_name}
Agent: ${input.agent_name}
Commission: ${input.commission_pct}% · Marketing: $${input.marketing_budget.toLocaleString("en-AU")}
Features: ${input.special_features || "—"}

${compEn}
${lang === "bilingual" ? compZh : ""}

Use Appraisal Sales framework: positioning → competition → negotiation.

${lang === "bilingual" ? "Return ONLY valid JSON with en and zh keys." : `Return ONLY valid JSON matching: ${LOCALE_SCHEMA}`}`;
}

export async function generateProposalContent(
  input: PropertyInput,
  sales: SalesRecord[] = []
): Promise<GeneratedContent> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey?.trim()) return fallbackContent(input, sales);

  const client = new Anthropic({ apiKey });
  const message = await client.messages.create({
    model: MODEL,
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: buildPrompt(input, sales, input.proposal_language),
      },
    ],
  });

  const text =
    message.content[0]?.type === "text" ? message.content[0].text : "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Claude did not return valid JSON");

  const parsed = JSON.parse(jsonMatch[0]) as GeneratedContent | LocaleGeneratedContent;

  if ("en" in parsed && parsed.en) return parsed as GeneratedContent;
  const en = parsed as LocaleGeneratedContent;
  if (input.proposal_language === "zh") return { en: en, zh: en };
  return { en };
}

function fallbackLocale(input: PropertyInput, locale: "en" | "zh"): LocaleGeneratedContent {
  const guide = formatAudRange(input.estimate_low, input.estimate_high);
  const isZh = locale === "zh";

  return {
    hero_headline: isZh
      ? `${input.suburb} 高端销售策略`
      : `A disciplined campaign for ${input.suburb}`,
    hero_statement: isZh
      ? `本方案阐述 L Real Estate Sales 如何为 ${input.property_address} 制定市场定位与买家竞争策略，价格区间 ${guide}。`
      : `L Real Estate Sales presents a structured campaign for ${input.property_address} at ${guide} — built on positioning, buyer competition, and negotiation discipline.`,
    executive_recommendation: isZh
      ? `我们建议以当前市场证据为基础，在 ${guide} 区间内启动高端推广，通过多渠道曝光建立买家竞争。`
      : `We recommend proceeding within ${guide}, supported by agency sold evidence and a structured six-week campaign designed to maximise competition among qualified buyers.`,
    strategic_approach: {
      overview: isZh
        ? "高端物业销售取决于三大要素：市场定位、买家竞争与策略性谈判。"
        : "At this level, outcome is determined by positioning, buyer competition, and negotiation — not hope.",
      positioning: isZh
        ? "我们将物业置于当前 ${input.suburb} 成交证据之内，使合格买家第一时间识别价值。"
        : `We anchor ${input.property_address} within current ${input.suburb} evidence so qualified buyers recognise value immediately.`,
      buyer_competition: isZh
        ? "目标不是单一买家，而是在谈判前建立多位合格买家的并行兴趣。"
        : "Our objective is parallel engagement among qualified purchasers before terms are discussed.",
      negotiation: isZh
        ? "每一项报价均结合买家资质、市场反馈与您的目标进行策略评估。"
        : "Every offer is assessed against buyer capacity, settlement risk, and live market feedback.",
    },
    market_insights: isZh
      ? `墨尔本优质物业市场持续吸引自住与投资者关注。${input.suburb} 区域表现稳健。`
      : `Melbourne's prestige corridors continue to absorb well-presented stock where pricing respects recent transactions.\n\nIn ${input.suburb}, specification and presentation quality materially influence days on market.`,
    market_commentary: isZh
      ? "国际买家与移民相关需求仍是内城区重要购买力来源。"
      : "International and migration-linked enquiry remains material across the inner city.",
    strategic_positioning: isZh
      ? `建议价格区间 ${guide} 基于规格、呈现质量及可比成交。过高定价将减少看房流量。`
      : `Our guide of ${guide} reflects specification and comparable evidence. Pricing above buyer expectation reduces inspection velocity.`,
    pricing_psychology: isZh
      ? "定价不是最高期望，而是让买家感到公平并愿意竞争的区间。"
      : "Pricing is the range where value is recognised and competition forms — not the highest hoped-for number.",
    buyer_competition: isZh
      ? "L Real Estate 买家竞争系统通过定位、曝光、互动与谈判，最大化您的成交结果。"
      : "The L Real Estate Buyer Competition System™ sequences exposure and engagement so no single buyer defines your outcome.",
    buyer_network: isZh
      ? "覆盖 Realestate.com.au、Domain、微信、小红书、买家数据库及国际买家网络。"
      : "Reach spans realestate.com.au, Domain, WeChat, RED, social channels, migration partners, and our qualified database.",
    marketing_ecosystem: isZh
      ? "整合澳洲主流平台与亚洲社交媒体，确保本地及国际买家同步触达。"
      : "Integrated portal and social ecosystem ensures local and international buyers are reached concurrently.",
    professional_marketing: isZh
      ? "专业摄影、3D 看房、户型图、高端文案与社交媒体推广构成完整呈现。"
      : "Professional photography, 3D tour, floorplan, premium copy, and social promotion form the presentation foundation.",
    campaign_intro: isZh
      ? "_campaign peaks at launch and converts serious interest within a defined window."
      : "The campaign peaks at launch and converts serious interest within a defined window.",
    campaign_weeks: DEFAULT_CAMPAIGN_WEEKS.map((w) => ({
      ...w,
      title: isZh
        ? w.title.includes("Preparation")
          ? "准备阶段"
          : w.title.includes("launch")
            ? "正式上市"
            : w.title.includes("inspection")
              ? "开放看房"
              : w.title.includes("Negotiation")
                ? "谈判成交"
                : w.title
        : w.title,
    })),
    case_study: {
      title: isZh ? "成功案例" : "Campaign result",
      address: "2801N/889 Collins Street, Docklands",
      initial_estimate: "$850,000 – $900,000",
      final_result: isZh ? "$938,000 — 楼内最高成交价" : "$938,000 — strongest result in the building",
      narrative: isZh
        ? "通过多次看房与结构化谈判，最终成交高于初始预期。"
        : "Multiple inspections and structured negotiation achieved a result above the initial guide.",
      outcomes: isZh
        ? ["强劲开盘咨询", "多位合格买家", "高于初始指导价成交"]
        : ["Strong launch enquiry", "Multiple qualified inspections", "Result above initial guide"],
    },
    buyer_competition_effect: isZh
      ? "当多位买家同时竞争时，您获得更好的价格与条款，而非被迫接受单一报价。"
      : "When multiple buyers compete, you gain leverage on price and terms — rather than accepting a single offer under pressure.",
    why_choose_us: isZh
      ? ["深度市场研究", "国际买家网络", "整合营销系统", "策略性谈判"]
      : [
          "Evidence-led suburb intelligence",
          "International buyer network",
          "Integrated marketing ecosystem",
          "Director-level negotiation",
        ],
    fees: {
      commission_pct: input.commission_pct,
      marketing_budget: input.marketing_budget,
      narrative: isZh
        ? `佣金 ${input.commission_pct}%，市场推广预算约 $${input.marketing_budget.toLocaleString("en-AU")}，透明专业。`
        : `Commission ${input.commission_pct}% and marketing investment of approximately $${input.marketing_budget.toLocaleString("en-AU")} — transparent and aligned to campaign scope.`,
    },
    next_steps: {
      narrative: isZh
        ? "如您认可本方案，请提供全名、电邮及电话，我们将准备销售授权文件并启动准备阶段。"
        : "If you approve this strategy, please provide your full legal name, email, and phone so we may prepare the Sales Authority Agreement and commence preparation.",
      cta_label: isZh ? "确认并进入下一步" : "Approve & proceed",
    },
    vendor_commitment: isZh
      ? `${input.agent_name} 将亲自负责整个销售流程，确保定位、买家与谈判均达到最高标准。`
      : `${input.agent_name} will personally lead your campaign — right pricing, right buyers, disciplined negotiation.`,
    final_recommendation: isZh
      ? `我们建议按 ${guide} 启动销售。L Real Estate Sales 专注于为您实现最优成交结果。`
      : `We recommend proceeding at ${guide}. L Real Estate Sales is focused on the strongest achievable result for ${input.property_address}.`,
    key_highlights: isZh
      ? ["买家竞争系统", "可比成交证据", "多渠道营销", "六周销售计划", "总监级谈判"]
      : [
          "Buyer Competition System™",
          "Agency sold-record proof",
          "Multi-channel reach",
          "Six-week campaign",
          "Director-led negotiation",
        ],
  };
}

function fallbackContent(
  input: PropertyInput,
  _sales: SalesRecord[]
): GeneratedContent {
  const en = fallbackLocale(input, "en");
  if (input.proposal_language === "zh") return { en: fallbackLocale(input, "zh") };
  if (input.proposal_language === "bilingual") {
    return { en, zh: fallbackLocale(input, "zh") };
  }
  return { en };
}
