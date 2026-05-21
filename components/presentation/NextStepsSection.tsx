import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";
import type { NextStepsContent } from "@/lib/types";

export function NextStepsSection({ nextSteps }: { nextSteps: NextStepsContent }) {
  const { translate } = useLanguage();
  return (
    <section id="next-steps" className="luxury-gradient px-6 py-24 text-cream md:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <Reveal>
          <p className="text-[10px] uppercase tracking-[0.35em] text-gold-light">
            {translate("section.nextSteps")}
          </p>
          <p className="mt-8 text-sm leading-relaxed text-cream/80 md:text-base">
            {nextSteps.narrative}
          </p>
          <p className="mt-10 text-xs text-cream/50">
            Full legal name · Email · Phone · Sales Authority Agreement
          </p>
          <button
            type="button"
            className="mt-10 rounded-sm bg-gold px-10 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-charcoal"
          >
            {nextSteps.cta_label}
          </button>
        </Reveal>
      </div>
    </section>
  );
}
