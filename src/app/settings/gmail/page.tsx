"use client";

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

function GmailSettingsContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<GmailStatus | null>(null);
  const [testResult, setTestResult] = useState<GmailTestResult | null>(null);
  const [email, setEmail] = useState("faye.wang@Lrealestate.com.au");
  const [appPassword, setAppPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ ok?: boolean; text: string } | null>(
    null
  );

  const load = useCallback(async () => {
    const [statusRes, testRes] = await Promise.all([
      fetch("/api/gmail/status"),
      fetch("/api/gmail/test"),
    ]);
    const statusData = (await statusRes.json()) as GmailStatus;
    setStatus(statusData);
    setTestResult(await testRes.json());
    if (statusData.email) setEmail(statusData.email);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const oauthError = searchParams.get("error");
  const oauthConnected = searchParams.get("connected");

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
        const hint = data.hint ? `\n\n${data.hint}` : "";
        setMessage({ text: `${data.error ?? "保存失败"}${hint}` });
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

  return (
    <>
      <PageHeader
        title="Gmail 连接"
        description="已检测：当前保存的专用密码被 Google 拒绝，请重新生成或改用 Google 登录"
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
            <p className="mt-1 text-xs whitespace-pre-wrap">
              {testResult?.smtp?.test?.hint ??
                status?.smtpHint ??
                "请重新生成应用专用密码，或配置 Google OAuth 后使用「Google 登录连接」。"}
            </p>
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
          <div className="card space-y-4">
            <h2 className="text-sm font-semibold text-slate-900">
              方式 A：新的应用专用密码（推荐先试）
            </h2>
            <p className="text-xs text-slate-600">
              必须用{" "}
              <strong>faye.wang@Lrealestate.com.au</strong> 登录 Google
              后创建，不是登录密码。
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
              <label className="label">新的 16 位应用专用密码</label>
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
              disabled={saving || !email || appPassword.replace(/\s/g, "").length < 16}
              onClick={saveSmtp}
            >
              {saving ? "正在验证…" : "保存并测试连接"}
            </button>
          </div>

          <div className="card space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              方式 B：Google 登录连接（企业邮箱常用）
            </h2>
            <p className="text-xs text-slate-600">
              若专用密码始终 535 错误，多半是 L Real Estate Workspace
              限制。需在 `.env.local` 配置 OAuth 后使用下方按钮。
            </p>
            <Link href="/docs/GMAIL-SETUP-zh.md" className="text-xs text-brand-600 underline">
              OAuth 配置说明（docs/GMAIL-SETUP-zh.md）
            </Link>
            {status?.oauthConfigured ? (
              <a href="/api/auth/google" className="btn-secondary inline-block text-center">
                使用 Google 账号登录连接
              </a>
            ) : (
              <p className="text-xs text-amber-800">
                OAuth 未配置：在 `.env.local` 填写 GOOGLE_CLIENT_ID 和
                GOOGLE_CLIENT_SECRET 后重启 dev 服务。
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
