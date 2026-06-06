import type { Listing, PaymentSettings } from "@/types/listing";

/** Repository interface — swap LocalStorageRepository for Supabase later */
export interface ListingRepository {
  getAll(): Promise<Listing[]>;
  getById(id: string): Promise<Listing | null>;
  save(listing: Listing): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface SettingsRepository {
  getPaymentSettings(): Promise<PaymentSettings>;
  savePaymentSettings(settings: PaymentSettings): Promise<void>;
}
