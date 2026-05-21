"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { PropertyImage } from "@/components/PropertyImage";
import { BRAND_NAME } from "@/lib/brand";
import { LUXURY_FALLBACK_GRADIENT, resolvePropertyImage } from "@/lib/images";
import type { LocaleGeneratedContent, PresentationData } from "@/lib/types";
import { formatAudRange } from "@/lib/format";

export function HeroCover({
  data,
  content,
}: {
  data: PresentationData;
  content: LocaleGeneratedContent;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const hasHero = Boolean(resolvePropertyImage(data.hero_image_url, null));

  return (
    <section ref={ref} className="relative min-h-[85vh] overflow-hidden sm:min-h-[92vh]">
      <motion.div style={{ y }} className="absolute inset-0">
        {hasHero ? (
          <PropertyImage
            manualImageUrl={data.hero_image_url}
            imageUrl={null}
            alt={data.property_address}
            priority
          />
        ) : (
          <div className="h-full w-full" style={{ background: LUXURY_FALLBACK_GRADIENT }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-charcoal/50 via-charcoal/40 to-charcoal/92" />
      </motion.div>

      <div className="relative z-10 flex min-h-[85vh] flex-col justify-end px-4 pb-16 pt-24 sm:min-h-[92vh] sm:px-6 sm:pb-28 sm:pt-32">
        <div className="mx-auto w-full max-w-5xl">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.1 }}
            className="text-[10px] font-semibold uppercase tracking-[0.35em] text-gold-light sm:tracking-[0.4em]"
          >
            {BRAND_NAME} · Prestige Presentation
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="font-display mt-4 max-w-4xl text-4xl font-light leading-[1.08] text-cream sm:mt-6 sm:text-6xl md:text-7xl lg:text-8xl"
          >
            {content.hero_headline}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.35 }}
            className="mt-5 max-w-2xl text-sm leading-relaxed text-cream/80 sm:mt-8 sm:text-base md:text-lg"
          >
            {content.hero_statement}
          </motion.p>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="mt-10 grid gap-6 border-t border-white/15 pt-8 sm:mt-14 sm:grid-cols-3 sm:gap-10 sm:pt-10"
          >
            <Meta label="Property" value={data.property_address} />
            <Meta label="Suburb" value={`${data.suburb} ${data.postcode}`} />
            <Meta
              label="Guide"
              value={formatAudRange(data.estimate_low, data.estimate_high)}
              accent
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Meta({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-widest text-white/40">{label}</p>
      <p
        className={`mt-1 line-clamp-3 text-sm font-medium sm:text-base ${
          accent ? "text-gold-light" : "text-cream/90"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
