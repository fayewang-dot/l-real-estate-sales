"use client";

import { CopyShareLink } from "@/components/CopyShareLink";
import { ExportPdfButton } from "@/components/ExportPdfButton";
import { LanguageToggle } from "@/components/LanguageProvider";
import { PDF_FILENAME_PREFIX } from "@/lib/brand";

export function PresentationToolbar({
  shareUrl,
  propertyAddress,
}: {
  shareUrl?: string;
  propertyAddress: string;
}) {
  const slug = propertyAddress
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  return (
    <div className="no-print fixed bottom-4 left-4 right-4 z-50 mx-auto flex max-w-lg flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-ivory/95 px-3 py-2 shadow-[0_20px_50px_-20px_rgba(20,18,16,0.25)] backdrop-blur-md sm:bottom-6 sm:left-1/2 sm:right-auto sm:max-w-none sm:-translate-x-1/2 sm:px-4">
      <LanguageToggle />
      {shareUrl ? <CopyShareLink url={shareUrl} /> : null}
      <ExportPdfButton filename={`${PDF_FILENAME_PREFIX}-${slug}.pdf`} />
    </div>
  );
}
