import { Suspense } from "react";
import { BRAND_NAME } from "@/lib/brand";
import { PortalLoginForm } from "@/components/portal/PortalLoginForm";

export const metadata = {
  title: `Agent Portal — ${BRAND_NAME}`,
};

export default function PortalLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16">
      <div className="mb-10 text-center">
        <p className="font-display text-3xl text-ink">{BRAND_NAME}</p>
        <p className="mt-2 text-sm text-ink-muted">Agent portal — view all proposals</p>
      </div>
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <PortalLoginForm />
      </Suspense>
    </main>
  );
}
