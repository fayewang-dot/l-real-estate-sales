/**
 * Debug offer extraction from a signed offer PDF (same layout path as the app).
 * Usage: npx tsx scripts/debug-offer-pdf.mjs [path-to.pdf]
 */
import fs from "fs";
import { itemsToPositioned, linesToText, positionedItemsToLines } from "../src/lib/pdf-text-layout.ts";
import { parseOfferText, parsePaymentColumns } from "../src/lib/offer-pdf-extract.ts";

const defaultPath =
  "c:/Users/faye5/L Real Estate Dropbox/Wang Faye/Spencer店精英房源/1. 二手房/1. For Sale/Marvin/2709_288 Spencer Street/offers/2709288-spencer-street-melbourne-3000-final signed.pdf";

const pdfPath = process.argv[2] || defaultPath;
if (!fs.existsSync(pdfPath)) {
  console.error("FILE_NOT_FOUND:", pdfPath);
  process.exit(1);
}

const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const buf = fs.readFileSync(pdfPath);
const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: true }).promise;

let full = "";
for (let i = 1; i <= doc.numPages; i++) {
  const page = await doc.getPage(i);
  const tc = await page.getTextContent();
  const positioned = itemsToPositioned(
    tc.items.filter((it) => "str" in it && it.str?.trim())
  );
  const lines = positionedItemsToLines(positioned);
  const pageText = linesToText(lines);
  if (/Price\s*\$|Payment/i.test(pageText) && /\bDeposit\b/i.test(pageText)) {
    console.log(`--- page ${i} (payment-like) ---`);
    console.log(pageText.slice(0, 3500));
    console.log("--- end page ---\n");
  }
  full += pageText + "\n";
}

const r = parseOfferText(full, 3);
console.log("PARSE col4:", JSON.stringify(r, null, 2));

const paymentStart = full.search(/Price\s*[\s$]+(?:\d|$)/i);
const paymentSlice = full.slice(Math.max(0, paymentStart - 100), paymentStart + 2800);
const cols = parsePaymentColumns(paymentSlice.replace(/\r\n/g, "\n").replace(/\s+/g, " "));
console.log("COLUMNS from slice:", JSON.stringify(cols, null, 2));
