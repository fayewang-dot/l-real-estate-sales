import type { Listing, PaymentSettings } from "@/types/listing";
import type { ListingRepository, SettingsRepository } from "./types";
import { deriveLifecycleStatus, syncListingLifecycle } from "@/lib/lifecycle";

const LISTINGS_KEY = "sales-os-listings";
const PAYMENT_SETTINGS_KEY = "sales-os-payment-settings";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

type LegacyListingFields = {
  buyers?: string[];
  buyerEmails?: string[];
};

function normalizeListing(listing: Listing): Listing {
  const legacy = listing as Listing & LegacyListingFields;
  const base: Listing = {
    ...listing,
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
    lifecycleStatus: listing.lifecycleStatus ?? deriveLifecycleStatus(listing),
    lifecycleStatusManual: listing.lifecycleStatusManual ?? false,
    archivedAt: listing.archivedAt ?? "",
  };
  return syncListingLifecycle(base);
}

function readListings(): Listing[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(LISTINGS_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as Listing[]).map(normalizeListing);
  } catch {
    return [];
  }
}

function writeListings(listings: Listing[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

const defaultPaymentSettings: PaymentSettings = {
  paymentInstructions:
    "Bank: [Your bank name]\nAccount name: [Account name]\nBSB: [BSB]\nAccount number: [Account number]\nReference: [Property address]",
  updatedAt: new Date().toISOString(),
};

export const localListingRepository: ListingRepository = {
  async getAll() {
    return readListings().sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  },

  async getById(id: string) {
    return readListings().find((l) => l.id === id) ?? null;
  },

  async save(listing: Listing) {
    const listings = readListings();
    const idx = listings.findIndex((l) => l.id === listing.id);
    if (idx >= 0) listings[idx] = listing;
    else listings.push(listing);
    writeListings(listings);
  },

  async delete(id: string) {
    writeListings(readListings().filter((l) => l.id !== id));
  },
};

export const localSettingsRepository: SettingsRepository = {
  async getPaymentSettings() {
    if (!isBrowser()) return defaultPaymentSettings;
    try {
      const raw = localStorage.getItem(PAYMENT_SETTINGS_KEY);
      if (!raw) return defaultPaymentSettings;
      return JSON.parse(raw) as PaymentSettings;
    } catch {
      return defaultPaymentSettings;
    }
  },

  async savePaymentSettings(settings: PaymentSettings) {
    if (!isBrowser()) return;
    localStorage.setItem(PAYMENT_SETTINGS_KEY, JSON.stringify(settings));
  },
};
