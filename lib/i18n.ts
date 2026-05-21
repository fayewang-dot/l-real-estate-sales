import en from "@/locales/en.json";
import zh from "@/locales/zh.json";
import type { ContentLocale, ProposalLanguage } from "@/lib/types";

export type Locale = ContentLocale;
export type MessageKey = keyof typeof en;

const messages: Record<Locale, Record<MessageKey, string>> = { en, zh };

export function t(locale: Locale, key: MessageKey): string {
  return messages[locale][key] ?? messages.en[key] ?? key;
}

export function proposalLanguageToLocales(lang: ProposalLanguage): ContentLocale[] {
  if (lang === "bilingual") return ["en", "zh"];
  return [lang];
}

export function resolveViewLocale(
  proposalLanguage: ProposalLanguage,
  userLocale: ContentLocale
): ContentLocale {
  if (proposalLanguage === "bilingual") return userLocale;
  return proposalLanguage;
}
