"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- OAuth requires full browser navigation. */
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
interface Status { loginEmail: string; email: string | null; oauthConfigured: boolean; oauthConnected: boolean; teamSendEnabled?: boolean; senders?: string[]; }
function GmailSettingsContent() {
  const params = useSearchParams();
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/gmail/status", { cache: "no-store" });
    if (!res.ok) { setStatus(null); setMessage("请重新登录 Portal。"); return; }
    setStatus(await res.json());
  }, []);
  useEffect(() => { void load(); }, [load]);
  const disconnect = async () => {
    const res = await fetch("/api/auth/google/disconnect", { method: "POST" });
    setMessage(res.ok ? "已断开自己的 Gmail。" : "断开失败，请重试。");
    await load();
  };
  const testConnection = async () => {
    const res = await fetch("/api/gmail/test", { cache: "no-store" });
    const result = await res.json();
    setMessage(res.ok && result.canSend ? "Google 已验证此邮箱，未发送邮件。" : "Google 邮箱验证未通过，请重新授权。");
    await load();
  };
  const toggleTeamSending = async (enabled: boolean) => {
    if (enabled && !window.confirm("Allow all current LRE company Portal employees to send mail from this mailbox? They will not receive your Gmail password or tokens. You can revoke this permission at any time.")) return;
    const res = await fetch("/api/gmail/team-send", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({enabled})});
    setMessage(res.ok ? "团队发信授权已更新。" : "授权更新失败。");
    await load();
  };
  const error = params.get("error");
  return <>
    <PageHeader title="Gmail 连接" description="每个员工只能授权与 Portal 登录邮箱完全一致的 Google 账号。" backHref="/" />
    {error && <p className="text-sm text-red-700">{error === "mailbox_mismatch" ? "Google 邮箱与 Portal 登录邮箱不一致，请选择自己的工作邮箱。" : "Google 授权未完成，请重新连接。"}</p>}
    {message && <p className="text-sm">{message}</p>}
    <div className="card max-w-xl space-y-4">
      <p>Portal 登录邮箱：{status?.loginEmail ?? "正在读取"}</p>
      <p>Gmail：{status?.oauthConnected ? status.email : "未连接"}</p>
      {status?.oauthConnected ? <button className="btn-danger" onClick={disconnect}>断开 Gmail</button> : status?.oauthConfigured ? <a className="btn-primary inline-block" href="/api/auth/google">连接自己的 Google 邮箱</a> : <p>OAuth 未配置或尚未登录。</p>}
      <button className="btn-secondary" onClick={testConnection}>重新检测</button>
      {status?.oauthConnected && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={status.teamSendEnabled === true} onChange={e=>void toggleTeamSending(e.target.checked)} />允许公司员工选择此邮箱发信（实际操作人会被记录）</label>}
      <p className="text-sm">当前可选发件邮箱：{status?.senders?.join("、") || "无"}</p>
    </div>
  </>;
}
export default function GmailSettingsPage() { return <Suspense fallback={<p>Loading…</p>}><GmailSettingsContent /></Suspense>; }
