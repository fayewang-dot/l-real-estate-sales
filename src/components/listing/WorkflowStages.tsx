"use client";


import { Fragment, useEffect, useState } from "react";
import type { Listing, WorkflowStage } from "@/types/listing";
import { WORKFLOW_STAGES } from "@/types/listing";
import { confirmStage, undoStage } from "@/lib/workflow";
import { EmailDraftPanel } from "@/components/email/EmailDraftPanel";
import { STAGE_EMAIL_KIND } from "@/components/email/email-panel-config";
import { ManualWorkflowEmailPanel } from "@/components/workflow/ManualWorkflowEmailPanel";
import { manualEmailConfigsForStage } from "@/components/workflow/manual-email-config";


const CAMPAIGN_STAGE_COUNT = 5;
const CONFIG_KEY = "lre.workflow-stage-config.v1";


type ConfiguredStage = { id: string; label: string; section: "campaign" | "sale"; canonical?: WorkflowStage };
const DEFAULT_CONFIG: ConfiguredStage[] = WORKFLOW_STAGES.map((stage, index) => ({ id: stage, label: stage, section: index < CAMPAIGN_STAGE_COUNT ? "campaign" : "sale", canonical: stage }));


function StageRow({ stage, index, done, onConfirm, onUndo, onRename }: { stage: ConfiguredStage; index: number; done: boolean; onConfirm: () => void; onUndo: () => void; onRename: () => void }) {
  return <li className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between ${done ? "border-green-200 bg-green-50/50" : "border-surface-border bg-white"}`}>
    <div className="flex min-w-0 items-start gap-3"><span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${done ? "bg-green-600 text-white" : "bg-slate-100 text-slate-500"}`}>{done ? "✓" : index + 1}</span><span className={`text-sm ${done ? "text-green-900" : "text-slate-700"}`}>{stage.label}</span></div>
    <div className="flex shrink-0 gap-2 pl-9 sm:pl-0"><button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={onRename}>Edit name</button>{done ? <button type="button" className="btn-danger text-xs py-1.5 px-3" onClick={onUndo}>Undo</button> : <button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={onConfirm}>Confirm</button>}</div>
  </li>;
}


export function WorkflowStages({ listing, onUpdate }: { listing: Listing; onUpdate: (listing: Listing) => void }) {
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
