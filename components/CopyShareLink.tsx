"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

export function CopyShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const { translate } = useLanguage();

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="rounded-sm border border-gold/40 bg-gold/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold transition-colors hover:bg-gold/20"
    >
      {copied ? translate("toolbar.copied") : translate("toolbar.copyLink")}
    </button>
  );
}
