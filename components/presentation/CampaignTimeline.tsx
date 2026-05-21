import { SectionShell } from "@/components/presentation/SectionShell";
import { Reveal } from "@/components/presentation/Reveal";
import type { CampaignWeek, LocaleGeneratedContent } from "@/lib/types";

export function CampaignTimeline({ content }: { content: LocaleGeneratedContent }) {
  const weeks = content.campaign_weeks;

  return (
    <SectionShell id="timeline" label="Campaign" title="Strategic timeline">
      <Reveal>
        <p className="max-w-2xl text-sm leading-relaxed text-ink-muted md:text-base">
          {content.campaign_intro}
        </p>
      </Reveal>
      <div className="mt-16">
        {weeks.map((week, i) => (
          <TimelineRow key={week.period} week={week} index={i} isLast={i === weeks.length - 1} />
        ))}
      </div>
    </SectionShell>
  );
}

function TimelineRow({
  week,
  index,
  isLast,
}: {
  week: CampaignWeek;
  index: number;
  isLast: boolean;
}) {
  return (
    <Reveal delay={index * 0.08}>
      <div className="grid gap-6 md:grid-cols-[140px_1fr]">
        <div className="relative">
          <p className="text-[10px] uppercase tracking-widest text-gold">{week.period}</p>
          {!isLast ? (
            <div className="absolute left-3 top-8 hidden h-full w-px bg-[var(--line)] md:block" />
          ) : null}
        </div>
        <div className={`pb-12 ${isLast ? "" : "border-b border-[var(--line)]"}`}>
          <h3 className="font-display text-2xl font-medium text-ink">{week.title}</h3>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            {week.description}
          </p>
        </div>
      </div>
    </Reveal>
  );
}
