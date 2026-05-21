import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";

const ITEMS = [
  "Professional photography",
  "3D virtual tour",
  "Online listing presentation",
  "Social media promotion",
  "Premium copywriting",
  "Floorplan",
];

export function ProfessionalMarketing({ text }: { text: string }) {
  const { translate } = useLanguage();
  return (
    <SectionShell
      id="pro-marketing"
      label={translate("section.proMarketing")}
      title={translate("section.proMarketing")}
    >
      <Reveal>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted md:text-base">{text}</p>
      </Reveal>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item, i) => (
          <Reveal key={item} delay={i * 0.05}>
            <div className="border-l border-gold/40 py-2 pl-4 text-sm text-ink">{item}</div>
          </Reveal>
        ))}
      </div>
    </SectionShell>
  );
}
