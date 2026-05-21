"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { t, type MessageKey } from "@/lib/i18n";
import type { ContentLocale, ProposalLanguage } from "@/lib/types";

const STORAGE_KEY = "lre-sales-locale";

type Ctx = {
  locale: ContentLocale;
  setLocale: (l: ContentLocale) => void;
  proposalLanguage: ProposalLanguage;
  setProposalLanguage: (p: ProposalLanguage) => void;
  translate: (key: MessageKey) => string;
  showBilingual: boolean;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({
  children,
  defaultProposalLanguage = "en",
}: {
  children: ReactNode;
  defaultProposalLanguage?: ProposalLanguage;
}) {
  const [locale, setLocaleState] = useState<ContentLocale>("en");
  const [proposalLanguage, setProposalLanguage] =
    useState<ProposalLanguage>(defaultProposalLanguage);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as ContentLocale | null;
    if (stored === "en" || stored === "zh") setLocaleState(stored);
  }, []);

  const setLocale = useCallback((l: ContentLocale) => {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const translate = useCallback((key: MessageKey) => t(locale, key), [locale]);

  const showBilingual = proposalLanguage === "bilingual";

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      proposalLanguage,
      setProposalLanguage,
      translate,
      showBilingual,
    }),
    [locale, setLocale, proposalLanguage, translate, showBilingual]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}

export function LanguageToggle({ className }: { className?: string }) {
  const { locale, setLocale, translate } = useLanguage();

  return (
    <div
      className={className ?? "flex items-center gap-1 rounded-sm border border-[var(--line)] p-0.5 text-[10px] uppercase tracking-wider"}
      role="group"
      aria-label={translate("lang.toggle")}
    >
      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`px-2.5 py-1 transition-colors ${
          locale === "en" ? "bg-charcoal text-cream" : "text-ink-muted hover:text-ink"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLocale("zh")}
        className={`px-2.5 py-1 transition-colors ${
          locale === "zh" ? "bg-charcoal text-cream" : "text-ink-muted hover:text-ink"
        }`}
      >
        中文
      </button>
    </div>
  );
}
