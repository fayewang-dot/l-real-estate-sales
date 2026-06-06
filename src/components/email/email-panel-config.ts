import type { WorkflowStage } from "@/types/listing";
export const AD_FEE_EMAIL_STAGE = "Advertising fee requested" as const;
export const OFFER_INSTRUCTION_EMAIL_STAGE = "Offer instruction sent" as const;

export const STAGE_EMAIL_KIND: Partial<Record<WorkflowStage, "ad-fee">> = {
  [AD_FEE_EMAIL_STAGE]: "ad-fee",
};

export const EMAIL_PANEL_UI: Record<
  "ad-fee",
  {
    collapseLabel: string;
    stepNumber: number;
    templatesHint: string;
  }
> = {
  "ad-fee": {
    collapseLabel: "广告费邮件",
    stepNumber: 3,
    templatesHint: "Advertising fee template",
  },
};
