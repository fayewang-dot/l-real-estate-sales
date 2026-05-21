"use client";

import { useLanguage } from "@/components/LanguageProvider";

export function ExportPdfButton({
  className,
  filename = "L-Real-Estate-Sales-presentation.pdf",
}: {
  className?: string;
  filename?: string;
}) {
  const { translate } = useLanguage();

  function exportPdf() {
    const prev = document.title;
    document.title = filename.replace(/\.pdf$/i, "");
    window.print();
    setTimeout(() => {
      document.title = prev;
    }, 500);
  }

  return (
    <button
      type="button"
      onClick={exportPdf}
      className={
        className ??
        "rounded-sm bg-gold px-4 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-gold-light"
      }
    >
      {translate("toolbar.exportPdf")}
    </button>
  );
}
