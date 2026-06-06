import type { OfferExtraction } from "@/types/listing";
import { extractTextFromPdf } from "./pdf-extract";

function normalizeWhitespace(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** DD/MM/YYYY → YYYY-MM-DD for <input type="date"> */
export function ausDateToIso(d: string): string {
  const m = d.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return "";
  const day = m[1].padStart(2, "0");
  const month = m[2].padStart(2, "0");
  return `${m[3]}-${month}-${day}`;
}

export function isoToAusDisplay(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return iso;
  return `${Number(m[3])}/${Number(m[2])}/${m[1]}`;
}

function parseMoney(s: string): number {
  return Number(s.replace(/,/g, ""));
}

function formatMoney(n: number): string {
  return `$${n.toLocaleString("en-AU")}`;
}

function extractPurchaserName(text: string): string {
  const directorFor = text.match(/as Director for\s+(.+? Pty Ltd)/i);
  if (directorFor) return normalizeWhitespace(directorFor[1]);

  const purchaserBlock = text.match(
    /Purchaser\s+([\s\S]{0,400}?)(?:Name:|Address:|Land \(general)/i
  );
  if (purchaserBlock) {
    const lines = purchaserBlock[1]
      .split("\n")
      .map((l) => normalizeWhitespace(l))
      .filter((l) => l.length > 3 && !/^\.+$/.test(l));
    const company = lines.find((l) => /Pty Ltd|Ltd|Trust/i.test(l));
    if (company) return company.replace(/as Director for\s+/i, "").trim();
  }
  return "";
}

function findPaymentSection(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n");

  const priceRow = normalized.search(
    /Price\s*[\s$]+(?:\d{1,3}(?:,\d{3})*\s*){2,}/i
  );
  if (priceRow >= 0) {
    const windowStart = Math.max(0, priceRow - 200);
    const windowEnd = Math.min(
      normalized.length,
      priceRow + 4500
    );
    return normalizeWhitespace(normalized.slice(windowStart, windowEnd));
  }

  const start = normalized.search(/\bPayment\b/i);
  if (start < 0) return "";
  const end = normalized.search(/\bSpecial Conditions\b/i);
  const slice = normalized.slice(start, end > start ? end : start + 5000);
  return normalizeWhitespace(slice);
}

export interface PaymentColumns {
  prices: number[];
  balances: number[];
  depositTotals: number[];
  depositDueDates: string[];
  depositPaid: number[];
  settlementDates: string[];
}

function parseBalances(payment: string): number[] {
  const beforePayable = payment.match(
    /Balance[\s$]*([\d,\s$]+?)\s+payable at settlement/i
  );
  if (beforePayable?.[1]) {
    const nums = beforePayable[1].match(/\d{1,3}(?:,\d{3})*/g)?.map(parseMoney);
    if (nums?.length) return nums;
  }

  const afterPayable = payment.match(
    /payable at settlement[\s$]*([\d,\s$]+?)(?=\s+Deposit bond|\s+GST|\s+Settlement)/i
  );
  if (afterPayable?.[1]) {
    const nums = afterPayable[1].match(/\d{1,3}(?:,\d{3})*/g)?.map(parseMoney);
    if (nums?.length) return nums;
  }

  return [];
}

function parseDepositTotals(payment: string): number[] {
  const fromNoLaterThan = [
    ...payment.matchAll(/([\d,]+)\s*(?:\$)?\s*no later than/gi),
  ].map((m) => parseMoney(m[1]));

  if (fromNoLaterThan.length > 0) return fromNoLaterThan;

  const depositLead = payment.match(
    /Deposit\s*[\s$]*([\d,]+)\s*(?:\$)?\s*no later than/i
  );
  if (depositLead) return [parseMoney(depositLead[1])];

  return [];
}

function parseSettlementDates(payment: string): string[] {
  const header = payment.match(
    /Settlement\s*\(general conditions[^)]*\)/i
  );
  if (!header || header.index === undefined) return [];

  const section = payment.slice(header.index, header.index + 240);

  const afterDueOn = section.match(
    /is due on\s+((?:\d{1,2}\/\d{1,2}\/\d{4}\s*)+)/i
  );
  if (afterDueOn?.[1]) {
    return [...afterDueOn[1].matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map(
      (x) => x[1]
    );
  }

  const beforeDueOn = section.match(
    /(\d{1,2}\/\d{1,2}\/\d{4}(?:\s+\d{1,2}\/\d{1,2}\/\d{4})*)\s+is due on/i
  );
  if (beforeDueOn?.[1]) {
    return [...beforeDueOn[1].matchAll(/(\d{1,2}\/\d{1,2}\/\d{4})/g)].map(
      (x) => x[1]
    );
  }

  return [];
}

/** Parse multi-column Victorian contract of sale payment particulars */
export function parsePaymentColumns(payment: string): PaymentColumns {
  const prices =
    payment.match(/Price[\s$]*([\d,\s$]+?)(?=Deposit)/i)?.[1]?.match(/\d{1,3}(?:,\d{3})*/g)?.map(parseMoney) ?? [];

  const balances = parseBalances(payment);
  const depositDueDates = [
    ...payment.matchAll(/no later than\s+(\d{1,2}\/\d{1,2}\/\d{4})/gi),
  ].map((m) => m[1]);

  let depositTotals = parseDepositTotals(payment);
  if (depositTotals.length === 1 && prices.length > 1) {
    depositTotals = Array(prices.length).fill(depositTotals[0]);
  }

  const depositPaid: number[] = [];
  const paidRe =
    /([\d,]+)\s+has been paid|(?:^|\s)0\s+has been paid/gi;
  let m: RegExpExecArray | null;
  while ((m = paidRe.exec(payment)) !== null) {
    if (m[0].toLowerCase().includes("0 has been paid")) {
      depositPaid.push(0);
    } else if (m[1]) {
      depositPaid.push(parseMoney(m[1]));
    }
  }

  const settlementDates = parseSettlementDates(payment);

  return {
    prices,
    balances,
    depositTotals,
    depositDueDates,
    depositPaid,
    settlementDates,
  };
}

function valueAtColumn<T>(arr: T[], col: number, fallback: T): T {
  if (arr.length === 0) return fallback;
  if (col < arr.length) return arr[col];
  return arr[arr.length - 1];
}

function settlementForColumn(dates: string[], col: number): string {
  if (dates.length === 0) return "";
  if (col < dates.length) return dates[col];
  return dates[dates.length - 1];
}

function resolveColumnIndex(
  columns: PaymentColumns,
  preferredColumnIndex?: number
): number {
  const n = columns.prices.length;
  if (n === 0) return 0;

  if (preferredColumnIndex !== undefined) {
    return Math.min(Math.max(0, preferredColumnIndex), n - 1);
  }

  /** Default to last offer column (e.g. Column 4 of 4) — accepted sale price */
  return n - 1;
}

export function parseOfferText(
  rawText: string,
  preferredColumnIndex?: number
): OfferExtraction {
  const text = rawText.replace(/\r\n/g, "\n");
  const payment = findPaymentSection(text);
  const columns = parsePaymentColumns(payment);
  const col = resolveColumnIndex(columns, preferredColumnIndex);

  const priceNum = valueAtColumn(columns.prices, col, 0);
  const balanceNum = valueAtColumn(columns.balances, col, 0);
  let depositTotal = valueAtColumn(columns.depositTotals, col, 0);
  if (!depositTotal && priceNum > 0 && balanceNum > 0 && priceNum > balanceNum) {
    depositTotal = priceNum - balanceNum;
  }
  const depositPaid = valueAtColumn(columns.depositPaid, col, 0);
  const depositDue = Math.max(0, depositTotal - depositPaid);
  const dueDate = valueAtColumn(columns.depositDueDates, col, "");
  const settlementAus = settlementForColumn(columns.settlementDates, col);

  const loanBlock = payment.match(
    /Loan \(general condition 20\)[\s\S]{0,400}/i
  )?.[0];
  let loanApprovalIso = "";
  if (loanBlock) {
    const afterApproval = loanBlock.split(/Approval date:/i)[1] ?? "";
    const dateM = afterApproval.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (dateM) loanApprovalIso = ausDateToIso(dateM[1]);
  }

  const purchaserName = extractPurchaserName(text);
  const purchasePrice = priceNum ? formatMoney(priceNum) : "";
  const depositAmountDisplay =
    depositTotal > 0
      ? `Total deposit ${formatMoney(depositTotal)} | Paid ${formatMoney(depositPaid)} | Balance due ${formatMoney(depositDue)} | Due ${dueDate}`
      : "";

  const settlementDateIso = ausDateToIso(settlementAus);

  const coreOk =
    Boolean(purchaserName) &&
    priceNum > 0 &&
    depositTotal > 0 &&
    Boolean(dueDate) &&
    Boolean(settlementDateIso);

  let extractionConfidence: OfferExtraction["extractionConfidence"] = "low";
  if (coreOk) extractionConfidence = "high";
  else if (priceNum > 0 && purchaserName) extractionConfidence = "medium";
  if (!priceNum && !purchaserName) extractionConfidence = "failed";

  return {
    purchaserName,
    purchasePrice,
    depositTotal: depositTotal ? formatMoney(depositTotal) : "",
    depositPaid: formatMoney(depositPaid),
    depositDueAmount: depositDue ? formatMoney(depositDue) : "",
    depositDueDate: dueDate,
    settlementDateIso,
    settlementDateAus: settlementAus,
    loanApprovalDateIso: loanApprovalIso,
    depositAmountDisplay,
    selectedColumn: col + 1,
    columnCount: columns.prices.length,
    extractionConfidence,
    rawExtractedTextPreview: payment.slice(0, 6000),
  };
}

export async function extractOfferFromPdf(
  file: File,
  preferredColumnIndex?: number
): Promise<OfferExtraction> {
  try {
    const rawText = await extractTextFromPdf(file);
    if (!rawText.trim()) {
      return emptyOfferExtraction(
        "failed",
        "No text could be extracted. The PDF may be scanned — enter details manually."
      );
    }
    return parseOfferText(rawText, preferredColumnIndex);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown PDF extraction error";
    return emptyOfferExtraction(
      "failed",
      `PDF extraction failed: ${message}`
    );
  }
}

function emptyOfferExtraction(
  confidence: OfferExtraction["extractionConfidence"],
  preview: string
): OfferExtraction {
  return {
    purchaserName: "",
    purchasePrice: "",
    depositTotal: "",
    depositPaid: "",
    depositDueAmount: "",
    depositDueDate: "",
    settlementDateIso: "",
    settlementDateAus: "",
    loanApprovalDateIso: "",
    depositAmountDisplay: "",
    selectedColumn: 1,
    columnCount: 0,
    extractionConfidence: confidence,
    rawExtractedTextPreview: preview,
  };
}

export type OfferFormFields = {
  purchasePrice?: string;
  depositAmount?: string;
  settlementDate?: string;
  unconditionalDate?: string;
  buyerName?: string;
};

/** Only returns fields with values — avoids wiping the form on partial parse */
function buildDepositAmountField(offer: OfferExtraction): string {
  if (offer.depositAmountDisplay.trim()) return offer.depositAmountDisplay;
  if (!offer.depositTotal.trim()) return "";
  const paid = offer.depositPaid.trim() || "$0";
  const balance = offer.depositDueAmount.trim() || offer.depositTotal;
  const due = offer.depositDueDate.trim();
  return `Total deposit ${offer.depositTotal} | Paid ${paid} | Balance due ${balance}${due ? ` | Due ${due}` : ""}`;
}

export function offerExtractionToFormFields(
  offer: OfferExtraction
): OfferFormFields {
  const fields: OfferFormFields = {};
  if (offer.purchasePrice.trim()) fields.purchasePrice = offer.purchasePrice;
  const depositField = buildDepositAmountField(offer);
  if (depositField.trim()) fields.depositAmount = depositField;
  if (offer.settlementDateIso.trim())
    fields.settlementDate = offer.settlementDateIso;
  if (offer.loanApprovalDateIso.trim())
    fields.unconditionalDate = offer.loanApprovalDateIso;
  if (offer.purchaserName.trim()) fields.buyerName = offer.purchaserName;
  return fields;
}
