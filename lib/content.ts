import type {
  ContentLocale,
  GeneratedContent,
  LocaleGeneratedContent,
  ProposalLanguage,
} from "@/lib/types";

export function getLocaleContent(
  generated: GeneratedContent | null,
  locale: ContentLocale
): LocaleGeneratedContent | null {
  if (!generated) return null;
  if (locale === "zh" && generated.zh) return generated.zh;
  return generated.en;
}

export function formatSoldPriceAud(amount: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildComparablePromptBlock(
  records: Array<{ address: string; suburb: string; soldPrice: number; soldDate: string | null }>,
  locale: ContentLocale
): string {
  if (!records.length) return locale === "zh" ? "暂无选中可比成交。" : "No comparable sales selected.";
  const lines = records.map((r) => {
    const price = formatSoldPriceAud(r.soldPrice);
    const date = r.soldDate ? ` (${r.soldDate})` : "";
    return `- ${r.address}, ${r.suburb} — ${locale === "zh" ? "成交" : "Sold"} ${price}${date}`;
  });
  return locale === "zh"
    ? `高端可比成交：\n${lines.join("\n")}`
    : `Comparable prestige sales:\n${lines.join("\n")}`;
}
