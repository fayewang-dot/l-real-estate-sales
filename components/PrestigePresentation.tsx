"use client";

import { HeroCover } from "@/components/presentation/HeroCover";
import { StrategicApproach } from "@/components/presentation/StrategicApproach";
import { MarketInsights } from "@/components/presentation/MarketInsights";
import { StrategicPositioning } from "@/components/presentation/StrategicPositioning";
import { PrestigeTransactions } from "@/components/presentation/PrestigeTransactions";
import { BuyerCompetition } from "@/components/presentation/BuyerCompetition";
import { MarketingEcosystem } from "@/components/presentation/MarketingEcosystem";
import { CampaignTimeline } from "@/components/presentation/CampaignTimeline";
import { CaseStudySection } from "@/components/presentation/CaseStudySection";
import { WhyChooseUs } from "@/components/presentation/WhyChooseUs";
import { FinalRecommendation } from "@/components/presentation/FinalRecommendation";
import { PresentationToolbar } from "@/components/presentation/PresentationToolbar";
import { ExecutiveRecommendation } from "@/components/presentation/ExecutiveRecommendation";
import { ProfessionalMarketing } from "@/components/presentation/ProfessionalMarketing";
import { BuyerCompetitionEffect } from "@/components/presentation/BuyerCompetitionEffect";
import { FeesSection } from "@/components/presentation/FeesSection";
import { NextStepsSection } from "@/components/presentation/NextStepsSection";
import { useLanguage } from "@/components/LanguageProvider";
import { getLocaleContent } from "@/lib/content";
import { resolveViewLocale } from "@/lib/i18n";
import type { PresentationData } from "@/lib/types";

type Props = {
  data: PresentationData;
  shareUrl?: string;
  showToolbar?: boolean;
};

export function PrestigePresentation({ data, shareUrl, showToolbar = true }: Props) {
  const { locale, showBilingual, proposalLanguage } = useLanguage();
  const viewLocale = resolveViewLocale(proposalLanguage, locale);
  const content = getLocaleContent(data.generated, viewLocale);

  if (!content) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory px-6 text-ink-muted">
        Presentation content is being prepared.
      </div>
    );
  }

  const comparables =
    data.prestige_comparables.length > 0
      ? data.prestige_comparables
      : data.agency_top_sales;

  return (
    <div className="bg-ivory" id="presentation-root">
      {showToolbar && shareUrl ? (
        <PresentationToolbar shareUrl={shareUrl} propertyAddress={data.property_address} />
      ) : null}
      <HeroCover data={data} content={content} />
      <ExecutiveRecommendation text={content.executive_recommendation} />
      <StrategicApproach content={content} />
      <MarketInsights content={content} />
      <StrategicPositioning content={content} />
      <PrestigeTransactions comparables={comparables} suburb={data.suburb} />
      <BuyerCompetition content={content} />
      <MarketingEcosystem content={content} />
      <ProfessionalMarketing text={content.professional_marketing} />
      <CampaignTimeline content={content} />
      <CaseStudySection study={content.case_study} />
      <BuyerCompetitionEffect text={content.buyer_competition_effect} />
      <WhyChooseUs points={content.why_choose_us} />
      <FeesSection fees={content.fees} />
      <FinalRecommendation data={data} content={content} />
      <NextStepsSection nextSteps={content.next_steps} />
    </div>
  );
}
