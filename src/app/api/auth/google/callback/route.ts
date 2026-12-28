import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/gmail/client";
import { OAUTH_STATE_COOKIE, matchesState, sameEmail, setGmailTokens } from "@/lib/gmail/session";
import { publicOrigin } from "@/lib/auth/public-origin";
import { requirePortalSession } from "@/lib/auth/require-portal-session";

export async function GET(request: NextRequest) {
  const { session, response } = await requirePortalSession();
  if (!session) return response;
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const saved = jar.get(OAUTH_STATE_COOKIE)?.value;
  jar.delete(OAUTH_STATE_COOKIE);
  const redirect = (query: string) => NextResponse.redirect(new URL("/settings/gmail?" + query, publicOrigin(url.origin)));
  if (!state || !saved || !matchesState(state, saved, session)) return redirect("error=invalid_state");
  if (url.searchParams.has("error") || !code) return redirect("error=authorization_denied");
  try {
    const tokens = await exchangeCodeForTokens(code);
    if (!sameEmail(tokens.email, session.email)) return redirect("error=mailbox_mismatch");
    if (!tokens.refresh_token) return redirect("error=no_refresh_token");
    await setGmailTokens(tokens);
    return redirect("connected=1");
  } catch {
    return redirect("error=oauth_failed");
  }
}
