import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import { useLanguage } from "@/components/LanguageProvider";

export function ExecutiveRecommendation({ text }: { text: string }) {
  const { translate } = useLanguage();
  return (
    <SectionShell
      id="executive"
      label={translate("section.executive")}
      title={translate("section.executive")}
      className="bg-cream"
    >
      <Reveal>
        <p className="max-w-3xl font-display text-2xl font-light leading-relaxed text-ink md:text-3xl">
          {text}
        </p>
      </Reveal>
    </SectionShell>
  );
}
