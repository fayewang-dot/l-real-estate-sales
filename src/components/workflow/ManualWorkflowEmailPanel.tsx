"use client";
import type { EmailSignature } from "@/lib/signature/format";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EmailTemplate, Listing } from "@/types/listing";
import { WorkflowEmailBodyEditor, useWorkflowEmailBody } from "@/components/email/WorkflowEmailBodyEditor";
import { composeEmailBody } from "@/lib/workflow-email-body";
import { buildEmailDraft, placeholdersFromListing } from "@/lib/email-template";
import { createAuditEntry } from "@/lib/listing-factory";
import { listingRepo } from "@/lib/storage";
import {
  isValidEmail,
  loadEmailTemplate,
  saveEmailTemplate,
} from "@/lib/storage/email-template-storage";
import { EmailPreviewModal } from "@/components/email/EmailPreviewModal";
import type { ManualEmailStageConfig } from "./manual-email-config";
import { prefillSentTo } from "./manual-email-config";

interface GmailStatus {
  senders?: string[]; signatureVersions?: Record<string,string>; signatures?: Record<string, EmailSignature>;
  configured: boolean;
  connected: boolean;
  canSend?: boolean;
  email: string | null;
}

export function ManualWorkflowEmailPanel({
  listing,
  config,
  onListingUpdate,
  onEmailBodySaved,
}: {
  listing: Listing;
  config: ManualEmailStageConfig;
  onListingUpdate: (listing: Listing) => void;
  onEmailBodySaved?: (listing: Listing, emailKey: string) => void;
}) {
  const {
    fields,
    workflowStage,
    kind,
    collapseLabel,
    stepNumber,
    templatesHint,
    auditAction,
    recipientPrefill,
    attachmentHint,
  } = config;

  const [expanded, setExpanded] = useState(false);
  const [sentTo, setSentTo] = useState(() => prefillSentTo(listing, config));
  const [sentAt, setSentAt] = useState(
    () =>
      String(listing[fields.sentAt] ?? "")
  );
  const [notes, setNotes] = useState(() => String(listing[fields.notes] ?? ""));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [gmail, setGmail] = useState<GmailStatus | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{
    ok?: boolean;
    error?: string;
    hint?: string;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"view" | "send">("view");
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [template, setTemplate] = useState(() => loadEmailTemplate(kind));
  const [from, setFrom] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [templateDraft, setTemplateDraft] = useState<EmailTemplate>(() => loadEmailTemplate(kind));
  const [additionalContent, setAdditionalContent] = useState(
    () => listing.workflowEmailAdditionalContent?.[kind] ?? ""
  );

  const emailSent = Boolean(String(listing[fields.sentAt] ?? "").trim());

  const placeholders = useMemo(
    () => placeholdersFromListing(listing),
    [listing]
  );

  const templateEmail = useMemo(() => buildEmailDraft(template, placeholders), [template, placeholders]);
  const bodyEditor = useWorkflowEmailBody(listing, kind, templateEmail.bodyPlain, onEmailBodySaved);
  const draft = { ...templateEmail, bodyPlain: composeEmailBody(templateEmail.bodyPlain, bodyEditor.body, additionalContent) };
  useEffect(() => { setReviewed(false); }, [draft.subject, draft.bodyPlain, sentTo, from, cc, bcc]);


  const recipients = useMemo(
    () =>
      sentTo
        .split(/[,;\n]+/)
        .map((e) => e.trim())
        .filter(Boolean),
    [sentTo]
  );

  const ccRecipients = cc.split(/[,;\n]+/).map((e) => e.trim()).filter(Boolean);
  const bccRecipients = bcc.split(/[,;\n]+/).map((e) => e.trim()).filter(Boolean);
  const invalidEmails = [...recipients, ...ccRecipients, ...bccRecipients].filter((e) => !isValidEmail(e));
  const hasValidRecipients =
    recipients.length > 0 && invalidEmails.length === 0;

  const savedRecipient = prefillSentTo(listing, config);
  const savedSentAt = String(listing[fields.sentAt] ?? "");
  const savedNotes = String(listing[fields.notes] ?? "");
  const savedAdditional = listing.workflowEmailAdditionalContent?.[kind] ?? "";
  useEffect(() => { setSentTo(savedRecipient); }, [listing.id, kind, savedRecipient]);
  useEffect(() => { setSentAt(savedSentAt); }, [listing.id, kind, savedSentAt]);
  useEffect(() => { setNotes(savedNotes); }, [listing.id, kind, savedNotes]);
  useEffect(() => { setAdditionalContent(savedAdditional); }, [listing.id, kind, savedAdditional]);

  useEffect(() => {
    if (expanded) setTemplate(loadEmailTemplate(kind));
  }, [expanded, listing.updatedAt, kind]);

  const loadGmailStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/gmail/status", {cache:"no-store"});
      const status = await res.json();
      setGmail(status);
      setFrom((current) => status.senders?.includes(current) ? current : (status.email || ""));
    } catch {
      setGmail({ configured: false, connected: false, email: null });
    }
  }, []);

  useEffect(() => {
    loadGmailStatus();
  }, [loadGmailStatus]);

  const patchFields = (
    base: Listing,
    overrides?: { sentTo?: string; sentAt?: string; notes?: string }
  ): Listing => ({
    ...base,
    [fields.sentTo]: overrides?.sentTo ?? sentTo.trim(),
    [fields.sentAt]: overrides?.sentAt ?? sentAt,
    [fields.notes]: overrides?.notes ?? notes.trim(),
    workflowEmailAdditionalContent: {
      ...(base.workflowEmailAdditionalContent ?? {}),
      [kind]: additionalContent,
    },
  });

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyHint(`${label} copied`);
      setTimeout(() => setCopyHint(null), 2000);
    } catch {
      setCopyHint("Copy failed — select text manually");
    }
  };

  const sendViaGmail = async () => {
    if (!reviewed || !hasValidRecipients || sending || bodyEditor.dirty || bodyEditor.saving || !gmail?.senders?.includes(from) || !draft.subject.trim() || !draft.bodyPlain.trim()) return;

    if (!draft.subject.trim() || !draft.bodyPlain.trim()) {
      setSendResult({
        error:
          "Subject or body is empty. Open Edit template or reset at /templates?tab=" +
          kind,
      });
      return;
    }

    setSending(true);
    setSendResult(null);

    try {
      const res = await fetch("/api/gmail/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: recipients,
          subject: draft.subject,
          body: draft.bodyPlain,
          from: from.trim() || undefined, signatureVersion: gmail?.signatureVersions?.[from],
          cc: ccRecipients,
          bcc: bccRecipients,
          reviewed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSendResult({
          error: data.error ?? "Send failed",
          hint: data.hint,
        });
        return;
      }

      setSendResult({ ok: true });
      setPreviewOpen(false);

      const updated: Listing = {
        ...patchFields(listing, {
          sentTo: recipients.join(", "),
          sentAt: new Date().toISOString().slice(0, 10),
        }),
        auditTrail: [
          ...listing.auditTrail,
          createAuditEntry(
            auditAction,
            `${templatesHint} · To ${recipients.join(", ")} · Subject: ${draft.subject}`,
            workflowStage
          ),
        ],
        updatedAt: new Date().toISOString(),
      };
      await listingRepo.save(updated);
      onListingUpdate(updated);
    } catch (err) {
      setSendResult({
        error: err instanceof Error ? err.message : "Send failed",
      });
    } finally {
      setSending(false);
    }
  };

  const saveInlineTemplate = () => {
    const next = { ...templateDraft, name: templateDraft.name.trim() || template.name };
    saveEmailTemplate(next, kind);
    setTemplate(next);
    setEditingTemplate(false);
  };

  const saveDraft = async () => {
    if (saving || bodyEditor.saving) return;
    setSaving(true); setSaved(false); setSendResult(null);
    try {
      if (!await bodyEditor.save()) return;
      const latest = await listingRepo.getById(listing.id);
      if (!latest) throw new Error("Listing no longer exists");
      const updated: Listing = { ...patchFields(latest), updatedAt: new Date().toISOString() };
      await listingRepo.save(updated);
      onListingUpdate(updated);
      setSaved(true);
    } catch (err) { setSendResult({ error: err instanceof Error ? err.message : "Draft save failed" }); }
    finally { setSaving(false); }
  };

  const canSendEmail =
    reviewed &&
    hasValidRecipients &&
    (gmail?.canSend ?? gmail?.connected) && Boolean(gmail?.senders?.includes(from)) &&
    !sending && !bodyEditor.dirty && !bodyEditor.saving &&
    Boolean(draft.subject.trim() && draft.bodyPlain.trim());

  const gmailOk = gmail?.canSend ?? gmail?.connected;

  const sendToLabel =
    recipientPrefill === "none"
      ? "Send to (you fill in)"
      : recipientPrefill === "vendor"
        ? "Send to (vendor email — edit if needed)"
        : "Send to (buyer email — edit if needed)";

  return (
    <>
      <div className="ml-9 mt-2 rounded-lg border border-brand-200 bg-brand-50/40">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
          onClick={() => setExpanded(!expanded)}
        >
          <span className="font-medium text-slate-800">
            {collapseLabel}
            <span className="ml-2 font-normal text-slate-500">
              {emailSent ? "· Sent" : "· Not sent"}
            </span>
          </span>
          <span className="text-xs text-slate-500">
            {expanded ? "Hide ▲" : "Expand ▼"}
          </span>
        </button>
        {expanded && (
          <div className="space-y-3 border-t border-brand-200 px-3 pb-3 pt-2">
            {gmail && !gmailOk && (
              <p className="text-xs text-red-600">
                <Link href="/settings/gmail" className="underline">
                  Connect Gmail
                </Link>{" "}
                to send
              </p>
            )}

            {attachmentHint && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                {attachmentHint}
              </p>
            )}

            <div>
              <label className="label">{sendToLabel}</label>
              <input
                className="input text-sm"
                placeholder="email1@example.com, email2@example.com"
                value={sentTo}
                onChange={(e) => setSentTo(e.target.value)}
              />
              {invalidEmails.length > 0 && (
                <p className="mt-1 text-xs text-red-600">
                  Invalid: {invalidEmails.join(", ")}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-surface-border bg-white p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><label className="label mb-0">Template</label><button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={() => { setTemplateDraft(template); setEditingTemplate(!editingTemplate); }}>{editingTemplate ? "Close editor" : "Edit template here"}</button></div>
              {editingTemplate ? <div className="space-y-2"><input className="input text-sm" placeholder="Template name" value={templateDraft.name} onChange={(e) => setTemplateDraft({ ...templateDraft, name: e.target.value })} /><input className="input text-sm" placeholder="Subject" value={templateDraft.subjectEn} onChange={(e) => setTemplateDraft({ ...templateDraft, subjectEn: e.target.value })} /><textarea className="input min-h-[150px] text-sm" placeholder="Email body" value={templateDraft.bodyEn} onChange={(e) => setTemplateDraft({ ...templateDraft, bodyEn: e.target.value })} /><button type="button" className="btn-primary text-xs py-1.5 px-3" onClick={saveInlineTemplate}>Save template</button></div> : <p className="text-xs text-slate-600">{template.name} · You can edit and save this template without leaving Workflow.</p>}
            </div>

            <div>
              <label className="label">From</label>
              <select className="input text-sm" value={from} onChange={(e) => { setFrom(e.target.value); setReviewed(false); }}><option value="">Select authorized sender</option>{(gmail?.senders ?? []).map(email => <option key={email} value={email}>{email}</option>)}</select>
              <label className="label mt-2">CC</label>
              <input className="input text-sm" placeholder="cc@example.com, another@example.com" value={cc} onChange={(e) => setCc(e.target.value)} />
              <label className="label mt-2">BCC</label>
              <input className="input text-sm" placeholder="bcc@example.com" value={bcc} onChange={(e) => setBcc(e.target.value)} />
            </div>

            <div>
              <label className="label">Subject (from template)</label>
              <p className="rounded-lg border border-surface-border bg-white px-3 py-2 text-sm text-slate-800">
                {draft.subject}
              </p>
            </div>

            <WorkflowEmailBodyEditor draft={bodyEditor} onChange={() => setReviewed(false)} disabled={sending} />

            <div>
              <label className="label">Additional content for this email (optional)</label>
              <textarea
                className="input min-h-[90px] text-sm"
                placeholder="Type extra instructions or context for this email before previewing or sending."
                value={additionalContent}
                onChange={(e) => setAdditionalContent(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary text-xs py-1.5 px-3"
                disabled={sending}
                onClick={() => {
                  setPreviewMode("view");
                  setPreviewOpen(true);
                }}
              >
                Preview
              </button>
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-3"
                disabled={!canSendEmail}
                onClick={() => {
                  setPreviewMode("send");
                  setPreviewOpen(true);
                }}
              >
                Send via Gmail
              </button>
              <button
                type="button"
                className="btn-secondary text-xs py-1.5 px-3"
                onClick={() => copyText("Email body", draft.bodyPlain)}
              >
                Copy body
              </button>
              <Link
                href={`/templates?tab=${kind}`}
                className="btn-ghost text-xs py-1.5 px-3"
              >
                Edit template
              </Link>
            </div>

            {copyHint && (
              <p className="text-xs text-green-700">{copyHint}</p>
            )}

            <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
                checked={reviewed}
                onChange={(e) => setReviewed(e.target.checked)}
              />
              <span>I have reviewed this email before sending</span>
            </label>

            <div>
              <label className="label">Sent date (record)</label>
              <input
                type="date"
                className="input text-sm"
                value={sentAt}
                onChange={(e) => setSentAt(e.target.value)}
              />
            </div>

            <div>
              <label className="label">Notes (optional)</label>
              <textarea
                className="input min-h-[60px] text-sm"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary text-xs py-1.5 px-3"
                disabled={saving || bodyEditor.saving || sending}
                onClick={saveDraft}
              >
                Save draft
              </button>
            </div>

            {sendResult?.ok && (
              <p className="text-xs text-green-700">
                Sent via Gmail. Use Confirm above when this workflow step is
                complete.
              </p>
            )}
            {sendResult?.error && (
              <p className="text-xs text-red-700">
                {sendResult.error}
                {sendResult.hint ? (
                  <span className="mt-1 block whitespace-pre-wrap text-red-600">
                    {sendResult.hint}
                  </span>
                ) : null}
              </p>
            )}
            {saved && !sendResult?.ok && (
              <p className="text-xs text-green-700">Draft saved.</p>
            )}
          </div>
        )}
      </div>

      <EmailPreviewModal sender={from} signature={gmail?.signatures?.[from]}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        onConfirmSend={previewMode === "send" ? sendViaGmail : undefined}
        subject={draft.subject}
        recipients={
          recipients.length > 0
            ? recipients
            : ["(enter recipient emails above)"]
        }
        body={draft.bodyPlain}
        sending={sending}
        confirmLabel="Confirm & send via Gmail"
      />
    </>
  );
}
