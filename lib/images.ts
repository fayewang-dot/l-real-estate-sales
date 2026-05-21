const REJECT_PATTERNS =
  /logo|placeholder|default|icon|avatar|profile|brand|favicon|sprite|badge|watermark|agent-photo/i;

export function isRejectedImageUrl(url: string | null | undefined): boolean {
  if (!url?.trim()) return true;
  try {
    const path = new URL(url).pathname.toLowerCase();
    return REJECT_PATTERNS.test(path) || REJECT_PATTERNS.test(url.toLowerCase());
  } catch {
    return true;
  }
}

export function resolvePropertyImage(
  manualImageUrl: string | null | undefined,
  imageUrl: string | null | undefined
): string | null {
  if (manualImageUrl?.trim() && !isRejectedImageUrl(manualImageUrl)) {
    return manualImageUrl.trim();
  }
  if (imageUrl?.trim() && !isRejectedImageUrl(imageUrl)) {
    return imageUrl.trim();
  }
  return null;
}

export const LUXURY_FALLBACK_GRADIENT =
  "linear-gradient(165deg, #1c1a18 0%, #2a2724 45%, #3d3832 100%)";
