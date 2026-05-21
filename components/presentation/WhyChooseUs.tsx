import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { WHY_CHOOSE_PILLARS } from "@/lib/appraisal-content";

export function WhyChooseUs({ points }: { points: string[] }) {
  const items = points.length >= 4 ? points : [...points, ...WHY_CHOOSE_PILLARS].slice(0, 4);

  return (
    <SectionShell id="why-us" label="Authority" title="Why vendors choose L Real Estate">
      <div className="grid gap-6 sm:grid-cols-2">
        {items.slice(0, 4).map((point, i) => (
          <Reveal key={point} delay={i * 0.08}>
            <div className="h-full border border-[var(--line)] bg-white/40 p-8 transition-shadow hover:shadow-[0_20px_60px_-30px_rgba(20,18,16,0.15)]">
              <p className="font-display text-5xl font-light text-gold/25">
                {String(i + 1).padStart(2, "0")}
              </p>
              <p className="mt-4 text-base leading-relaxed text-ink">{point}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}
