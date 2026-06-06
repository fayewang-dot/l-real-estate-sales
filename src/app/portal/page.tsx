"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { WORKSPACE_LABELS } from "@/lib/workspace";

export default function PortalPage() {
  return (
    <>
      <PageHeader
        title="Portal"
        description="Choose a workspace — shared login, separate listing lists"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/faye"
          className="card flex min-h-[140px] flex-col justify-center transition-shadow hover:shadow-md"
        >
          <p className="text-lg font-semibold text-slate-900">
            {WORKSPACE_LABELS.faye}
          </p>
          <p className="mt-1 text-sm text-slate-500">Faye&apos;s listings</p>
        </Link>

        <Link
          href="/sales"
          className="card flex min-h-[140px] flex-col justify-center transition-shadow hover:shadow-md"
        >
          <p className="text-lg font-semibold text-slate-900">
            {WORKSPACE_LABELS.sales}
          </p>
          <p className="mt-1 text-sm text-slate-500">Sales team listings</p>
        </Link>
      </div>
    </>
  );
}
