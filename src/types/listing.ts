export const WORKFLOW_STAGES = [
  "Appraisal / proposal",
  "Authority signed",
  "Advertising fee requested",
  "Advertising fee paid",
  "Campaign live",
  "Offer instruction sent",
  "Offer signed",
  "Deposit payment requested",
  "Unconditional checked",
  "Sold update",
  "Pre-settlement inspection",
  "Vendor bank details",
  "Settlement complete",
  "Accountant deposit release",
  "Keys and gift pack",
  "Commission reconciled",
  "Closed",
] as const;

export type WorkflowStage = (typeof WORKFLOW_STAGES)[number];

export type ListingLifecycleStatus =
  | "pre_market"
  | "on_market"
  | "conditional_sold"
  | "unconditional_sold"
  | "settled"
  | "archived";

// Keep the known workspaces strongly named while allowing Portal-created workspaces.
export type ListingOwner = "faye" | "june" | "justin" | "sales" | (string & {});

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  details?: string;
  stage?: WorkflowStage;
}

export interface Listing {
  id: string;
  /** Workspace owner — Faye or Sales portal */
  owner: ListingOwner;
  propertyAddress: string;
  /** Unit / lot number for bank reference lines in buyer emails */
  apartmentNumber: string;
  vendorName: string;
  vendorEmail: string;
  vendorPhone: string;
  vendorSolicitor: string;
  /** Purchaser / company from signed offer (for email templates) */
  buyerName: string;
  /** Buyer email — manual entry for workflow emails */
  buyerEmail: string;
  /** Purchase price from signed offer / contract */
  purchasePrice: string;
  advertisingFee: string;
  depositAmount: string;
  settlementDate: string;
  unconditionalDate: string;
  commission: string;
  /** Step 6 — manual record when offer instruction was sent outside in-app email */
  offerInstructionSentTo: string;
  offerInstructionSentAt: string;
  offerInstructionNotes: string;
  offerSignedEmailSentTo: string;
  offerSignedEmailSentAt: string;
  offerSignedEmailNotes: string;
  depositPaymentEmailSentTo: string;
  depositPaymentEmailSentAt: string;
  depositPaymentEmailNotes: string;
  soldUpdateEmailSentTo: string;
  soldUpdateEmailSentAt: string;
  soldUpdateEmailNotes: string;
  preSettlementEmailSentTo: string;
  preSettlementEmailSentAt: string;
  preSettlementEmailNotes: string;
  vendorBankEmailSentTo: string;
  vendorBankEmailSentAt: string;
  vendorBankEmailNotes: string;
  accountantDepositEmailSentTo: string;
  accountantDepositEmailSentAt: string;
  accountantDepositEmailNotes: string;
  /** Step 8 — email to accountant requesting deposit receipt */
  accountantDepositReceiptEmailSentTo: string;
  accountantDepositReceiptEmailSentAt: string;
  accountantDepositReceiptEmailNotes: string;
  /** Per-listing extra text that can be appended to any workflow email. */
  workflowEmailAdditionalContent?: Record<string, string>;
  /** Rendered body customized for this listing and individual workflow email. */
  workflowEmailBodyOverrides?: Record<string, string>;
  /** High-level sale lifecycle for dashboard filtering */
  lifecycleStatus: ListingLifecycleStatus;
  /** When true, lifecycleStatus is not auto-updated from workflow */
  lifecycleStatusManual: boolean;
  /** ISO timestamp when archived; empty if active */
  archivedAt: string;
  completedStages: WorkflowStage[];
  auditTrail: AuditEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSettings {
  paymentInstructions: string;
  updatedAt: string;
}

export interface OfferExtraction {
  purchaserName: string;
  buyerEmail: string;
  purchasePrice: string;
  depositTotal: string;
  depositPaid: string;
  depositDueAmount: string;
  depositDueDate: string;
  settlementDateIso: string;
  settlementDateAus: string;
  loanApprovalDateIso: string;
  depositAmountDisplay: string;
  selectedColumn: number;
  columnCount: number;
  extractionConfidence: "high" | "medium" | "low" | "failed";
  rawExtractedTextPreview: string;
}

export interface AuthorityExtraction {
  propertyAddress: string;
  vendorName: string;
  vendorEmail: string;
  vendorPhone: string;
  advertisingFee: string;
  commission: string;
  extractionConfidence: "high" | "medium" | "low" | "failed";
  rawExtractedTextPreview: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subjectEn: string;
  bodyEn: string;
  subjectZh: string;
  bodyZh: string;
}
