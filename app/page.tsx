import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative min-h-[90vh] overflow-hidden luxury-gradient text-cream">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(212,188,148,0.12),transparent)]" />
          <div className="relative mx-auto flex min-h-[90vh] max-w-5xl flex-col justify-end px-6 pb-24 pt-32">
            <p className="text-[10px] font-semibold uppercase tracking-[0.4em] text-gold-light">
              {BRAND_NAME}
            </p>
            <h1 className="font-display mt-8 max-w-4xl text-5xl font-light leading-[1.05] md:text-7xl lg:text-8xl">
              Convince vendors
              <br />
              <span className="text-gold-light/90">before the first inspection</span>
            </h1>
            <p className="mt-10 max-w-xl text-base leading-relaxed text-cream/70 md:text-lg">
              {BRAND_TAGLINE}. Structured on our Appraisal Sales methodology — buyer
              competition, strategic pricing, and proof of performance from live agency
              results.
            </p>
            <div className="mt-14 flex flex-wrap gap-4">
              <Link
                href="/portal/login"
                className="rounded-sm bg-gold px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-charcoal transition-colors hover:bg-gold-light"
              >
                Agent portal
              </Link>
              <Link
                href="/p/south-yarra-demo-prestige"
                className="rounded-sm border border-cream/20 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-cream transition-colors hover:border-gold/40"
              >
                View sample
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-28">
          <p className="text-center text-[10px] uppercase tracking-[0.3em] text-taupe">
            The presentation journey
          </p>
          <div className="mt-16 grid gap-px bg-[var(--line)] md:grid-cols-3">
            {JOURNEY.map((item) => (
              <div key={item.title} className="bg-ivory p-10">
                <p className="font-display text-4xl font-light text-gold/40">{item.num}</p>
                <h3 className="font-display mt-4 text-xl text-ink">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">{item.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

const JOURNEY = [
  {
    num: "01",
    title: "Strategic approach",
    body: "Positioning, buyer competition, and negotiation — the three levers that define your result.",
  },
  {
    num: "02",
    title: "Proof of performance",
    body: "Prestige comparables from L Real Estate sold stock — not generic templates.",
  },
  {
    num: "03",
    title: "Share & present",
    body: "Cinematic vendor experience with PDF export and a single shareable link.",
  },
];
