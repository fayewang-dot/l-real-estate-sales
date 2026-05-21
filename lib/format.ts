export function formatAud(amount: number): string {
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatAudRange(low: number, high: number): string {
  return `${formatAud(low)} – ${formatAud(high)}`;
}

export function parseAudInput(value: string): number {
  const digits = value.replace(/[^0-9.]/g, "");
  const n = Number.parseFloat(digits);
  return Number.isFinite(n) ? Math.round(n) : 0;
}
