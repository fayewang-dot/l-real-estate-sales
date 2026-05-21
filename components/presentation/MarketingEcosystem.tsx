"use client";

import { motion } from "framer-motion";
import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { MARKETING_CHANNELS } from "@/lib/appraisal-content";
import type { LocaleGeneratedContent } from "@/lib/types";

export function MarketingEcosystem({ content }: { content: LocaleGeneratedContent }) {
  const total = MARKETING_CHANNELS.reduce((s, c) => s + c.weight, 0);

  return (
    <SectionShell
      id="marketing"
      label="Marketing ecosystem"
      title="Multi-channel buyer reach"
      dark
    >
      <div className="grid gap-16 lg:grid-cols-2">
        <div className="space-y-6">
          <Reveal>
            <Prose text={content.marketing_ecosystem} />
          </Reveal>
          <Reveal delay={0.1}>
            <Prose text={content.buyer_network} />
          </Reveal>
        </div>
        <Reveal delay={0.15}>
          <div className="flex flex-col items-center">
            <div className="relative h-56 w-56">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                {MARKETING_CHANNELS.reduce(
                  (acc, ch, i) => {
                    const pct = (ch.weight / total) * 100;
                    const offset = acc.offset;
                    acc.parts.push(
                      <circle
                        key={ch.name}
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        strokeWidth="8"
                        stroke={`rgba(196, 165, 116, ${0.35 + i * 0.12})`}
                        strokeDasharray={`${pct * 2.64} 264`}
                        strokeDashoffset={-offset * 2.64}
                      />
                    );
                    acc.offset += pct;
                    return acc;
                  },
                  { parts: [] as React.ReactNode[], offset: 0 }
                ).parts}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-center text-[10px] uppercase tracking-widest text-cream/60">
                  Buyer
                  <br />
                  sources
                </p>
              </div>
            </div>
            <ul className="mt-10 w-full space-y-3">
              {MARKETING_CHANNELS.map((ch) => (
                <li
                  key={ch.name}
                  className="flex items-center justify-between border-b border-white/10 pb-2 text-sm"
                >
                  <span className="text-cream/80">{ch.name}</span>
                  <span className="text-gold-light">{ch.weight}%</span>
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
        <p key={p.slice(0, 48)} className="text-sm leading-relaxed text-cream/75 md:text-base">
          {p}
        </p>
      ))}
    </>
  );
}
