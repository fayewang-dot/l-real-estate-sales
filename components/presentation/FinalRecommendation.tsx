import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";
import { formatAud } from "@/lib/format";
import type { LocaleGeneratedContent, PresentationData } from "@/lib/types";

export function FinalRecommendation({
  data,
  content,
}: {
  data: PresentationData;
  content: LocaleGeneratedContent;
}) {
  const { translate } = useLanguage();

  return (
    <section
      id="recommendation"
      className="luxury-gradient px-6 py-28 text-cream md:py-36"
    >
      <div className="mx-auto max-w-4xl text-center">
        <Reveal>
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold-light">
            {translate("section.recommendation")}
          </p>
          <h2 className="font-display mt-6 text-4xl font-light md:text-5xl">
            Proceed with confidence
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="mt-10 space-y-6 text-left md:mx-auto md:max-w-2xl md:text-center">
            {content.final_recommendation.split("\n\n").map((p) => (
              <p
                key={p.slice(0, 48)}
                className="text-sm leading-relaxed text-cream/80 md:text-base"
              >
                {p}
              </p>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.2}>
          <p className="mt-12 font-display text-2xl text-gold-light">
            {content.vendor_commitment}
          </p>
        </Reveal>
        <Reveal delay={0.3}>
          <div className="mt-14 inline-flex flex-wrap justify-center gap-8 border-t border-white/15 pt-10 text-sm">
            <span>Marketing {formatAud(data.marketing_budget)}</span>
            <span>Commission {data.commission_pct}%</span>
            <span>{data.agent_name}</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
