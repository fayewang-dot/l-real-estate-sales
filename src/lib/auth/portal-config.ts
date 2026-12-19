export interface PortalCredential {
  email: string;
  password: string;
}

function parseConfiguredUsers(raw: string): PortalCredential[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is Record<string, unknown> => {
        return Boolean(item && typeof item === "object");
      })
      .map((item) => ({
        email: typeof item.email === "string" ? item.email.trim() : "",
        password: typeof item.password === "string" ? item.password.trim() : "",
      }))
      .filter((item) => item.email.length > 0 && item.password.length > 0);
  } catch {
    return [];
  }
}

/**
 * Returns all configured portal accounts.
 *
 * PORTAL_LOGIN_USERS_JSON is preferred for multi-user deployments. The
 * original single-account variables remain supported as a backwards-
 * compatible fallback so an existing deployment is never locked out.
 */
export function getPortalCredentials(): PortalCredential[] | null {
  const usersJson = process.env.PORTAL_LOGIN_USERS_JSON?.trim();
  if (usersJson) {
    const users = parseConfiguredUsers(usersJson);
    return users.length > 0 ? users : null;
  }

  const email =
    process.env.PORTAL_LOGIN_EMAIL?.trim() ??
    "faye.wang@lrealestate.com.au";
  const password = (
    process.env.PORTAL_LOGIN_PASSWORD ?? process.env.PORTAL_PASSWORD
  )?.trim();
  if (!password) return null;
  return [{ email, password }];
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}
