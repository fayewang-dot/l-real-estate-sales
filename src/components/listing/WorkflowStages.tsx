"use client";

import { Fragment, useEffect, useState } from "react";
import type { Listing, WorkflowStage } from "@/types/listing";
import { WORKFLOW_STAGES } from "@/types/listing";
import { confirmStage, undoStage } from "@/lib/workflow";
import { EmailDraftPanel } from "@/components/email/EmailDraftPanel";
import { STAGE_EMAIL_KIND } from "@/components/email/email-panel-config";
import { ManualWorkflowEmailPanel } from "@/components/workflow/ManualWorkflowEmailPanel";
import { manualEmailConfigsForStage } from "@/components/workflow/manual-email-config";
import { InlineWorkflowTemplatePanel } from "@/components/workflow/InlineWorkflowTemplatePanelImpl";

// Inline workflow templates are managed directly from each workflow step.
const CAMPAIGN_STAGE_COUNT = 5;
const CONFIG_KEY = "lre.workflow-stage-config.v1";

type ConfiguredStage = { id: string; label: string; section: "campaign" | "sale"; canonical?: WorkflowStage };
const DEFAULT_CONFIG: ConfiguredStage[] = WORKFLOW_STAGES.map((stage, index) => ({ id: stage, label: stage, section: index < CAMPAIGN_STAGE_COUNT ? "campaign" : "sale", canonical: stage }));

function StageRow({ stage, index, done, onConfirm, onUndo, onRename, onDelete }: { stage: ConfiguredStage; index: number; done: boolean; onConfirm: () => void; onUndo: () => void; onRename: () => void; onDelete: () => void }) {
  return <li className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between ${done ? "border-green-200 bg-green-50/50" : "border-surface-border bg-white"}`}>
    <div className="flex min-w-0 items-start gap-3"><span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${done ? "bg-green-600 text-white" : "bg-slate-100 text-slate-500"}`}>{done ? "✓" : index + 1}</span><span className={`text-sm ${done ? "text-green-900" : "text-slate-700"}`}>{stage.label}</span></div>
    <div className="flex shrink-0 gap-2 pl-9 sm:pl-0"><button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={onRename}>Edit name</button><button type="button" className="btn-danger text-xs py-1.5 px-3" onClick={onDelete}>Delete</button>{done ? <button type="button" className="btn-danger text-xs py-1.5 px-3" onClick={onUndo}>Undo</button> : <button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={onConfirm}>Confirm</button>}</div>
  </li>;
}

export function WorkflowStages({ listing, onUpdate, onEmailBodySaved }: { listing: Listing; onUpdate: (listing: Listing) => void; onEmailBodySaved?: (listing: Listing, emailKey: string) => void }) {
  const [stages, setStages] = useState<ConfiguredStage[]>(DEFAULT_CONFIG);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newSection, setNewSection] = useState<"campaign" | "sale">("campaign");
  const [newPosition, setNewPosition] = useState("1");
  const [customDone, setCustomDone] = useState<Record<string, boolean>>({});

  useEffect(() => { try { const saved = window.localStorage.getItem(CONFIG_KEY); if (saved) setStages(JSON.parse(saved) as ConfiguredStage[]); } catch { /* defaults are safe */ } }, []);
  useEffect(() => { try { const saved = window.localStorage.getItem(`lre.workflow-done.${listing.id}`); if (saved) setCustomDone(JSON.parse(saved) as Record<string, boolean>); } catch { /* ignore malformed browser state */ } }, [listing.id]);

  function persist(next: ConfiguredStage[]) { setStages(next); window.localStorage.setItem(CONFIG_KEY, JSON.stringify(next)); }
  function startRename(stage: ConfiguredStage) { setEditingId(stage.id); setEditValue(stage.label); }
  function saveRename() { if (!editingId || !editValue.trim()) return; persist(stages.map((stage) => stage.id === editingId ? { ...stage, label: editValue.trim() } : stage)); setEditingId(null); }
  function deleteStage(stage: ConfiguredStage) {
    if (!window.confirm(`Delete workflow step "${stage.label}"? This removes it from this browser's workflow configuration.`)) return;
    persist(stages.filter((item) => item.id !== stage.id));
    if (editingId === stage.id) setEditingId(null);
  }
  function addStage() {
    const label = newLabel.trim();
    if (!label) return;
    const stage: ConfiguredStage = { id: `custom-${Date.now()}`, label, section: newSection };
    const sectionStages = stages.filter((item) => item.section === newSection);
    const requestedPosition = Math.max(1, Math.min(Number(newPosition) || sectionStages.length + 1, sectionStages.length + 1));
    const insertAt = stages.findIndex((item) => item.section === newSection && sectionStages[requestedPosition - 1]?.id === item.id);
    const next = [...stages];
    if (insertAt === -1) next.push(stage);
    else next.splice(insertAt, 0, stage);
    persist(next);
    setNewLabel("");
    setNewPosition(String(requestedPosition + 1));
  }
  function toggleCustom(stage: ConfiguredStage) { const next = { ...customDone, [stage.id]: !customDone[stage.id] }; setCustomDone(next); window.localStorage.setItem(`lre.workflow-done.${listing.id}`, JSON.stringify(next)); }
  function handleConfirm(stage: ConfiguredStage) { if (stage.canonical) { const { listing: next } = confirmStage(listing, stage.canonical); onUpdate(next); } else toggleCustom(stage); }
  function handleUndo(stage: ConfiguredStage) { if (stage.canonical) onUpdate(undoStage(listing, stage.canonical)); else toggleCustom(stage); }
  function renderStageList(section: "campaign" | "sale", indexOffset: number) { return <ul className="space-y-2">{stages.filter((stage) => stage.section === section).map((stage, i) => { const done = stage.canonical ? listing.completedStages.includes(stage.canonical) : Boolean(customDone[stage.id]); const emailKind = stage.canonical ? STAGE_EMAIL_KIND[stage.canonical] : undefined; const manualConfigs = stage.canonical ? manualEmailConfigsForStage(stage.canonical) : []; const hasTemplatePanel = Boolean(emailKind) || manualConfigs.length > 0; return <Fragment key={stage.id}><StageRow stage={stage} index={indexOffset + i} done={done} onRename={() => startRename(stage)} onDelete={() => deleteStage(stage)} onConfirm={() => handleConfirm(stage)} onUndo={() => handleUndo(stage)} />{editingId === stage.id && <li className="rounded-lg border border-blue-200 bg-blue-50 p-3"><div className="flex flex-wrap gap-2"><input className="input min-w-[220px] flex-1" value={editValue} onChange={(event) => setEditValue(event.target.value)} onKeyDown={(event) => event.key === "Enter" && saveRename()} /><button className="button-primary" type="button" onClick={saveRename}>Save name</button><button className="button-secondary" type="button" onClick={() => setEditingId(null)}>Cancel</button></div></li>}{emailKind && <EmailDraftPanel embedded emailKind={emailKind} listing={listing} onListingUpdate={onUpdate} onEmailBodySaved={onEmailBodySaved} />}{manualConfigs.map((config) => <ManualWorkflowEmailPanel key={config.kind} listing={listing} config={config} onListingUpdate={onUpdate} onEmailBodySaved={onEmailBodySaved} />)}{!hasTemplatePanel && <InlineWorkflowTemplatePanel stage={stage} listing={listing} onListingUpdate={onUpdate} onEmailBodySaved={onEmailBodySaved} />}</Fragment>; })}</ul>; }

  return <div className="card">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h2 className="mb-1 text-sm font-semibold text-slate-900">Workflow</h2><p className="text-xs text-slate-500">Edit any stage name and save it here. Add new stages without opening the template settings page.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">Saved in this browser</span></div>
    <div className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Add workflow step</p><div className="flex flex-wrap gap-2"><input className="input min-w-[220px] flex-1" placeholder="Step name" value={newLabel} onChange={(event) => setNewLabel(event.target.value)} /><select className="input w-auto" value={newSection} onChange={(event) => { setNewSection(event.target.value as "campaign" | "sale"); setNewPosition("1"); }}><option value="campaign">Campaign / 推广阶段</option><option value="sale">Offer & settlement / 成交与交割</option></select><select className="input w-auto" aria-label="Insert position" value={newPosition} onChange={(event) => setNewPosition(event.target.value)}>{Array.from({ length: stages.filter((stage) => stage.section === newSection).length + 1 }, (_, index) => <option key={index + 1} value={index + 1}>第 {index + 1} 号</option>)}</select><button className="button-primary" type="button" onClick={addStage}>Add step</button></div><p className="mt-2 text-xs text-slate-500">选择插入编号后，新步骤会自动按该阶段的顺序排列。</p></div>
    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Campaign / 推广阶段</p>{renderStageList("campaign", 0)}<div className="my-5 border-t border-surface-border" aria-hidden /><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Offer & settlement / 成交与交割</p>{renderStageList("sale", stages.filter((stage) => stage.section === "campaign").length)}
  </div>;
}
