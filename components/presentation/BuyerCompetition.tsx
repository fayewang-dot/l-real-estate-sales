"use client";

import { motion } from "framer-motion";
import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { BUYER_COMPETITION_STEPS } from "@/lib/appraisal-content";
import type { LocaleGeneratedContent } from "@/lib/types";

export function BuyerCompetition({ content }: { content: LocaleGeneratedContent }) {
  return (
    <SectionShell
      id="competition"
      label="Buyer competition"
      title="Engineering the strongest result"
    >
      <Reveal>
        <Prose text={content.buyer_competition} />
      </Reveal>

      <div className="mt-20 space-y-0">
        {BUYER_COMPETITION_STEPS.map((step, i) => (
          <Reveal key={step.step} delay={i * 0.06}>
            <div className="grid gap-6 border-t border-[var(--line)] py-10 md:grid-cols-[80px_1fr]">
              <p className="font-display text-4xl font-light text-gold/50">{step.step}</p>
              <div>
                <h3 className="font-display text-2xl font-medium text-ink">{step.title}</h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>
              </div>
              {i < BUYER_COMPETITION_STEPS.length - 1 ? (
                <motion.div
                  className="col-span-full flex justify-center py-2 md:col-span-2"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                >
                  <span className="text-gold/40">↓</span>
                </motion.div>
              ) : null}
            </div>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <motion.div className="max-w-3xl space-y-4">
      {text.split("\n\n").map((p) => (
        <p key={p.slice(0, 48)} className="text-sm leading-relaxed text-ink-muted md:text-base">
          {p}
        </p>
      ))}
    </motion.div>
  );
}
