import type { AuthorityExtraction } from "@/types/listing";
import {
  itemsToPositioned,
  linesToText,
  positionedItemsToLines,
} from "./pdf-text-layout";

export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

  const buffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  const allLines: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const positioned = itemsToPositioned(
      content.items as Array<{ str: string; transform: number[] }>
    );
    allLines.push(...positionedItemsToLines(positioned));
  }

  return linesToText(allLines);
}

function normalizeWhitespace(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

const SECTION_HEADERS =
  /^(vendor details|property details|marketing expenses|commission|estimated selling|authority period|rebate|complaints|signature|agent details|office details|sale method|listing)/i;

function isSectionHeader(line: string): boolean {
  return SECTION_HEADERS.test(line.trim());
}

function isProbablyLabel(line: string): boolean {
  const t = line.trim().toLowerCase().replace(/:$/, "");
  const labels = [
    "full name",
    "email",
    "mobile",
    "phone",
    "home phone",
    "work phone",
    "address",
    "property address",
    "advertising",
    "commission",
    "suburb",
    "postcode",
    "state",
  ];
  if (labels.includes(t)) return true;
  if (t.length < 40 && /^(full name|email|mobile|phone|address)\b/i.test(line)) {
    return /^[A-Za-z\s\/]+$/.test(line.replace(/:/g, "").trim());
  }
  return false;
}

function findLineIndex(
  lines: string[],
  pattern: RegExp,
  from = 0
): number {
  for (let i = from; i < lines.length; i++) {
    if (pattern.test(lines[i])) return i;
  }
  return -1;
}

function sectionSlice(
  lines: string[],
  startPattern: RegExp,
  endPatterns: RegExp[]
): string[] {
  const start = findLineIndex(lines, startPattern);
  if (start < 0) return [];

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (endPatterns.some((p) => p.test(lines[i]))) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end);
}

function valueFromSection(
  section: string[],
  labelVariants: string[]
): string {
  for (let i = 0; i < section.length; i++) {
    const line = section[i];
    for (const label of labelVariants) {
      const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const inline = line.match(
        new RegExp(`^${escaped}\\s*:?\\s+(.+)$`, "i")
      );
      if (inline?.[1]) {
        const v = normalizeWhitespace(inline[1]);
        if (v && !isProbablyLabel(v)) return v;
      }

      const labelOnly = line.match(
        new RegExp(`^${escaped}\\s*:?\\s*$`, "i")
      );
      if (labelOnly) {
        for (let j = i + 1; j < section.length; j++) {
          const next = section[j].trim();
          if (!next || isSectionHeader(next) || isProbablyLabel(next)) {
            continue;
          }
          return normalizeWhitespace(next);
        }
      }
    }
  }
  return "";
}

function extractPropertyAddress(lines: string[]): string {
  const propertySection = sectionSlice(lines, /property\s+details/i, [
    /^vendor\s+details/i,
    /^marketing\s+expenses/i,
    /^commission\b/i,
    /^agent\s+details/i,
  ]);

  const fromProperty = valueFromSection(propertySection, [
    "Property address",
    "Address of property",
    "Street address",
    "Address",
  ]);
  if (fromProperty) return fromProperty;

  const globalPatterns = [
    /property\s+address\s*:?\s*(.+)/i,
    /address\s+of\s+property\s+(?:to\s+be\s+sold\s*)?:?\s*(.+)/i,
    /property\s+to\s+be\s+sold\s*:?\s*(.+)/i,
  ];

  for (const line of lines) {
    for (const p of globalPatterns) {
      const m = line.match(p);
      if (m?.[1]) {
        const v = normalizeWhitespace(m[1]);
        if (v.length > 5 && !isProbablyLabel(v)) return v;
      }
    }
  }

  for (let i = 0; i < lines.length; i++) {
    if (/^property\s+address\s*:?\s*$/i.test(lines[i]) && lines[i + 1]) {
      const next = normalizeWhitespace(lines[i + 1]);
      if (next.length > 5) return next;
    }
  }

  const vicMatch = lines.join("\n").match(
    /(\d+[A-Za-z]?\s+[\w\s,'-]+(?:VIC|Victoria)\s+\d{4})/i
  );
  return vicMatch ? normalizeWhitespace(vicMatch[1]) : "";
}

function extractVendorFields(lines: string[]) {
  const vendorSection = sectionSlice(lines, /vendor\s+details/i, [
    /^marketing\s+expenses/i,
    /^commission\b/i,
    /^property\s+details/i,
    /^agent\s+details/i,
    /^estimated\s+selling/i,
  ]);

  const searchIn =
    vendorSection.length > 0 ? vendorSection : lines;

  return {
    vendorName: valueFromSection(searchIn, [
      "Full name",
      "Full Name",
      "Vendor name",
      "Name",
    ]),
    vendorEmail: valueFromSection(searchIn, ["Email", "E-mail"]),
    vendorPhone: valueFromSection(searchIn, [
      "Mobile",
      "Mobile phone",
      "Phone",
      "Telephone",
    ]),
  };
}

function parseMoneyAmount(line: string): string | null {
  const m = line.match(/\$[\d,]+(?:\.\d{2})?/);
  return m ? m[0] : null;
}

function extractAdvertisingFee(lines: string[]): string {
  const startIdx = findLineIndex(lines, /marketing\s+expenses/i);
  if (startIdx < 0) {
    for (const line of lines) {
      const m = line.match(
        /advertising\s*:?\s*(\$[\d,]+(?:\.\d{2})?)/i
      );
      if (m) return m[1].trim();
    }
    return "";
  }

  const sectionEnd = Math.min(startIdx + 25, lines.length);
  const section = lines.slice(startIdx, sectionEnd);

  const includingGst = section
    .slice(0, 3)
    .some((l) => /including\s+GST/i.test(l));

  for (let i = 0; i < section.length; i++) {
    const line = section[i];
    const inline = line.match(
      /advertising\s*:?\s*(\$[\d,]+(?:\.\d{2})?)/i
    );
    if (inline) {
      const amount = inline[1].trim();
      return includingGst ? `${amount} including GST` : amount;
    }

    if (/^advertising\s*:?\s*$/i.test(line)) {
      for (let j = i + 1; j < section.length; j++) {
        const amount = parseMoneyAmount(section[j]);
        if (amount) {
          return includingGst ? `${amount} including GST` : amount;
        }
        if (isSectionHeader(section[j])) break;
      }
    }

    if (/^advertising$/i.test(line.trim())) {
      const amount = parseMoneyAmount(section[i + 1] ?? "");
      if (amount) {
        return includingGst ? `${amount} including GST` : amount;
      }
    }
  }

  for (const line of section) {
    const amount = parseMoneyAmount(line);
    if (amount && /advertising|marketing/i.test(section[0])) {
      return includingGst ? `${amount} including GST` : amount;
    }
  }

  return "";
}

function looksLikeCommissionValue(line: string): boolean {
  const t = line.trim();
  if (!t || isSectionHeader(t) || isProbablyLabel(t)) return false;
  if (/^commission/i.test(t)) return false;
  return (
    /%/.test(t) ||
    /\$/.test(t) ||
    /GST/i.test(t) ||
    /plus/i.test(t) ||
    /including/i.test(t)
  );
}

function extractCommission(lines: string[]): string {
  const commissionSection = sectionSlice(
    lines,
    /^commission\b/i,
    [
      /^marketing\s+expenses/i,
      /^vendor\s+details/i,
      /^rebate/i,
      /^estimated\s+selling/i,
      /^authority\s+period/i,
      /^complaints/i,
    ]
  );

  const searchLines =
    commissionSection.length > 0
      ? commissionSection
      : lines.filter((l) => !/reconciled/i.test(l));

  for (let i = 0; i < searchLines.length; i++) {
    const line = searchLines[i];
    if (/reconciled/i.test(line)) continue;

    const inline = line.match(/^commission\s*:?\s+(.+)$/i);
    if (inline?.[1]) {
      const v = normalizeWhitespace(inline[1]);
      if (looksLikeCommissionValue(v) || v.length < 80) return v;
    }

    if (/^commission\s*:?\s*$/i.test(line) || /^commission$/i.test(line.trim())) {
      const parts: string[] = [];
      for (let j = i + 1; j < Math.min(i + 5, searchLines.length); j++) {
        const next = searchLines[j].trim();
        if (!next || isSectionHeader(next)) break;
        if (isProbablyLabel(next) && !looksLikeCommissionValue(next)) break;
        if (looksLikeCommissionValue(next) || /^[\d$]/.test(next)) {
          parts.push(next);
        } else if (parts.length > 0) {
          break;
        }
      }
      if (parts.length > 0) {
        return normalizeWhitespace(parts.join(" "));
      }
    }
  }

  for (let i = 0; i < lines.length; i++) {
    if (!/^commission\b/i.test(lines[i]) || /reconciled/i.test(lines[i])) {
      continue;
    }
    const m = lines[i].match(/^commission\s*:?\s+(.+)$/i);
    if (m?.[1]) return normalizeWhitespace(m[1]);
  }

  return "";
}

function scoreConfidence(
  extraction: Omit<
    AuthorityExtraction,
    "rawExtractedTextPreview" | "extractionConfidence"
  >
): "high" | "medium" | "low" {
  const fields = [
    extraction.vendorName,
    extraction.vendorEmail,
    extraction.advertisingFee,
    extraction.commission,
  ];
  const filled = fields.filter(Boolean).length;
  if (filled >= 4 && extraction.propertyAddress) return "high";
  if (filled >= 2) return "medium";
  return "low";
}

/** Parse from line array (preferred — matches form layout). */
export function parseAuthorityLines(lines: string[]): AuthorityExtraction {
  const cleaned = lines
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const { vendorName, vendorEmail, vendorPhone } =
    extractVendorFields(cleaned);

  const result: Omit<AuthorityExtraction, "extractionConfidence"> = {
    propertyAddress: extractPropertyAddress(cleaned),
    vendorName,
    vendorEmail,
    vendorPhone,
    advertisingFee: extractAdvertisingFee(cleaned),
    commission: extractCommission(cleaned),
    rawExtractedTextPreview: linesToText(cleaned).slice(0, 8000),
  };

  return {
    ...result,
    extractionConfidence: scoreConfidence(result),
  };
}

export function parseAuthorityText(rawText: string): AuthorityExtraction {
  const lines = rawText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (lines.length > 3) {
    return parseAuthorityLines(lines);
  }

  const reflowed = rawText
    .replace(/\r\n/g, "\n")
    .replace(
      /\s+(Full name|Email|Mobile|Property address|Marketing expenses|Commission|Advertising)\s*/gi,
      "\n$1 "
    );

  return parseAuthorityLines(
    reflowed
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
  );
}

export async function extractAuthorityFromPdf(
  file: File
): Promise<AuthorityExtraction> {
  try {
    const rawText = await extractTextFromPdf(file);
    if (!rawText.trim()) {
      return emptyExtraction(
        "failed",
        "No text could be extracted from this PDF. It may be scanned or image-only — please enter details manually."
      );
    }
    const parsed = parseAuthorityText(rawText);
    return {
      ...parsed,
      rawExtractedTextPreview: rawText.slice(0, 8000),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown PDF extraction error";
    return emptyExtraction(
      "failed",
      `PDF text extraction failed: ${message}. Please enter details manually.`
    );
  }
}

function emptyExtraction(
  confidence: AuthorityExtraction["extractionConfidence"],
  preview: string
): AuthorityExtraction {
  return {
    propertyAddress: "",
    vendorName: "",
    vendorEmail: "",
    vendorPhone: "",
    advertisingFee: "",
    commission: "",
    extractionConfidence: confidence,
    rawExtractedTextPreview: preview,
  };
}
