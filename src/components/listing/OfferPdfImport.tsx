"use client";

import { useRef, useState } from "react";
import type { OfferExtraction } from "@/types/listing";
import {
  ausDateToIso,
  extractOfferFromPdf,
  isoToAusDisplay,
  offerExtractionToFormFields,
  type OfferFormFields,
} from "@/lib/offer-pdf-extract";

const confidenceColors = {
  high: "bg-green-100 text-green-800",
  medium: "bg-amber-100 text-amber-800",
  low: "bg-slate-100 text-slate-700",
  failed: "bg-red-100 text-red-800",
};

function buildDepositDisplay(
  total: string,
  paid: string,
  balance: string,
  due: string
): string {
  if (!total.trim()) return "";
  return `Total deposit ${total} | Paid ${paid} | Balance due ${balance} | Due ${due}`;
}

function extractionFromEdits(edits: {
  purchaserName: string;
  buyerEmail: string;
  purchasePrice: string;
  depositTotal: string;
  depositPaid: string;
  depositDueAmount: string;
  depositDueDate: string;
  settlementDateAus: string;
  loanApprovalDateIso: string;
  selectedColumn: number;
  columnCount: number;
  extractionConfidence: OfferExtraction["extractionConfidence"];
}): OfferExtraction {
  const depositAmountDisplay = buildDepositDisplay(
    edits.depositTotal,
    edits.depositPaid,
    edits.depositDueAmount,
    edits.depositDueDate
  );
  const settlementDateIso = ausDateToIso(edits.settlementDateAus);
  return {
    ...edits,
    depositAmountDisplay,
    settlementDateIso,
    rawExtractedTextPreview: "",
  };
}

export function OfferPdfImport({
  onApply,
}: {
  onApply: (fields: OfferFormFields) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [extracting, setExtracting] = useState(false);
  const [review, setReview] = useState<OfferExtraction | null>(null);
  const [edits, setEdits] = useState<{
    purchaserName: string;
    buyerEmail: string;
    purchasePrice: string;
    depositTotal: string;
    depositPaid: string;
    depositDueAmount: string;
    depositDueDate: string;
    settlementDateAus: string;
    loanApprovalDateIso: string;
  } | null>(null);

  const syncEditsFromReview = (r: OfferExtraction) => {
    setEdits({
      purchaserName: r.purchaserName,
      buyerEmail: r.buyerEmail,
      purchasePrice: r.purchasePrice,
      depositTotal: r.depositTotal,
      depositPaid: r.depositPaid || "$0",
      depositDueAmount: r.depositDueAmount,
      depositDueDate: r.depositDueDate,
      settlementDateAus:
        r.settlementDateAus ||
        (r.settlementDateIso ? isoToAusDisplay(r.settlementDateIso) : ""),
      loanApprovalDateIso: r.loanApprovalDateIso,
    });
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.type !== "application/pdf") {
      alert("Please upload a PDF file.");
      return;
    }
    setExtracting(true);
    const result = await extractOfferFromPdf(file);
    setReview(result);
    syncEditsFromReview(result);
    setExtracting(false);
  };

  const reparseColumn = async (colIndex: number) => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    setExtracting(true);
    const result = await extractOfferFromPdf(file, colIndex);
    setReview(result);
    syncEditsFromReview(result);
    setExtracting(false);
  };

  const apply = () => {
    if (!review || !edits || review.extractionConfidence === "failed") return;
    const merged = extractionFromEdits({
      ...edits,
      selectedColumn: review.selectedColumn,
      columnCount: review.columnCount,
      extractionConfidence: review.extractionConfidence,
    });
    const fields = offerExtractionToFormFields(merged);
    if (Object.keys(fields).length === 0) {
      alert("No fields to apply — check extraction or edit values above.");
      return;
    }
    onApply(fields);
  };

  const setEdit = (key: keyof NonNullable<typeof edits>, value: string) => {
    if (!edits) return;
    setEdits({ ...edits, [key]: value });
  };

  return (
    <div className="sm:col-span-2 rounded-lg border border-dashed border-brand-300 bg-brand-50/50 p-4">
      <p className="text-sm font-medium text-slate-800">
        Import signed offer PDF
      </p>
      <p className="mt-1 text-xs text-slate-600">
        Fills purchase price, deposit, settlement, purchaser name (for
        templates). Property address is not changed. Buyer email is manual
        below. Review and edit before Apply.
      </p>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary text-xs py-1.5 px-3"
          disabled={extracting}
          onClick={() => fileRef.current?.click()}
        >
          {extracting ? "Extracting…" : "Choose signed offer PDF"}
        </button>
      </div>

      {review && review.extractionConfidence !== "failed" && edits && (
        <div className="mt-4 space-y-3 border-t border-brand-200 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-600">Extraction</span>
            <span
              className={`badge text-xs ${confidenceColors[review.extractionConfidence]}`}
            >
              {review.extractionConfidence}
            </span>
            {review.columnCount > 1 && (
              <label className="flex items-center gap-2 text-xs text-slate-700">
                Offer column
                <select
                  className="input py-1 text-xs"
                  value={review.selectedColumn}
                  onChange={(e) => reparseColumn(Number(e.target.value) - 1)}
                  disabled={extracting}
                >
                  {Array.from({ length: review.columnCount }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      Column {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label">Purchaser / Buyers</label>
              <input
                className="input text-sm"
                value={edits.purchaserName}
                onChange={(e) => setEdit("purchaserName", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Buyer email</label>
              <input
                type="email"
                className="input text-sm"
                value={edits.buyerEmail}
                onChange={(e) => setEdit("buyerEmail", e.target.value)}
                placeholder="buyer@example.com"
              />
            </div>
            <div>
              <label className="label">Purchase price</label>
              <input
                className="input text-sm"
                value={edits.purchasePrice}
                onChange={(e) => setEdit("purchasePrice", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Deposit pay due date</label>
              <input
                className="input text-sm"
                placeholder="24/04/2026"
                value={edits.depositDueDate}
                onChange={(e) => setEdit("depositDueDate", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Deposit total</label>
              <input
                className="input text-sm"
                value={edits.depositTotal}
                onChange={(e) => setEdit("depositTotal", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Deposit already paid</label>
              <input
                className="input text-sm"
                value={edits.depositPaid}
                onChange={(e) => setEdit("depositPaid", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Deposit balance due</label>
              <input
                className="input text-sm"
                value={edits.depositDueAmount}
                onChange={(e) => setEdit("depositDueAmount", e.target.value)}
              />
            </div>
            <div>
              <label className="label">Settlement date</label>
              <input
                type="date"
                className="input text-sm"
                value={
                  edits.settlementDateAus
                    ? ausDateToIso(edits.settlementDateAus) ||
                      edits.settlementDateAus
                    : ""
                }
                onChange={(e) =>
                  setEdit(
                    "settlementDateAus",
                    e.target.value
                      ? isoToAusDisplay(e.target.value)
                      : ""
                  )
                }
              />
              {edits.settlementDateAus && (
                <p className="mt-0.5 text-xs text-slate-500">
                  {edits.settlementDateAus} (AU)
                </p>
              )}
            </div>
            <div>
              <label className="label">Loan approval (optional)</label>
              <input
                type="date"
                className="input text-sm"
                value={edits.loanApprovalDateIso}
                onChange={(e) => setEdit("loanApprovalDateIso", e.target.value)}
              />
            </div>
          </div>

          {buildDepositDisplay(
            edits.depositTotal,
            edits.depositPaid,
            edits.depositDueAmount,
            edits.depositDueDate
          ) && (
            <p className="text-xs text-slate-600">
              Deposit field preview:{" "}
              <span className="font-medium text-slate-800">
                {buildDepositDisplay(
                  edits.depositTotal,
                  edits.depositPaid,
                  edits.depositDueAmount,
                  edits.depositDueDate
                )}
              </span>
            </p>
          )}

          <button
            type="button"
            className="btn-primary text-xs py-1.5 px-3"
            onClick={apply}
          >
            Apply to Sale &amp; buyers fields
          </button>
        </div>
      )}

      {review?.extractionConfidence === "failed" && (
        <p className="mt-3 text-xs text-red-700">
          {review.rawExtractedTextPreview}
        </p>
      )}
    </div>
  );
}
