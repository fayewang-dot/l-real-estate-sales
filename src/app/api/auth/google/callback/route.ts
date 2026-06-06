import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/gmail/client";
import { OAUTH_STATE_COOKIE, setGmailTokens } from "@/lib/gmail/session";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  const base = url.origin;

  if (error) {
    return NextResponse.redirect(
      `${base}/settings/gmail?error=${encodeURIComponent(error)}`
    );
  }

  const jar = await cookies();
  const savedState = jar.get(OAUTH_STATE_COOKIE)?.value;
  jar.delete(OAUTH_STATE_COOKIE);

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${base}/settings/gmail?error=invalid_state`);
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    if (!tokens.refresh_token) {
      return NextResponse.redirect(
        `${base}/settings/gmail?error=no_refresh_token`
      );
    }
    await setGmailTokens(tokens);
    return NextResponse.redirect(`${base}/settings/gmail?connected=1`);
  } catch (err) {
    const message = err instanceof Error ? err.message : "oauth_failed";
    return NextResponse.redirect(
      `${base}/settings/gmail?error=${encodeURIComponent(message)}`
    );
  }
}
