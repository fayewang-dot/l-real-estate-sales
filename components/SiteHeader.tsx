import Link from "next/link";
import { LanguageToggle } from "@/components/LanguageProvider";
import { BRAND_LOCATION, BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand";

type Props = {
  dark?: boolean;
  showLang?: boolean;
};

export function SiteHeader({ dark = false, showLang = true }: Props) {
  return (
    <header
      className={
        dark
          ? "border-b border-white/10 bg-transparent"
          : "border-b border-[var(--line)] bg-ivory/80 backdrop-blur-md"
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/">
          <p
            className={`font-display text-2xl font-semibold tracking-wide ${
              dark ? "text-cream" : "text-ink"
            }`}
          >
            {BRAND_NAME}
          </p>
          <p
            className={`mt-0.5 text-[10px] uppercase tracking-[0.25em] ${
              dark ? "text-gold-light/80" : "text-ink-muted"
            }`}
          >
            {BRAND_TAGLINE}
          </p>
        </Link>
        <nav className="flex items-center gap-4">
          {showLang ? <LanguageToggle /> : null}
          <Link
            href="/portal"
            className={`text-sm font-medium transition-colors ${
              dark
                ? "text-gold-light hover:text-cream"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Portal
          </Link>
          <Link
            href="/create"
            className={`text-sm font-medium transition-colors ${
              dark
                ? "text-gold-light hover:text-cream"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            New
          </Link>
          <span
            className={`hidden text-[10px] uppercase tracking-widest sm:inline ${
              dark ? "text-white/40" : "text-ink-muted/60"
            }`}
          >
            {BRAND_LOCATION}
          </span>
        </nav>
      </div>
    </header>
  );
}
