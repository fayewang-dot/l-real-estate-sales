"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { usePaymentSettings } from "@/lib/hooks/use-payment-settings";

export default function PaymentSettingsPage() {
  const { settings, loading, save } = usePaymentSettings();
  const [instructions, setInstructions] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) setInstructions(settings.paymentInstructions);
  }, [settings]);

  const handleSave = async () => {
    await save({
      paymentInstructions: instructions,
      updatedAt: new Date().toISOString(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <>
      <PageHeader
        title="Payment settings"
        description="Advertising fee payment instructions used in email drafts"
      />

      <div className="card max-w-2xl">
        <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
          The advertising fee email template now includes L Real Estate bank
          details directly. This page is kept for any other payment notes you
          may need later.
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : (
          <>
            <label className="label">Payment instructions</label>
            <textarea
              className="input min-h-[200px] font-mono text-sm"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Bank name, BSB, account number, reference format…"
            />
            <button
              type="button"
              className="btn-primary mt-4"
              onClick={handleSave}
            >
              {saved ? "Saved" : "Save instructions"}
            </button>
            {settings?.updatedAt && (
              <p className="mt-2 text-xs text-slate-400">
                Last updated{" "}
                {new Date(settings.updatedAt).toLocaleString("en-AU")}
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}
