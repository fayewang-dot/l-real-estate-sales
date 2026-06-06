/** Rebuild reading-order lines from pdf.js text items (form PDFs need position, not join(" ")). */

export interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
}

interface PdfTextItemLike {
  str: string;
  transform: number[];
}

const Y_TOLERANCE = 5;

export function itemsToPositioned(
  items: Array<PdfTextItemLike | { type?: string }>
): PositionedTextItem[] {
  const result: PositionedTextItem[] = [];
  for (const item of items) {
    if (!("str" in item) || !item.str.trim()) continue;
    if (!("transform" in item) || !item.transform?.length) continue;
    result.push({
      str: item.str,
      x: item.transform[4],
      y: item.transform[5],
    });
  }
  return result;
}

export function positionedItemsToLines(items: PositionedTextItem[]): string[] {
  if (items.length === 0) return [];

  const lineBuckets = new Map<number, PositionedTextItem[]>();

  for (const item of items) {
    const yKey = Math.round(item.y / Y_TOLERANCE) * Y_TOLERANCE;
    const bucket = lineBuckets.get(yKey) ?? [];
    bucket.push(item);
    lineBuckets.set(yKey, bucket);
  }

  const sortedY = [...lineBuckets.keys()].sort((a, b) => b - a);

  return sortedY
    .map((yKey) => {
      const parts = lineBuckets.get(yKey)!.sort((a, b) => a.x - b.x);
      return parts
        .map((p) => p.str)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
    })
    .filter(Boolean);
}

export function linesToText(lines: string[]): string {
  return lines.join("\n");
}
