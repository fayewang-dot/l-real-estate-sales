// Railway terminates HTTPS at its proxy; Next's internal request origin may be localhost.
// Never construct production authentication redirects from a request Host header.
export function publicOrigin(requestOrigin: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    const url = new URL(configured);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
        (url.protocol !== "https:" && (process.env.NODE_ENV === "production" || url.protocol !== "http:"))) {
      throw new Error("Invalid public application origin");
    }
    return url.origin;
  }
  return process.env.NODE_ENV === "production" ? "https://listings.lreproperty.com.au" : new URL(requestOrigin).origin;
}
