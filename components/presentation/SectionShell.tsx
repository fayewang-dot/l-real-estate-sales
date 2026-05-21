import { Reveal } from "@/components/presentation/Reveal";

type Props = {
  id?: string;
  label: string;
  title: string;
  children: React.ReactNode;
  dark?: boolean;
  className?: string;
};

export function SectionShell({
  id,
  label,
  title,
  children,
  dark = false,
  className = "",
}: Props) {
  return (
    <section
      id={id}
      className={`px-4 py-16 sm:px-6 sm:py-24 md:py-32 ${dark ? "bg-charcoal text-cream" : "bg-ivory text-ink"} ${className}`}
    >
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <p
            className={`text-[10px] font-semibold uppercase tracking-[0.35em] ${
              dark ? "text-gold-light/80" : "text-taupe"
            }`}
          >
            {label}
          </p>
          <h2
            className={`font-display mt-4 text-4xl font-light leading-tight md:text-5xl ${
              dark ? "text-cream" : "text-ink"
            }`}
          >
            {title}
          </h2>
        </Reveal>
        <div className="mt-12 md:mt-16">{children}</div>
      </div>
    </section>
  );
}
