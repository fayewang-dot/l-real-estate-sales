import Image from "next/image";
import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import type { CaseStudyContent } from "@/lib/types";

const CASE_IMG =
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&q=80";

export function CaseStudySection({ study }: { study: CaseStudyContent }) {
  return (
    <section id="case-study" className="relative overflow-hidden">
      <div className="relative min-h-[70vh]">
        <Image
          src={CASE_IMG}
          alt={study.address}
          fill
          className="object-cover"
          sizes="100vw"
          unoptimized
        />
        <div className="absolute inset-0 bg-charcoal/75" />
      </div>
      <div className="absolute inset-0 flex items-center px-6 py-24">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="text-[10px] uppercase tracking-[0.35em] text-gold-light">
              Case study
            </p>
            <h2 className="font-display mt-4 text-4xl font-light text-cream md:text-5xl">
              {study.title}
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-12 grid gap-10 md:grid-cols-3">
              <Stat label="Property" value={study.address} />
              <Stat label="Initial guide" value={study.initial_estimate} />
              <Stat label="Result" value={study.final_result} accent />
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <div className="mt-12 max-w-3xl space-y-4">
              {study.narrative.split("\n\n").map((p) => (
                <p key={p.slice(0, 48)} className="text-sm leading-relaxed text-cream/80">
                  {p}
                </p>
              ))}
            </div>
            <ul className="mt-8 flex flex-wrap gap-4">
              {study.outcomes.map((o) => (
                <li
                  key={o}
                  className="border border-gold/30 px-4 py-2 text-xs uppercase tracking-wider text-gold-light"
                >
                  {o}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
      <p className={`mt-2 text-lg font-medium ${accent ? "text-gold-light" : "text-cream"}`}>
        {value}
      </p>
    </div>
  );
}
