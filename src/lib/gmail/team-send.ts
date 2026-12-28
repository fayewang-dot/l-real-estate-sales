import { getPortalSession } from "@/lib/auth/portal-session";
import { getPortalCredentials, isActivePortalUser, isCompanyLoginEmail, normalizeLoginEmail } from "@/lib/auth/portal-config";
import { getGoogleOAuthConfig } from "./config";
import { readVolumeOAuthForEmail, writeVolumeOAuthForEmail } from "./oauth-storage";
import { sameEmail, type GmailTokens } from "./session";

function validToken(email: string): GmailTokens | null {
  const clientId = getGoogleOAuthConfig()?.clientId;
  const token = readVolumeOAuthForEmail(email);
  return clientId && token?.refresh_token && token.client_id === clientId && sameEmail(token.email, email) ? token : null;
}
export class SenderNotAuthorized extends Error {
  constructor() { super("Selected sender is not connected or has not authorized team sending."); }
}
/** Authentication and authorization are checked again at the actual send boundary. */
export async function resolveAuthorizedSender(requested?: string) {
  const session = await getPortalSession();
  if (!session) throw new SenderNotAuthorized();
  const actor = normalizeLoginEmail(session.email);
  const sender = normalizeLoginEmail(requested || actor);
  const own = sameEmail(actor, sender);
  if (!own && (!isCompanyLoginEmail(actor) || !isCompanyLoginEmail(sender) || !isActivePortalUser(sender))) throw new SenderNotAuthorized();
  const tokens = validToken(sender);
  if (!tokens || (!own && tokens.team_send_enabled !== true)) throw new SenderNotAuthorized();
  return { actor, sender, tokens };
}
/** Only mailbox addresses leave the server; never OAuth credentials. */
export async function availableSenders(): Promise<string[]> {
  const session = await getPortalSession();
  if (!session) return [];
  const actor = normalizeLoginEmail(session.email);
  const result = validToken(actor) ? [actor] : [];
  if (!isCompanyLoginEmail(actor)) return result;
  for (const user of getPortalCredentials() ?? []) {
    const email = normalizeLoginEmail(user.email);
    if (!user.disabled && !user.mustResetPassword && email !== actor && isCompanyLoginEmail(email) && validToken(email)?.team_send_enabled === true) result.push(email);
  }
  return [...new Set(result)];
}
/** Only the authenticated mailbox owner can turn on/off team send. */
export async function setTeamSending(enabled: boolean) {
  const session = await getPortalSession();
  if (!session || !isCompanyLoginEmail(session.email)) throw new SenderNotAuthorized();
  const token = validToken(session.email);
  if (!token) throw new SenderNotAuthorized();
  writeVolumeOAuthForEmail(session.email, { ...token, team_send_enabled: enabled });
}
