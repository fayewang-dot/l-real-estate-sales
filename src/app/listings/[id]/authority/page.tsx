"use client";

import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import type { AuthorityExtraction } from "@/types/listing";
import { extractAuthorityFromPdf } from "@/lib/pdf-extract";
import { useListing } from "@/lib/hooks/use-listings";
import { confirmStage } from "@/lib/workflow";
import { createAuditEntry } from "@/lib/listing-factory";

const emptyReview = (): AuthorityExtraction => ({
  propertyAddress: "",
  vendorName: "",
  vendorEmail: "",
  vendorPhone: "",
  advertisingFee: "",
  commission: "",
  extractionConfidence: "low",
  rawExtractedTextPreview: "",
});

const confidenceColors = {
  high: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  low: "bg-slate-100 text-slate-700",
  failed: "bg-red-100 text-red-800",
};

export default function AuthorityImportPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : undefined;
  const { listing, loading, save } = useListing(id);
  const fileRef = useRef<HTMLInputElement>(null);

  const [extracting, setExtracting] = useState(false);
  const [review, setReview] = useState<AuthorityExtraction | null>(null);
  const [applied, setApplied] = useState(false);

  if (loading || !listing) {
    return (
      <p className="text-sm text-slate-500">
        {loading ? "Loading…" : "Listing not found."}
      </p>
    );
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Please upload a PDF file.");
      return;
    }
    setExtracting(true);
    const result = await extractAuthorityFromPdf(file);
    setReview(result);
    setExtracting(false);
  };

  const updateReview = (key: keyof AuthorityExtraction, value: string) => {
    if (!review) return;
    setReview({ ...review, [key]: value });
  };

  const applyToListing = async () => {
    if (!review) return;

    let updated = {
      ...listing,
      propertyAddress: review.propertyAddress || listing.propertyAddress,
      vendorName: review.vendorName || listing.vendorName,
      vendorEmail: review.vendorEmail || listing.vendorEmail,
      vendorPhone: review.vendorPhone || listing.vendorPhone,
      advertisingFee: review.advertisingFee || listing.advertisingFee,
      commission: review.commission || listing.commission,
      updatedAt: new Date().toISOString(),
      auditTrail: [
        ...listing.auditTrail,
        createAuditEntry(
          "Authority data applied",
          `Imported from Sales Authority PDF. Confidence: ${review.extractionConfidence}`
        ),
      ],
    };

    const { listing: withStage } = confirmStage(updated, "Authority signed");
    updated = withStage;

    await save(updated);
    setApplied(true);
    setTimeout(() => router.push(`/listings/${listing.id}`), 800);
  };

  const startManual = () => {
    setReview(emptyReview());
  };

  return (
    <>
      <PageHeader
        title="Authority import"
        description="Upload Sales Authority PDF from Real Time Agent — review before applying"
        backHref={`/listings/${listing.id}`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="card">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Upload PDF
            </h2>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            <button
              type="button"
              className="btn-primary w-full"
              disabled={extracting}
              onClick={() => fileRef.current?.click()}
            >
              {extracting ? "Extracting text…" : "Choose Sales Authority PDF"}
            </button>
            <button
              type="button"
              className="btn-ghost mt-2 w-full text-sm"
              onClick={startManual}
            >
              Skip extraction — enter manually
            </button>
            <p className="mt-3 text-xs text-slate-500">
              Uses layout-aware PDF reading (label/value on separate lines).
              Always review fields before applying. If values look wrong, check
              the raw text preview below or enter manually.
            </p>
          </div>

          {review?.extractionConfidence === "failed" && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {review.rawExtractedTextPreview}
            </div>
          )}
        </div>

        {review && (
          <div className="space-y-4">
            <div className="card">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900">
                  Review extracted data
                </h2>
                <span
                  className={`badge ${confidenceColors[review.extractionConfidence]}`}
                >
                  {review.extractionConfidence} confidence
                </span>
              </div>

              <div className="mb-4">
                <label className="label">Extraction confidence</label>
                <p className="text-sm text-slate-700 capitalize">
                  {review.extractionConfidence}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["propertyAddress", "Property address"],
                    ["vendorName", "Vendor name"],
                    ["vendorEmail", "Vendor email"],
                    ["vendorPhone", "Vendor phone"],
                    ["advertisingFee", "Advertising fee"],
                    ["commission", "Commission"],
                  ] as const
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className={key === "propertyAddress" ? "sm:col-span-2" : ""}
                  >
                    <label className="label">{label}</label>
                    <input
                      className="input"
                      value={review[key]}
                      onChange={(e) => updateReview(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-primary mt-6 w-full"
                onClick={applyToListing}
                disabled={applied}
              >
                {applied
                  ? "Applied — redirecting…"
                  : "Use authority data in listing"}
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                Overwrites matching fields · Marks &quot;Authority signed&quot;
                complete · Adds audit record
              </p>
            </div>

            <div className="card">
              <h2 className="mb-2 text-sm font-semibold text-slate-900">
                Raw extracted text (debug)
              </h2>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                {review.rawExtractedTextPreview || "(empty)"}
              </pre>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
