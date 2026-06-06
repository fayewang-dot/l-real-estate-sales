export function getPortalCredentials(): {
  email: string;
  password: string;
} | null {
  const email = process.env.PORTAL_LOGIN_EMAIL?.trim();
  const password = process.env.PORTAL_LOGIN_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}
