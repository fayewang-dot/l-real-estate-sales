import type { Listing, WorkflowStage } from "@/types/listing";
import type { WorkflowEmailKind } from "@/lib/storage/email-template-storage";

export type ManualEmailSentFields = {
  sentTo: keyof Listing;
  sentAt: keyof Listing;
  notes: keyof Listing;
};

export type ManualEmailStageConfig = {
  kind: WorkflowEmailKind;
  workflowStage: WorkflowStage;
  collapseLabel: string;
  stepNumber: number;
  templatesHint: string;
  auditAction: string;
  fields: ManualEmailSentFields;
  recipientPrefill: "none" | "buyers" | "vendor";
  /** Shown in panel when Gmail cannot attach files in-app */
  attachmentHint?: string;
};

export const OFFER_INSTRUCTION_STAGE = "Offer instruction sent" as const;
export const OFFER_SIGNED_STAGE = "Offer signed" as const;
export const DEPOSIT_PAYMENT_STAGE = "Deposit payment requested" as const;
export const SOLD_UPDATE_STAGE = "Sold update" as const;
export const PRE_SETTLEMENT_STAGE = "Pre-settlement inspection" as const;
export const VENDOR_BANK_STAGE = "Vendor bank details" as const;
export const ACCOUNTANT_DEPOSIT_STAGE = "Accountant deposit release" as const;

function buyerRecipients(listing: Listing): string {
  return listing.buyerEmail.trim();
}

function vendorRecipients(listing: Listing): string {
  return listing.vendorEmail.trim();
}

export const MANUAL_EMAIL_BY_STAGE: Partial<
  Record<WorkflowStage, ManualEmailStageConfig>
> = {
  [OFFER_INSTRUCTION_STAGE]: {
    kind: "offer-instruction",
    workflowStage: OFFER_INSTRUCTION_STAGE,
    collapseLabel: "Offer instruction 邮件",
    stepNumber: 6,
    templatesHint: "Offer instruction template",
    auditAction: "Offer instruction email sent via Gmail",
    recipientPrefill: "buyers",
    fields: {
      sentTo: "offerInstructionSentTo",
      sentAt: "offerInstructionSentAt",
      notes: "offerInstructionNotes",
    },
  },
  [OFFER_SIGNED_STAGE]: {
    kind: "offer-signed-deposit",
    workflowStage: OFFER_SIGNED_STAGE,
    collapseLabel: "Offer signed — $2,000 deposit 邮件",
    stepNumber: 7,
    templatesHint: "Offer signed $2k deposit template",
    auditAction: "Offer signed deposit email sent via Gmail",
    recipientPrefill: "buyers",
    fields: {
      sentTo: "offerSignedEmailSentTo",
      sentAt: "offerSignedEmailSentAt",
      notes: "offerSignedEmailNotes",
    },
  },
  [DEPOSIT_PAYMENT_STAGE]: {
    kind: "deposit-payment",
    workflowStage: DEPOSIT_PAYMENT_STAGE,
    collapseLabel: "Deposit payment 邮件",
    stepNumber: 8,
    templatesHint: "Deposit payment template",
    auditAction: "Deposit payment email sent via Gmail",
    recipientPrefill: "buyers",
    fields: {
      sentTo: "depositPaymentEmailSentTo",
      sentAt: "depositPaymentEmailSentAt",
      notes: "depositPaymentEmailNotes",
    },
  },
  [SOLD_UPDATE_STAGE]: {
    kind: "sold-update",
    workflowStage: SOLD_UPDATE_STAGE,
    collapseLabel: "Sold update — Welcome Pack 邮件",
    stepNumber: 10,
    templatesHint: "Sold update Welcome Pack template",
    auditAction: "Sold update Welcome Pack email sent via Gmail",
    recipientPrefill: "buyers",
    attachmentHint:
      "This email references a Welcome Pack attachment. After sending via Gmail, open the sent message in Gmail and attach the Welcome Pack PDF manually (in-app send does not support attachments yet).",
    fields: {
      sentTo: "soldUpdateEmailSentTo",
      sentAt: "soldUpdateEmailSentAt",
      notes: "soldUpdateEmailNotes",
    },
  },
  [PRE_SETTLEMENT_STAGE]: {
    kind: "pre-settlement",
    workflowStage: PRE_SETTLEMENT_STAGE,
    collapseLabel: "Pre-settlement inspection 邮件",
    stepNumber: 11,
    templatesHint: "Pre-settlement inspection template",
    auditAction: "Pre-settlement inspection email sent via Gmail",
    recipientPrefill: "buyers",
    fields: {
      sentTo: "preSettlementEmailSentTo",
      sentAt: "preSettlementEmailSentAt",
      notes: "preSettlementEmailNotes",
    },
  },
  [VENDOR_BANK_STAGE]: {
    kind: "vendor-bank",
    workflowStage: VENDOR_BANK_STAGE,
    collapseLabel: "Vendor bank details 邮件",
    stepNumber: 12,
    templatesHint: "Vendor bank details template",
    auditAction: "Vendor bank details email sent via Gmail",
    recipientPrefill: "vendor",
    fields: {
      sentTo: "vendorBankEmailSentTo",
      sentAt: "vendorBankEmailSentAt",
      notes: "vendorBankEmailNotes",
    },
  },
  [ACCOUNTANT_DEPOSIT_STAGE]: {
    kind: "accountant-deposit",
    workflowStage: ACCOUNTANT_DEPOSIT_STAGE,
    collapseLabel: "Accountant deposit release 邮件",
    stepNumber: 14,
    templatesHint: "Accountant deposit release template",
    auditAction: "Accountant deposit release email sent via Gmail",
    recipientPrefill: "none",
    fields: {
      sentTo: "accountantDepositEmailSentTo",
      sentAt: "accountantDepositEmailSentAt",
      notes: "accountantDepositEmailNotes",
    },
  },
};

export const MANUAL_EMAIL_EXTRAS_BY_STAGE: Partial<
  Record<WorkflowStage, ManualEmailStageConfig[]>
> = {
  [DEPOSIT_PAYMENT_STAGE]: [
    {
      kind: "accountant-deposit-receipt",
      workflowStage: DEPOSIT_PAYMENT_STAGE,
      collapseLabel: "Accountant deposit receipt 邮件",
      stepNumber: 8,
      templatesHint: "Accountant deposit receipt template",
      auditAction: "Accountant deposit receipt email sent via Gmail",
      recipientPrefill: "none",
      fields: {
        sentTo: "accountantDepositReceiptEmailSentTo",
        sentAt: "accountantDepositReceiptEmailSentAt",
        notes: "accountantDepositReceiptEmailNotes",
      },
    },
  ],
};

function prefillSentTo(
  listing: Listing,
  config: ManualEmailStageConfig
): string {
  const saved = String(listing[config.fields.sentTo] ?? "").trim();
  if (saved) return saved;
  if (config.recipientPrefill === "buyers") return buyerRecipients(listing);
  if (config.recipientPrefill === "vendor") return vendorRecipients(listing);
  return "";
}

export function manualEmailConfigsForStage(
  stage: WorkflowStage
): ManualEmailStageConfig[] {
  const primary = MANUAL_EMAIL_BY_STAGE[stage];
  const extras = MANUAL_EMAIL_EXTRAS_BY_STAGE[stage] ?? [];
  return [...(primary ? [primary] : []), ...extras];
}

export function manualEmailConfigForStage(
  stage: WorkflowStage
): ManualEmailStageConfig | undefined {
  return MANUAL_EMAIL_BY_STAGE[stage];
}

export { prefillSentTo };
