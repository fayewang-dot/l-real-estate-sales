import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { BRAND_SYSTEM } from "@/lib/brand";
import type { LocaleGeneratedContent } from "@/lib/types";

export function StrategicApproach({ content }: { content: LocaleGeneratedContent }) {
  const s = content.strategic_approach;
  const pillars = [
    { title: "Positioning", body: s.positioning },
    { title: "Buyer competition", body: s.buyer_competition },
    { title: "Negotiation", body: s.negotiation },
  ];

  return (
    <SectionShell
      id="approach"
      label="Our approach"
      title="Three factors that determine your result"
    >
      <Reveal>
        <p className="max-w-3xl text-base leading-relaxed text-ink-muted md:text-lg">
          {s.overview}
        </p>
      </Reveal>
      <div className="mt-16 grid gap-8 md:grid-cols-3">
        {pillars.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.1}>
            <div className="group h-full border-t border-gold/40 pt-8 transition-colors hover:border-gold">
              <p className="font-display text-5xl font-light text-gold/30">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="font-display mt-4 text-2xl font-medium text-ink">
                {p.title}
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {p.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.2}>
        <p className="mt-16 text-center text-xs uppercase tracking-[0.25em] text-taupe">
          {BRAND_SYSTEM}
        </p>
      </Reveal>
    </SectionShell>
  );
}
