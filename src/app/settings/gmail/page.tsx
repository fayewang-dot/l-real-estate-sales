"use client";

/* The OAuth endpoint is intentionally a plain anchor so the browser performs
 * a full navigation and starts the Google authorization flow. */
/* eslint-disable @next/next/no-html-link-for-pages */

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

interface GmailStatus {
  configured: boolean;
  connected: boolean;
  canSend?: boolean;
  smtpOk?: boolean;
  smtpHint?: string;
  oauthConfigured?: boolean;
  oauthConnected?: boolean;
  railway?: boolean;
  email: string | null;
  mode: "smtp" | "oauth" | "none";
}

interface GmailTestResult {
  canSend: boolean;
  smtp?: {
    email: string;
    test: { ok: boolean; hint?: string; error?: string };
  } | null;
  oauth?: { configured: boolean; connected: boolean; email: string | null };
  recommendation?: string;
}

interface SetupHint {
  oauthConfigured: boolean;
  smtpConfigured: boolean;
  railway: boolean;
  redirectUri: string;
  oauthSetupTarget: string;
  missing: string[];
}

function GmailSettingsContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [testResult, setTestResult] = useState<GmailTestResult | null>(null);
  const [hint, setHint] = useState<SetupHint | null>(null);
  const [email, setEmail] = useState("faye.wang@Lrealestate.com.au");
  const [appPassword, setAppPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ ok?: boolean; text: string } | null>(
    null
  );

  const load = useCallback(async () => {
    const [statusRes, testRes, hintRes] = await Promise.all([
      fetch("/api/gmail/status"),
      fetch("/api/gmail/test"),
      fetch("/api/gmail/setup-hint"),
    ]);
    const statusData = (await statusRes.json()) as GmailStatus;
    setStatus(statusData);
    setTestResult(await testRes.json());
    setHint(await hintRes.json());
    if (statusData.email) setEmail(statusData.email);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const oauthError = searchParams.get("error");
  const oauthConnected = searchParams.get("connected");
  const railway = status?.railway ?? hint?.railway ?? false;

  const openAppPasswordHelp = () => {
    window.open("https://myaccount.google.com/apppasswords", "_blank");
  };

  const runTest = async () => {
    setTesting(true);
    const res = await fetch("/api/gmail/test");
    setTestResult(await res.json());
    await load();
    setTesting(false);
  };

  const saveSmtp = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/gmail/setup-smtp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, appPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        const hintText = data.hint ? `\n\n${data.hint}` : "";
        setMessage({ text: `${data.error ?? "保存失败"}${hintText}` });
        return;
      }
      setMessage({ ok: true, text: data.message ?? "Gmail 已连接，可以发信！" });
      setAppPassword("");
      await load();
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : "保存失败",
      });
    } finally {
      setSaving(false);
    }
  };

  const disconnect = async () => {
    await fetch("/api/gmail/setup-smtp", { method: "DELETE" });
    await fetch("/api/auth/google/disconnect", { method: "POST" });
    setAppPassword("");
    setMessage({ text: "已断开 Gmail" });
    await load();
  };

  const canSend = status?.canSend ?? false;

  const failureHint =
    status?.smtpHint ??
    testResult?.smtp?.test?.hint ??
    (railway
      ? "Production 需配置 Google OAuth 并点击「Google 登录连接」。Railway Hobby 不支持应用专用密码发信。"
      : "请保存新的应用专用密码，或配置 Google OAuth 后使用「Google 登录连接」。");

  return (
    <>
      <PageHeader
        title="Gmail 连接"
        description={
          railway
            ? "Production（listings.lrealestate.com.au）须用 Google 登录连接。Railway Hobby 封锁 SMTP，应用专用密码在此无效。"
            : "本地开发：可用 .env.local 中的应用专用密码，或 Google OAuth 登录连接。"
        }
        backHref="/"
      />

      {oauthConnected === "1" && (
        <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
          Google 登录已连接，可以直接发信。
        </div>
      )}
      {oauthError && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          Google 登录失败：{oauthError}
        </div>
      )}

      {railway && !status?.oauthConfigured && (
        <div className="card mb-4 max-w-xl border-amber-200 bg-amber-50/80 text-sm text-amber-950">
          <p className="font-medium">Production 需先配置 OAuth（一次性）</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
            <li>
              在{" "}
              <a
                className="underline"
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noreferrer"
              >
                Google Cloud Console
              </a>{" "}
              创建 OAuth Web 客户端
            </li>
            <li>
              重定向 URI 添加：{" "}
              <code className="text-[11px]">
                {hint?.redirectUri ??
                  "https://listings.lrealestate.com.au/api/auth/google/callback"}
              </code>
            </li>
            <li>
              在 <strong>Railway → Variables</strong> 添加：{" "}
              <code className="text-[11px]">GOOGLE_CLIENT_ID</code>、{" "}
              <code className="text-[11px]">GOOGLE_CLIENT_SECRET</code>、{" "}
              <code className="text-[11px]">GMAIL_SESSION_SECRET</code>
            </li>
            <li>Redeploy 后回到此页，点下方「Google 登录连接」</li>
          </ol>
        </div>
      )}

      <div className="card mb-4 max-w-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">连接检测</h2>
          <button
            type="button"
            className="btn-secondary text-xs"
            disabled={testing}
            onClick={runTest}
          >
            {testing ? "检测中…" : "重新检测"}
          </button>
        </div>
        {canSend ? (
          <p className="text-sm text-green-700">
            可以发信 · {status?.email}{" "}
            {status?.mode === "oauth" ? "(Google 登录)" : "(应用专用密码)"}
          </p>
        ) : (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <p className="font-medium">当前无法发信</p>
            <p className="mt-1 text-xs whitespace-pre-wrap">{failureHint}</p>
          </div>
        )}
      </div>

      {canSend ? (
        <div className="card max-w-xl">
          <button type="button" className="btn-danger" onClick={disconnect}>
            断开 Gmail
          </button>
        </div>
      ) : (
        <div className="grid max-w-xl gap-6">
          {!railway && (
            <div className="card space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">
                方式 A：应用专用密码（本地推荐）
              </h2>
              {hint?.smtpConfigured && (
                <p className="text-xs text-green-800">
                  已检测到 `.env.local` 中的 Gmail 凭据。若仍无法发信，请重启{" "}
                  <code className="text-[11px]">npm run dev:clean</code>{" "}
                  后点「重新检测」，或下方重新保存一次。
                </p>
              )}
              <p className="text-xs text-slate-600">
                须用 <strong>faye.wang@Lrealestate.com.au</strong> 登录 Google
                后创建 16 位专用密码（不是登录密码）。
              </p>
              <button
                type="button"
                className="btn-primary w-full"
                onClick={openAppPasswordHelp}
              >
                打开 Google 创建专用密码
              </button>
              <div>
                <label className="label">邮箱</label>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="label">16 位应用专用密码</label>
                <input
                  className="input font-mono"
                  type="password"
                  value={appPassword}
                  onChange={(e) => setAppPassword(e.target.value)}
                  placeholder="粘贴 Google 显示的 16 位密码"
                />
              </div>
              <button
                type="button"
                className="btn-primary w-full"
                disabled={
                  saving || !email || appPassword.replace(/\s/g, "").length < 16
                }
                onClick={saveSmtp}
              >
                {saving ? "正在验证…" : "保存并测试连接"}
              </button>
            </div>
          )}

          <div className="card space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              {railway
                ? "Google 登录连接（Production 必用）"
                : "方式 B：Google 登录连接"}
            </h2>
            <p className="text-xs text-slate-600">
              {railway
                ? "Workspace 企业邮箱或 Railway 上请用 OAuth。配置好 Railway Variables 后点击下方按钮授权一次即可。"
                : "若应用专用密码 535 错误，多半是 Workspace 限制。请在 .env.local 配置 OAuth 后使用下方按钮。"}
            </p>
            <p className="text-xs text-slate-500">
              重定向 URI：{" "}
              <code className="text-[11px]">
                {hint?.redirectUri ?? "见 docs/GMAIL-SETUP-zh.md"}
              </code>
            </p>
            <Link
              href="/docs/GMAIL-SETUP-zh.md"
              className="text-xs text-brand-600 underline"
            >
              完整配置说明（docs/GMAIL-SETUP-zh.md）
            </Link>
            {status?.oauthConfigured ? (
              <a
                href="/api/auth/google"
                className="btn-primary inline-block text-center"
              >
                使用 Google 账号登录连接
              </a>
            ) : (
              <p className="text-xs text-amber-800">
                OAuth 未配置：请在{" "}
                <strong>{hint?.oauthSetupTarget ?? (railway ? "Railway Variables" : ".env.local")}</strong>{" "}
                填写 GOOGLE_CLIENT_ID 和 GOOGLE_CLIENT_SECRET
                {railway ? "，并设置 GMAIL_SESSION_SECRET" : ""}
                {railway ? "，然后 redeploy。" : "，后重启 dev 服务。"}
              </p>
            )}
          </div>

          {message && (
            <div
              className={`rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                message.ok
                  ? "border border-green-200 bg-green-50 text-green-900"
                  : "border border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {message.text}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default function GmailSettingsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <GmailSettingsContent />
    </Suspense>
  );
}
