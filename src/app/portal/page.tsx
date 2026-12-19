"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";

type PortalWorkspace = { slug: string; label: string; locked?: boolean };
const STORAGE_KEY = "lre.portal-workspaces.v2";
const DEFAULT_WORKSPACES: PortalWorkspace[] = [
  { slug: "faye", label: "Faye", locked: true },
  { slug: "june", label: "June" },
  { slug: "justin", label: "Justin" },
];

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `workspace-${Date.now()}`;
}

export default function PortalPage() {
  const [workspaces, setWorkspaces] = useState<PortalWorkspace[]>(DEFAULT_WORKSPACES);
  const [newName, setNewName] = useState("");
  useEffect(() => { try { const saved = window.localStorage.getItem(STORAGE_KEY); if (saved) setWorkspaces(JSON.parse(saved) as PortalWorkspace[]); } catch { /* defaults are safe */ } }, []);
  useEffect(() => { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces)); }, [workspaces]);
  function addWorkspace() {
    const label = newName.trim(); if (!label) return;
    const base = slugify(label); let slug = base; let index = 2;
    while (workspaces.some((item) => item.slug === slug)) slug = `${base}-${index++}`;
    setWorkspaces((current) => [...current, { slug, label }]); setNewName("");
  }
  return (
    <>
      <PageHeader title="Portal" description="Choose a workspace — shared login, separate listing lists" />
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
    </>
  );
}
