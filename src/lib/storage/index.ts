import { localSettingsRepository } from "./local";
import { apiListingRepository } from "./api-listings";

export const listingRepo = apiListingRepository;
export const settingsRepo = localSettingsRepository;
