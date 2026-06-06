"use client";

import { useCallback, useEffect, useState } from "react";
import type { PaymentSettings } from "@/types/listing";
import { settingsRepo } from "@/lib/storage";

export function usePaymentSettings() {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await settingsRepo.getPaymentSettings();
    setSettings(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = useCallback(async (next: PaymentSettings) => {
    await settingsRepo.savePaymentSettings(next);
    setSettings(next);
  }, []);

  return { settings, loading, refresh, save };
}
