"use client";

import { motion } from "framer-motion";
import { PropertyImage } from "@/components/PropertyImage";
import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";
import { SOLD_LISTINGS_URL } from "@/lib/brand";
import { formatAud } from "@/lib/format";
import type { SalesRecord } from "@/lib/types";

export function PrestigeTransactions({
  comparables,
  suburb,
}: {
  comparables: SalesRecord[];
  suburb: string;
}) {
  const { translate } = useLanguage();

  return (
    <SectionShell
      id="transactions"
      label={translate("section.transactions")}
      title={translate("section.transactions")}
      dark
    >
      <Reveal>
        <p className="max-w-2xl text-sm leading-relaxed text-cream/70">
          L Real Estate Sales — recent results in {suburb} and comparable prestige stock.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-6 sm:mt-14 sm:gap-8 md:grid-cols-2">
        {comparables.map((listing, i) => (
          <Reveal key={listing.id} delay={i * 0.08}>
            <TransactionCard listing={listing} featured={i === 0 && comparables.length > 1} />
          </Reveal>
        ))}
      </div>

      {comparables.length === 0 ? (
        <p className="mt-8 text-sm text-cream/50">
          Run <code className="text-gold-light">npm run scrape-sales</code> —{" "}
          <a href={SOLD_LISTINGS_URL} className="underline">
            lrealestate.com.au
          </a>
        </p>
      ) : null}
    </SectionShell>
  );
}

function TransactionCard({
  listing,
  featured,
}: {
  listing: SalesRecord;
  featured?: boolean;
}) {
  const specs = [
    `${listing.bedrooms} bed`,
    `${listing.bathrooms} bath`,
    listing.carSpaces ? `${listing.carSpaces} car` : null,
    listing.soldDate ?? null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.35 }}
      className={`overflow-hidden rounded-sm border border-white/8 bg-charcoal-light/40 ${
        featured ? "md:col-span-2" : ""
      }`}
    >
      <div
        className={`relative overflow-hidden ${
          featured ? "aspect-[16/10] sm:aspect-[21/9]" : "aspect-[4/3] sm:aspect-[16/10]"
        }`}
      >
        <PropertyImage
          manualImageUrl={listing.manualImageUrl}
          imageUrl={listing.imageUrl}
          alt={listing.address}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6">
          <p className="font-display text-2xl font-light text-cream sm:text-3xl md:text-4xl">
            {formatAud(listing.soldPrice)}
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-gold-light/90">
            {listing.suburb}
          </p>
          <h3 className="mt-2 font-display text-lg leading-snug text-cream sm:text-xl md:text-2xl">
            {listing.address}
          </h3>
        </div>
      </div>
      <div className="space-y-3 px-4 py-4 sm:px-6 sm:py-5">
        <p className="text-xs text-cream/55">{specs}</p>
        {listing.highlights.length > 0 ? (
          <p className="text-sm leading-relaxed text-cream/75">
            {listing.highlights.join(" · ")}
          </p>
        ) : null}
        {listing.isFeatured ? (
          <span className="inline-block border border-gold/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-gold-light">
            Prestige result
          </span>
        ) : null}
      </div>
    </motion.article>
  );
}
