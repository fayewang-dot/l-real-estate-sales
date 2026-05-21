"use client";

import { motion } from "framer-motion";
import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import type { LocaleGeneratedContent } from "@/lib/types";

const DRIVERS = [
  { label: "Population growth", value: 82 },
  { label: "Migration demand", value: 74 },
  { label: "Rental fundamentals", value: 68 },
  { label: "Investor activity", value: 61 },
];

export function MarketInsights({ content }: { content: LocaleGeneratedContent }) {
  const paragraphs = [content.market_insights, content.market_commentary].filter(
    Boolean
  );

  return (
    <SectionShell
      id="market"
      label="Melbourne prestige market"
      title="Context for your campaign"
      dark
    >
      <div className="grid gap-16 lg:grid-cols-2">
        <div className="space-y-6">
          {paragraphs.flatMap((p) =>
            p.split("\n\n").map((block) => (
              <Reveal key={block.slice(0, 48)}>
                <p className="text-sm leading-relaxed text-cream/75 md:text-base">
                  {block}
                </p>
              </Reveal>
            ))
          )}
        </div>
        <Reveal delay={0.15}>
          <motion.div className="rounded-sm border border-white/10 bg-white/5 p-8 backdrop-blur-sm">
            <p className="text-[10px] uppercase tracking-widest text-gold-light/80">
              Market drivers
            </p>
            <div className="mt-8 space-y-6">
              {DRIVERS.map((d, i) => (
                <div key={d.label}>
                  <div className="mb-2 flex justify-between text-xs text-cream/60">
                    <span>{d.label}</span>
                    <span>{d.value}%</span>
                  </div>
                  <div className="h-px overflow-hidden bg-white/10">
                    <motion.div
                      className="h-full bg-gradient-to-r from-gold/60 to-gold-light/40"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${d.value}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: i * 0.08 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </Reveal>
      </div>
    </SectionShell>
  );
}
