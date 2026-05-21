import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { PRICING_LADDER } from "@/lib/appraisal-content";
import type { LocaleGeneratedContent } from "@/lib/types";

export function StrategicPositioning({ content }: { content: LocaleGeneratedContent }) {
  return (
    <SectionShell
      id="positioning"
      label="Strategic positioning"
      title="Where buyers recognise value"
    >
      <div className="grid gap-16 lg:grid-cols-2">
        <div className="space-y-6">
          <Reveal>
            <Prose text={content.strategic_positioning} />
          </Reveal>
          <Reveal delay={0.1}>
            <Prose text={content.pricing_psychology} />
          </Reveal>
        </div>
        <Reveal delay={0.15}>
          <div className="border-l border-gold/30 pl-8">
            <p className="text-[10px] uppercase tracking-widest text-taupe">
              Pricing logic
            </p>
            <ul className="mt-8 space-y-8">
              {PRICING_LADDER.map((step, i) => (
                <li key={step.label} className="relative">
                  <span className="font-display text-3xl font-light text-gold/40">
                    {i + 1}
                  </span>
                  <p className="mt-2 font-medium text-ink">{step.label}</p>
                  <p className="mt-1 text-sm text-ink-muted">{step.effect}</p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </SectionShell>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <>
      {text.split("\n\n").map((p) => (
        <p key={p.slice(0, 48)} className="text-sm leading-relaxed text-ink-muted md:text-base">
          {p}
        </p>
      ))}
    </>
  );
}
