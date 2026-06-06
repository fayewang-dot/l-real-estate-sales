import type { Listing, PaymentSettings } from "@/types/listing";
import type { ListingRepository, SettingsRepository } from "./types";
import { normalizeListing } from "./normalize-listing";

const LISTINGS_KEY = "sales-os-listings";
const PAYMENT_SETTINGS_KEY = "sales-os-payment-settings";

function isBrowser(): boolean {
  return typeof window !== "undefined";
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
