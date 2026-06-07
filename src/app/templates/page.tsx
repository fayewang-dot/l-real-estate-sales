"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { CustomTemplatesSection } from "@/components/templates/CustomTemplatesSection";
import { buildEmailDraft, placeholdersFromListing } from "@/lib/email-template";
import {
  BILINGUAL_EMAIL_KINDS,
  type WorkflowEmailKind,
  getDefaultEmailTemplate,
  loadEmailTemplate,
  resetEmailTemplate,
  saveEmailTemplate,
} from "@/lib/storage/email-template-storage";
import type { EmailTemplate, Listing } from "@/types/listing";

const SAMPLE_LISTING: Listing = {
  id: "sample",
  owner: "faye",
  propertyAddress: "2709/288 Spencer Street, Melbourne VIC 3000",
  apartmentNumber: "2709",
  vendorName: "Jane Smith",
  vendorEmail: "vendor@example.com",
  vendorPhone: "",
  vendorSolicitor: "",
  buyerName: "Treasure Property Investments Pty Ltd",
  buyerEmail: "buyer@example.com",
  purchasePrice: "$320,000",
  advertisingFee: "$2,500.00 including GST",
  depositAmount:
    "Total deposit $10,000 | Paid $0 | Balance due $10,000 | Due 24/04/2026",
  settlementDate: "2026-06-03",
  unconditionalDate: "",
  commission: "2.20% including GST",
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
  lifecycleStatus: "conditional_sold",
  lifecycleStatusManual: false,
  archivedAt: "",
  completedStages: [],
  auditTrail: [],
  createdAt: "",
  updatedAt: "",
};

const TABS: { id: WorkflowEmailKind; label: string }[] = [
  { id: "ad-fee", label: "Advertising fee (Step 3)" },
  { id: "offer-instruction", label: "Offer instruction (Step 6)" },
  { id: "offer-signed-deposit", label: "Offer signed — $2k (Step 7)" },
  { id: "deposit-payment", label: "Deposit payment (Step 8)" },
  {
    id: "accountant-deposit-receipt",
    label: "Accountant deposit receipt (Step 8)",
  },
  { id: "sold-update", label: "Sold update / Welcome Pack (Step 10)" },
  { id: "pre-settlement", label: "Pre-settlement inspection (Step 11)" },
  { id: "vendor-bank", label: "Vendor bank details (Step 12)" },
  { id: "accountant-deposit", label: "Accountant deposit release (Step 14)" },
];

const PLACEHOLDER_HINT: Record<WorkflowEmailKind, React.ReactNode> = {
  "ad-fee": (
    <>
      <code className="text-xs">{"{{vendor name}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{amount}}"}</code>
    </>
  ),
  "offer-instruction": (
    <>
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>
    </>
  ),
  "offer-signed-deposit": (
    <>
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{apartmentNumber}}"}</code>
    </>
  ),
  "deposit-payment": (
    <>
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{apartmentNumber}}"}</code>,{" "}
      <code className="text-xs">{"{{depositAmount}}"}</code>
    </>
  ),
  "accountant-deposit-receipt": (
    <>
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{depositTotal}}"}</code>
    </>
  ),
  "sold-update": (
    <>
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>
    </>
  ),
  "pre-settlement": (
    <>
      <code className="text-xs">{"{{buyerName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{inspectionOption1}}"}</code>,{" "}
      <code className="text-xs">{"{{inspectionOption2}}"}</code>
    </>
  ),
  "vendor-bank": (
    <>
      <code className="text-xs">{"{{vendorName}}"}</code>,{" "}
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{depositTotal}}"}</code>,{" "}
      <code className="text-xs">{"{{commission}}"}</code>,{" "}
      <code className="text-xs">{"{{purchasePrice}}"}</code>,{" "}
      <code className="text-xs">{"{{commissionAmount}}"}</code>,{" "}
      <code className="text-xs">{"{{netTransferToVendor}}"}</code>
    </>
  ),
  "accountant-deposit": (
    <>
      <code className="text-xs">{"{{propertyAddress}}"}</code>,{" "}
      <code className="text-xs">{"{{depositTotal}}"}</code>,{" "}
      <code className="text-xs">{"{{commission}}"}</code>,{" "}
      <code className="text-xs">{"{{commissionAmount}}"}</code>,{" "}
      <code className="text-xs">{"{{netTransferToVendor}}"}</code>
    </>
  ),
};

const VALID_TABS = new Set<WorkflowEmailKind>(TABS.map((t) => t.id));

function parseTab(param: string | null): WorkflowEmailKind {
  if (param && VALID_TABS.has(param as WorkflowEmailKind)) {
    return param as WorkflowEmailKind;
  }
  return "ad-fee";
}

function TemplateEditor({ kind }: { kind: WorkflowEmailKind }) {
  const [template, setTemplate] = useState(() => getDefaultEmailTemplate(kind));
  const [saved, setSaved] = useState(false);
  const bilingual = BILINGUAL_EMAIL_KINDS.has(kind);

  useEffect(() => {
    setTemplate(loadEmailTemplate(kind));
  }, [kind]);

  const draft = useMemo(() => {
    const placeholders = placeholdersFromListing(SAMPLE_LISTING);
    return buildEmailDraft(template, placeholders);
  }, [template]);

  const save = () => {
    saveEmailTemplate(template, kind);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const reset = () => {
    if (!confirm("Reset to default template?")) return;
    setTemplate(resetEmailTemplate(kind));
  };

  const set = (key: keyof EmailTemplate, value: string) => {
    setTemplate((t) => ({ ...t, [key]: value }));
  };

  return (
    <div className="card max-w-3xl space-y-4">
      <p className="text-sm text-slate-600">
        Placeholders: {PLACEHOLDER_HINT[kind]}
      </p>

      <div>
        <label className="label">Template name</label>
        <input
          className="input"
          value={template.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </div>
      <div>
        <label className="label">Subject (English)</label>
        <input
          className="input"
          value={template.subjectEn}
          onChange={(e) => set("subjectEn", e.target.value)}
        />
      </div>
      <div>
        <label className="label">Email body (English)</label>
        <textarea
          className="input min-h-[280px] font-mono text-xs"
          value={template.bodyEn}
          onChange={(e) => set("bodyEn", e.target.value)}
        />
      </div>

      {bilingual && (
        <>
          <div>
            <label className="label">Chinese subject</label>
            <input
              className="input"
              value={template.subjectZh}
              onChange={(e) => set("subjectZh", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Chinese body</label>
            <textarea
              className="input min-h-[200px] font-mono text-xs"
              value={template.bodyZh}
              onChange={(e) => set("bodyZh", e.target.value)}
            />
          </div>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={save}>
          {saved ? "Saved!" : "Save template"}
        </button>
        <button type="button" className="btn-secondary" onClick={reset}>
          Reset to default
        </button>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-medium uppercase text-slate-500">
          Sample preview
        </h3>
        <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-surface-border bg-slate-50 p-4 text-xs text-slate-800">
          {draft.preview}
        </pre>
      </div>
    </div>
  );
}

function TemplatesContent() {
  const searchParams = useSearchParams();
  const activeTab = parseTab(searchParams.get("tab"));

  return (
    <>
      <PageHeader
        title="Template library"
        description="Edit workflow email templates — saved in your browser"
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <a
            key={tab.id}
            href={`/templates?tab=${tab.id}`}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              activeTab === tab.id
                ? "bg-brand-600 text-white"
                : "bg-white text-slate-600 border border-surface-border hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </a>
        ))}
      </div>

      <TemplateEditor kind={activeTab} />

      <CustomTemplatesSection />
    </>
  );
}

export default function TemplateLibraryPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <TemplatesContent />
    </Suspense>
  );
}
