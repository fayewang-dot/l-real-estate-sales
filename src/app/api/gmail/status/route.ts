import { NextResponse } from "next/server";
import {
  getSmtpConfig,
  isGmailConfigured,
  getGoogleOAuthConfig,
} from "@/lib/gmail/config";
import { getGmailTokens } from "@/lib/gmail/session";
import { isRailwayEnvironment } from "@/lib/gmail/oauth-storage";

export async function GET() {
  const tokens = await getGmailTokens();
  const smtp = getSmtpConfig();
  const oauthConnected = Boolean(
    tokens?.refresh_token || tokens?.access_token
  );
  const smtpConfigured = Boolean(smtp);
  const railway = isRailwayEnvironment();
  const oauthConfigured = Boolean(getGoogleOAuthConfig());

  // Railway Hobby blocks SMTP — OAuth (Gmail HTTPS API) required in production
  const canSend =
    oauthConnected || (smtpConfigured && !railway);

  let smtpHint: string | undefined;
  if (!canSend) {
    if (railway && smtpConfigured && !oauthConnected) {
      smtpHint =
        "Railway 无法使用 SMTP（Hobby 计划已封锁 587/465）。请在 Railway 配置 GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET，然后在此页点击「Google 登录连接」。";
    } else {
      smtpHint =
        "Open Settings → Gmail and save your Gmail + App Password, or Connect with Google.";
    }
  }

  return NextResponse.json({
    configured: isGmailConfigured() || oauthConfigured,
    mode: oauthConnected
      ? "oauth"
      : smtpConfigured && !railway
        ? "smtp"
        : oauthConfigured
          ? "oauth"
          : "smtp",
    connected: canSend,
    canSend,
    smtpOk: smtpConfigured && !railway,
    smtpHint,
    oauthConfigured,
    oauthConnected,
    railway,
    email: tokens?.email ?? smtp?.user ?? null,
  });
}
