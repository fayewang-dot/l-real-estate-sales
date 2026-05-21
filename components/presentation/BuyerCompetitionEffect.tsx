import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";

export function BuyerCompetitionEffect({ text }: { text: string }) {
  const { translate } = useLanguage();
  return (
    <SectionShell
      id="buyer-effect"
      label={translate("section.buyerEffect")}
      title={translate("section.buyerEffect")}
      dark
    >
      <Reveal>
        <p className="max-w-3xl text-sm leading-relaxed text-cream/80 md:text-base">{text}</p>
      </Reveal>
      <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-center text-xs uppercase tracking-widest text-gold-light">
        <span>Single buyer</span>
        <span className="text-cream/30">→</span>
        <span className="text-gold">Multiple buyers</span>
        <span className="text-cream/30">→</span>
        <span>Stronger result</span>
      </div>
    </SectionShell>
  );
}
