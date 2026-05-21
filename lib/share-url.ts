import { getAppUrl } from "@/lib/env";

/** Server-side or when request origin is known (e.g. headers). */
export function publicShareUrl(slug: string, origin?: string): string {
  const base = (origin ?? getAppUrl()).replace(/\/$/, "");
  return `${base}/p/${slug}`;
}

/** Client components: always use the site the user is actually on. */
export function clientShareUrl(slug: string): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/p/${slug}`;
  }
  return publicShareUrl(slug);
}
