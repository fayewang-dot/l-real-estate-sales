export function getPortalCredentials(): {
  email: string;
  password: string;
} | null {
  const email =
    process.env.PORTAL_LOGIN_EMAIL?.trim() ??
    "faye.wang@lrealestate.com.au";
  const password = (
    process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD
  )?.trim();
  if (!password) return null;
  return { email, password };
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}
