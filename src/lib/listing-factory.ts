import type { AuditEntry, Listing, ListingOwner } from "@/types/listing";

export function createId(): string {
  return crypto.randomUUID();
}

export function createAuditEntry(
  action: string,
  details?: string,
  stage?: Listing["completedStages"][number]
): AuditEntry {
  return {
    id: createId(),
    timestamp: new Date().toISOString(),
    action,
    details,
    stage,
  };
}

export function createEmptyListing(partial?: Partial<Listing>): Listing {
  const now = new Date().toISOString();
  return {
    id: createId(),
    propertyAddress: "",
    apartmentNumber: "",
    vendorName: "",
    vendorEmail: "",
    vendorPhone: "",
    vendorSolicitor: "",
    buyerName: "",
    buyerEmail: "",
    purchasePrice: "",
    advertisingFee: "",
    depositAmount: "",
    settlementDate: "",
    unconditionalDate: "",
    commission: "",
    offerInstructionSentTo: "",
    offerInstructionSentAt: "",
    offerInstructionNotes: "",
    offerSignedEmailSentTo: "",
    offerSignedEmailSentAt: "",
    offerSignedEmailNotes: "",
    depositPaymentEmailSentTo: "",
    depositPaymentEmailSentAt: "",
    depositPaymentEmailNotes: "",
    soldUpdateEmailSentTo: "",
    soldUpdateEmailSentAt: "",
    soldUpdateEmailNotes: "",
    preSettlementEmailSentTo: "",
    preSettlementEmailSentAt: "",
    preSettlementEmailNotes: "",
    vendorBankEmailSentTo: "",
    vendorBankEmailSentAt: "",
    vendorBankEmailNotes: "",
    accountantDepositEmailSentTo: "",
    accountantDepositEmailSentAt: "",
    accountantDepositEmailNotes: "",
    accountantDepositReceiptEmailSentTo: "",
    accountantDepositReceiptEmailSentAt: "",
    accountantDepositReceiptEmailNotes: "",
    workflowEmailAdditionalContent: {},
    workflowEmailBodyOverrides: {},
    owner: "faye" satisfies ListingOwner,
    lifecycleStatus: "pre_market",
    lifecycleStatusManual: false,
    archivedAt: "",
    completedStages: [],
    auditTrail: [
      createAuditEntry("Listing created", "New property listing started"),
    ],
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}
