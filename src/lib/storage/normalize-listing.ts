import type { Listing } from "@/types/listing";
import { deriveLifecycleStatus, syncListingLifecycle } from "@/lib/lifecycle";

type LegacyListingFields = {
  buyers?: string[];
  buyerEmails?: string[];
  owner?: string;
};

export function normalizeListing(listing: Listing): Listing {
  const legacy = listing as Listing & LegacyListingFields;
  const owner =
    listing.owner === "sales" || listing.owner === "faye"
      ? listing.owner
      : "faye";

  const base: Listing = {
    ...listing,
    owner,
    apartmentNumber: listing.apartmentNumber ?? "",
    purchasePrice: listing.purchasePrice ?? "",
    buyerName:
      listing.buyerName ??
      (Array.isArray(legacy.buyers) ? legacy.buyers.join(" & ") : ""),
    buyerEmail:
      listing.buyerEmail ??
      (Array.isArray(legacy.buyerEmails) ? legacy.buyerEmails[0] ?? "" : ""),
    offerInstructionSentTo: listing.offerInstructionSentTo ?? "",
    offerInstructionSentAt: listing.offerInstructionSentAt ?? "",
    offerInstructionNotes: listing.offerInstructionNotes ?? "",
    offerSignedEmailSentTo: listing.offerSignedEmailSentTo ?? "",
    offerSignedEmailSentAt: listing.offerSignedEmailSentAt ?? "",
    offerSignedEmailNotes: listing.offerSignedEmailNotes ?? "",
    depositPaymentEmailSentTo: listing.depositPaymentEmailSentTo ?? "",
    depositPaymentEmailSentAt: listing.depositPaymentEmailSentAt ?? "",
    depositPaymentEmailNotes: listing.depositPaymentEmailNotes ?? "",
    soldUpdateEmailSentTo: listing.soldUpdateEmailSentTo ?? "",
    soldUpdateEmailSentAt: listing.soldUpdateEmailSentAt ?? "",
    soldUpdateEmailNotes: listing.soldUpdateEmailNotes ?? "",
    preSettlementEmailSentTo: listing.preSettlementEmailSentTo ?? "",
    preSettlementEmailSentAt: listing.preSettlementEmailSentAt ?? "",
    preSettlementEmailNotes: listing.preSettlementEmailNotes ?? "",
    vendorBankEmailSentTo: listing.vendorBankEmailSentTo ?? "",
    vendorBankEmailSentAt: listing.vendorBankEmailSentAt ?? "",
    vendorBankEmailNotes: listing.vendorBankEmailNotes ?? "",
    accountantDepositEmailSentTo: listing.accountantDepositEmailSentTo ?? "",
    accountantDepositEmailSentAt: listing.accountantDepositEmailSentAt ?? "",
    accountantDepositEmailNotes: listing.accountantDepositEmailNotes ?? "",
    accountantDepositReceiptEmailSentTo:
      listing.accountantDepositReceiptEmailSentTo ?? "",
    accountantDepositReceiptEmailSentAt:
      listing.accountantDepositReceiptEmailSentAt ?? "",
    accountantDepositReceiptEmailNotes:
      listing.accountantDepositReceiptEmailNotes ?? "",
    workflowEmailAdditionalContent: listing.workflowEmailAdditionalContent ?? {},
    workflowEmailBodyOverrides: listing.workflowEmailBodyOverrides ?? {},
    lifecycleStatus: listing.lifecycleStatus ?? deriveLifecycleStatus(listing),
    lifecycleStatusManual: listing.lifecycleStatusManual ?? false,
    archivedAt: listing.archivedAt ?? "",
  };
  return syncListingLifecycle(base);
}
