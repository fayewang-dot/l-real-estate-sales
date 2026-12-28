"use client";
import type { EmailSignature } from "@/lib/signature/format";

import { stripLegacySignature } from "@/lib/signature/format";
import { useEffect, useMemo, useState } from "react";
import type { EmailTemplate, Listing, WorkflowStage } from "@/types/listing";
import { WorkflowEmailBodyEditor, useWorkflowEmailBody } from "@/components/email/WorkflowEmailBodyEditor";
import { buildEmailDraft, placeholdersFromListing } from "@/lib/email-template";
import { createAuditEntry } from "@/lib/listing-factory";
import { listingRepo } from "@/lib/storage";
import { isValidEmail } from "@/lib/storage/email-template-storage";
import { EmailPreviewModal } from "@/components/email/EmailPreviewModal";

type InlineTemplate = EmailTemplate & { updatedAt: string };

function storageKey(stageId: string) { return "lre.workflow-inline-template." + stageId; }
function defaultTemplate(label: string): InlineTemplate { return { id: "inline-" + label, name: label + " template", subjectEn: "", bodyEn: "", subjectZh: "", bodyZh: "", updatedAt: new Date().toISOString() }; }

export function InlineWorkflowTemplatePanel({ stage, listing, onListingUpdate, onEmailBodySaved }: { stage: { id: string; label: string; canonical?: WorkflowStage }; listing: Listing; onListingUpdate: (listing: Listing) => void; onEmailBodySaved?: (listing: Listing, emailKey: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [template, setTemplate] = useState<InlineTemplate>(() => defaultTemplate(stage.label));
  const [editing, setEditing] = useState(false);
  const [to, setTo] = useState(() => listing.vendorEmail || listing.buyerEmail || "");
  const [from, setFrom] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [gmail, setGmail] = useState<{ canSend?: boolean; connected?: boolean; email?: string | null; senders?: string[]; signatureVersions?: Record<string,string>; signatures?: Record<string, EmailSignature> } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"view" | "send">("view");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    try { const raw = window.localStorage.getItem(storageKey(stage.id)); if (raw) setTemplate(JSON.parse(raw) as InlineTemplate); } catch { /* keep default */ }
  }, [stage.id]);
  useEffect(() => {
    if (!expanded) return;
    fetch("/api/gmail/status", {cache:"no-store"}).then((res) => res.json()).then((status) => { setGmail(status); setFrom((current) => status.senders?.includes(current) ? current : (status.email || "")); }).catch(() => setGmail({ connected: false }));
  }, [expanded]);

  const templateEmail = useMemo(() => buildEmailDraft(template, placeholdersFromListing(listing)), [template, listing]);
  const bodyEditor = useWorkflowEmailBody(listing, "inline:" + stage.id, templateEmail.bodyPlain, onEmailBodySaved);
  const draft = { ...templateEmail, bodyPlain: stripLegacySignature(bodyEditor.body) };
  useEffect(() => { setReviewed(false); }, [draft.subject, draft.bodyPlain, to, from, cc, bcc]);
  const parse = (value: string) => value.split(/[,;\\n]+/).map((item) => item.trim()).filter(Boolean);
  const recipients = parse(to);
  const ccRecipients = parse(cc);
  const bccRecipients = parse(bcc);
  const invalid = [...recipients, ...ccRecipients, ...bccRecipients, ...(from.trim() ? [from.trim()] : [])].filter((email) => !isValidEmail(email));
  const canSend = reviewed && recipients.length > 0 && invalid.length === 0 && Boolean(gmail?.canSend ?? gmail?.connected) && Boolean(gmail?.senders?.includes(from)) && !sending && !bodyEditor.dirty && !bodyEditor.saving && Boolean(draft.subject.trim() && draft.bodyPlain.trim());

  function saveTemplate() {
    const next = { ...template, name: template.name.trim() || stage.label + " template", updatedAt: new Date().toISOString() };
    window.localStorage.setItem(storageKey(stage.id), JSON.stringify(next));
    setTemplate(next); setEditing(false); setResult("Template saved in this browser.");
  }

  async function send() {
    if (!canSend) return;
    setSending(true); setResult(null);
    try {
      const res = await fetch("/api/gmail/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: recipients, from: from.trim() || undefined, signatureVersion: gmail?.signatureVersions?.[from], cc: ccRecipients, bcc: bccRecipients, subject: draft.subject, body: draft.bodyPlain, reviewed: true }) });
      const data = await res.json();
      if (!res.ok) { setResult(data.error || "Send failed"); return; }
      const updated: Listing = { ...listing, auditTrail: [...listing.auditTrail, createAuditEntry("Workflow email sent via Gmail", stage.label + " · To " + recipients.join(", ") + " · Subject: " + draft.subject, stage.canonical)], updatedAt: new Date().toISOString() };
      await listingRepo.save(updated); onListingUpdate(updated); setResult("Sent via Gmail."); setPreviewOpen(false);
    } catch (error) { setResult(error instanceof Error ? error.message : "Send failed"); }
    finally { setSending(false); }
  }

  return <>
    <div className="ml-9 mt-2 rounded-lg border border-slate-200 bg-slate-50/70">
      <button type="button" className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm" onClick={() => setExpanded(!expanded)}>
        <span className="font-medium text-slate-700">{template.bodyEn || template.subjectEn ? template.name : "Add email template"}</span>
        <span className="text-xs text-slate-500">{expanded ? "Hide ▲" : "Open ▼"}</span>
      </button>
      {expanded && <div className="space-y-3 border-t border-slate-200 px-3 pb-3 pt-3">
        <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={() => setEditing(!editing)}>{editing ? "Close editor" : "Edit template here"}</button><button type="button" className="btn-primary text-xs py-1.5 px-3" onClick={saveTemplate}>Save template</button></div>
        {editing && <div className="space-y-2 rounded-lg border border-surface-border bg-white p-3"><input className="input text-sm" placeholder="Template name" value={template.name} onChange={(event) => setTemplate({ ...template, name: event.target.value })} /><input className="input text-sm" placeholder="Subject" value={template.subjectEn} onChange={(event) => setTemplate({ ...template, subjectEn: event.target.value })} /><textarea className="input min-h-[150px] text-sm" placeholder="Email body" value={template.bodyEn} onChange={(event) => setTemplate({ ...template, bodyEn: event.target.value })} /></div>}
        <div><label className="label">From</label><select className="input text-sm" value={from} onChange={(event) => { setFrom(event.target.value); setReviewed(false); }}><option value="">Select authorized sender</option>{(gmail?.senders ?? []).map(email => <option key={email} value={email}>{email}</option>)}</select><label className="label mt-2">To</label><input className="input text-sm" placeholder="recipient@example.com" value={to} onChange={(event) => setTo(event.target.value)} /><label className="label mt-2">CC</label><input className="input text-sm" placeholder="cc@example.com" value={cc} onChange={(event) => setCc(event.target.value)} /><label className="label mt-2">BCC</label><input className="input text-sm" placeholder="bcc@example.com" value={bcc} onChange={(event) => setBcc(event.target.value)} />{invalid.length > 0 && <p className="mt-1 text-xs text-red-600">Invalid: {invalid.join(", ")}</p>}</div>
        <div><label className="label">Preview</label><p className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm">{draft.subject || "Subject not set"}</p></div>
        <WorkflowEmailBodyEditor draft={bodyEditor} onChange={() => setReviewed(false)} disabled={sending} />
        <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary text-xs py-1.5 px-3" disabled={sending} onClick={() => { setPreviewMode("view"); setPreviewOpen(true); }}>Preview</button><button type="button" className="btn-primary text-xs py-1.5 px-3" disabled={!canSend} onClick={() => { setPreviewMode("send"); setPreviewOpen(true); }}>Send via Gmail</button></div>
        <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-700"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /><span>I have reviewed this email before sending</span></label>
        {gmail && !(gmail.canSend ?? gmail.connected) && <p className="text-xs text-red-600">Connect Gmail in Settings before sending.</p>}{result && <p className="text-xs text-green-700">{result}</p>}
      </div>}
    </div>
    <EmailPreviewModal sender={from} signature={gmail?.signatures?.[from]} open={previewOpen} onClose={() => setPreviewOpen(false)} onConfirmSend={previewMode === "send" ? send : undefined} subject={draft.subject} recipients={recipients} body={draft.bodyPlain} sending={sending} confirmLabel="Confirm & send via Gmail" />
  </>;
}
