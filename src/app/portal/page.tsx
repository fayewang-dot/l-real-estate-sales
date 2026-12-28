"use client";


import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";


type PortalWorkspace = { slug: string; label: string; locked?: boolean };
type PortalRole = "super_admin" | "admin" | "user";
type PortalUser = { email: string; role: PortalRole; disabled?: boolean; mustResetPassword?: boolean };
const STORAGE_KEY = "lre.portal-workspaces.v2";
const DEFAULT_WORKSPACES: PortalWorkspace[] = [
  { slug: "faye", label: "Faye", locked: true },
  { slug: "june", label: "June" },
  { slug: "justin", label: "Justin" },
];


function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "-") || `workspace-${Date.now()}`;
}


export default function PortalPage() {
  const [workspaces, setWorkspaces] = useState<PortalWorkspace[]>(DEFAULT_WORKSPACES);
  const [newName, setNewName] = useState("");
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [accountRole, setAccountRole] = useState<PortalRole>("user");
  const [passwordEdits, setPasswordEdits] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");


  useEffect(() => {
    try { const saved = window.localStorage.getItem(STORAGE_KEY); if (saved) setWorkspaces(JSON.parse(saved) as PortalWorkspace[]); } catch { /* defaults are safe */ }
    fetch("/api/admin-accounts").then(async (response) => {
      if (!response.ok) return;
      const data = (await response.json()) as { users?: PortalUser[] };
      setUsers(data.users ?? []);
      setIsSuperAdmin(true);
    }).catch(() => undefined);
  }, []);


  useEffect(() => { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces)); }, [workspaces]);


  function addWorkspace() {
    const label = newName.trim(); if (!label) return;
    const base = slugify(label); let slug = base; let index = 2;
    while (workspaces.some((item) => item.slug === slug)) slug = `${base}-${index++}`;
    setWorkspaces((current) => [...current, { slug, label }]); setNewName("");
  }


  async function addAccount() {
    setMessage("");
    const response = await fetch("/api/admin-accounts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: accountEmail, password: accountPassword, role: accountRole }) });
    const data = (await response.json()) as { error?: string; users?: PortalUser[] };
    if (!response.ok) { setMessage(data.error ?? "Unable to add account."); return; }
    setUsers(data.users ?? []); setAccountEmail(""); setAccountPassword(""); setMessage("Account added.");
  }


  async function updateAccount(email: string) {
    const password = passwordEdits[email] ?? "";
    if (!password) return;
    const response = await fetch("/api/admin-accounts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const data = (await response.json()) as { error?: string; users?: PortalUser[] };
    setMessage(response.ok ? "Password updated." : data.error ?? "Unable to update password.");
    if (response.ok) { setUsers(data.users ?? []); setPasswordEdits((current) => ({ ...current, [email]: "" })); }
  }


  async function toggleAccount(user: PortalUser) {
    if (!user.disabled && !window.confirm(`Disable ${user.email}? This revokes sessions and disconnects its Gmail sender, but keeps property records.`)) return;
    const response=await fetch("/api/admin-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:user.email,disabled:!user.disabled})});
    const data=await response.json();
    setMessage(response.ok?(user.disabled?"Account enabled. Gmail must be reconnected.":"Account disabled."):(data.error??"Unable to change account status."));
    if(response.ok)setUsers(data.users??[]);
  }
  async function removeAccount(email: string) {
    if (!window.confirm(`Delete login account ${email}? This removes access and Gmail authorization, not property records.`)) return;
    const response = await fetch(`/api/admin-accounts?email=${encodeURIComponent(email)}`, { method: "DELETE" });
    const data = (await response.json()) as { error?: string; users?: PortalUser[] };
    setMessage(response.ok ? "Account deleted." : data.error ?? "Unable to delete account.");
    if (response.ok) setUsers(data.users ?? []);
  }


  return (
    <>
      <PageHeader title="Portal" description="Choose a workspace — individual employee login, shared listing access" />
      <section className="card mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="text-lg font-semibold text-slate-900">Manage workspaces</h2><p className="mt-1 text-sm text-slate-500">Add, rename or remove a workspace directly here. Faye is protected.</p></div>
          <div className="flex w-full gap-2 sm:w-auto"><input className="input min-w-0 flex-1 sm:w-64" placeholder="New person or team name" value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addWorkspace()} /><button className="button-primary" type="button" onClick={addWorkspace}>Add</button></div>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {workspaces.map((workspace) => <div className="card" key={workspace.slug}>
          <Link href={`/${workspace.slug}`} className="block"><p className="text-lg font-semibold text-slate-900">{workspace.label}</p><p className="mt-1 text-sm text-slate-500">Open listings workspace</p></Link>
          <div className="mt-4 flex gap-2"><input className="input min-w-0 flex-1" aria-label={`Rename ${workspace.label}`} value={workspace.label} onChange={(event) => setWorkspaces((current) => current.map((item) => item.slug === workspace.slug ? { ...item, label: event.target.value } : item))} /><button className="button-secondary" type="button" onClick={() => setWorkspaces((current) => current.filter((item) => item.slug !== workspace.slug || item.locked))} disabled={workspace.locked}>Delete</button></div>
        </div>)}
        <Link href="/summary" className="card flex min-h-[140px] flex-col justify-center border-dashed transition-shadow hover:shadow-md"><p className="text-lg font-semibold text-slate-900">Summary / 汇总</p><p className="mt-1 text-sm text-slate-500">All Faye, June and Justin listings</p></Link>
      </div>
      {isSuperAdmin && (
        <section className="card mt-6 max-w-4xl">
          <h2 className="text-lg font-semibold text-slate-900">Login accounts / 登录账号</h2>
          <p className="mt-1 text-sm text-slate-500">Only @lreproperty.com.au accounts can be added. The super admin can add, reset, disable, enable and delete login accounts. Temporary passwords require verification through the employee’s company email.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-[1.2fr_1fr_auto_auto]">
            <input className="input" type="email" placeholder="name@lreproperty.com.au" value={accountEmail} onChange={(event) => setAccountEmail(event.target.value)} />
            <input className="input" type="password" placeholder="Temporary password" value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} />
            <select className="input" value={accountRole} onChange={(event) => setAccountRole(event.target.value as PortalRole)}><option value="user">User</option><option value="admin">Admin</option></select>
            <button className="button-primary" type="button" onClick={addAccount}>Add account</button>
          </div>
          {message && <p className="mt-2 text-sm text-slate-600">{message}</p>}
          <div className="mt-4 divide-y divide-surface-border">
            {users.map((user) => <div className="flex flex-wrap items-center gap-2 py-3" key={user.email}>
              <span className="min-w-56 flex-1 text-sm font-medium text-slate-800">{user.email}</span><span className="badge bg-slate-100 text-slate-700">{user.role}</span><span className="text-xs text-slate-600">{user.disabled?"Disabled":user.mustResetPassword?"Password setup required":"Active"}</span>
              {user.role !== "super_admin" && <><input className="input max-w-52" type="password" placeholder="Temporary password" value={passwordEdits[user.email] ?? ""} onChange={(event) => setPasswordEdits((current) => ({ ...current, [user.email]: event.target.value }))} /><button className="button-secondary" type="button" onClick={() => updateAccount(user.email)}>Reset password</button><button className="button-secondary" type="button" onClick={() => toggleAccount(user)}>{user.disabled?"Enable":"Disable"}</button><button className="button-secondary text-red-700" type="button" onClick={() => removeAccount(user.email)}>Delete</button></>}
            </div>)}
          </div>
        </section>
      )}
    </>
  );
}
