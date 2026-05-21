import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";
import { formatAud } from "@/lib/format";
import type { FeesContent } from "@/lib/types";

export function FeesSection({ fees }: { fees: FeesContent }) {
  const { translate } = useLanguage();
  return (
    <SectionShell id="fees" label={translate("section.fees")} title={translate("section.fees")}>
      <Reveal>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{fees.narrative}</p>
        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          <div className="border-t border-gold/40 pt-6">
            <p className="text-[10px] uppercase tracking-widest text-taupe">Commission</p>
            <p className="font-display mt-2 text-3xl text-ink">{fees.commission_pct}%</p>
          </div>
          <div className="border-t border-gold/40 pt-6">
            <p className="text-[10px] uppercase tracking-widest text-taupe">Marketing</p>
            <p className="font-display mt-2 text-3xl text-ink">
              {formatAud(fees.marketing_budget)}
            </p>
          </div>
        </div>
      </Reveal>
    </SectionShell>
  );
}
