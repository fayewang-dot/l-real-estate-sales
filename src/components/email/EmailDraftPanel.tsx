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
  type WorkflowEmailKind,
  isValidEmail,
  loadEmailTemplate,
  parseRecipientList,
  saveEmailTemplate,
} from "@/lib/storage/email-template-storage";
import { EmailPreviewModal } from "./EmailPreviewModal";
import {
  AD_FEE_EMAIL_STAGE,
  EMAIL_PANEL_UI,
  OFFER_INSTRUCTION_EMAIL_STAGE,
} from "./email-panel-config";

export { AD_FEE_EMAIL_STAGE, OFFER_INSTRUCTION_EMAIL_STAGE };

interface GmailStatus {
  senders?: string[]; signatureVersions?: Record<string,string>; signatures?: Record<string, EmailSignature>;
  configured: boolean;
  connected: boolean;
  canSend?: boolean;
  email: string | null;
}

export function EmailDraftPanel({
  listing,
  onListingUpdate,
  onEmailBodySaved,
  embedded = false,
  emailKind = "ad-fee",
}: {
  listing: Listing;
  onListingUpdate?: (listing: Listing) => void;
  onEmailBodySaved?: (listing: Listing, emailKey: string) => void;
  embedded?: boolean;
  emailKind?: "ad-fee";
}) {
  const ui = EMAIL_PANEL_UI[emailKind];

  const [expanded, setExpanded] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [gmail, setGmail] = useState<GmailStatus | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{
    ok?: boolean;
    error?: string;
  } | null>(null);
  const [template, setTemplate] = useState(() => loadEmailTemplate(emailKind));
  const [additionalContent, setAdditionalContent] = useState(
    () => listing.workflowEmailAdditionalContent?.[emailKind] ?? ""
  );
  const [additionalTo, setAdditionalTo] = useState("");
  const [from, setFrom] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [templateDraft, setTemplateDraft] = useState<EmailTemplate>(() => loadEmailTemplate(emailKind));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"view" | "send">("view");

  const emailSent = listing.auditTrail.some(
    (entry) =>
      entry.action === "Email sent via Gmail" &&
      entry.details?.includes(ui.templatesHint)
  );

  useEffect(() => {
    setTemplate(loadEmailTemplate(emailKind));
  }, [emailKind]);

  useEffect(() => {
    setAdditionalContent(listing.workflowEmailAdditionalContent?.[emailKind] ?? "");
  }, [listing.workflowEmailAdditionalContent, emailKind]);

  const placeholders = useMemo(
    () => placeholdersFromListing(listing),
    [listing]
  );

  const templateEmail = useMemo(() => buildEmailDraft(template, placeholders), [template, placeholders]);
  const bodyEditor = useWorkflowEmailBody(listing, emailKind, templateEmail.bodyPlain, onEmailBodySaved);
  const draft = { ...templateEmail, bodyPlain: composeEmailBody(templateEmail.bodyPlain, bodyEditor.body, additionalContent) };
  useEffect(() => { setReviewed(false); }, [draft.subject, draft.bodyPlain, additionalTo, listing.vendorEmail, from, cc, bcc]);


  const recipients = useMemo(
    () => parseRecipientList(listing.vendorEmail, additionalTo),
    [listing.vendorEmail, additionalTo]
  );

  const ccRecipients = parseRecipientList("", cc);
  const bccRecipients = parseRecipientList("", bcc);
  const invalidEmails = [...recipients, ...ccRecipients, ...bccRecipients].filter((e) => !isValidEmail(e));
  const hasValidRecipients =
    recipients.length > 0 && invalidEmails.length === 0;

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

  const sendViaGmail = async () => {
    if (!reviewed || !hasValidRecipients || sending || bodyEditor.dirty || bodyEditor.saving || !gmail?.senders?.includes(from) || !draft.subject.trim() || !draft.bodyPlain.trim()) return;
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
        setSendResult({ error: data.error ?? "Send failed" });
        return;
      }

      setSendResult({ ok: true });
      setPreviewOpen(false);

      const updated: Listing = {
        ...listing,
        workflowEmailAdditionalContent: {
          ...(listing.workflowEmailAdditionalContent ?? {}),
          [emailKind]: additionalContent,
        },
        auditTrail: [
          ...listing.auditTrail,
          createAuditEntry(
            "Email sent via Gmail",
            `${ui.templatesHint} · To ${recipients.join(", ")} · Subject: ${draft.subject}`
          ),
        ],
        updatedAt: new Date().toISOString(),
      };
      await listingRepo.save(updated);
      onListingUpdate?.(updated);
    } catch (err) {
      setSendResult({
        error: err instanceof Error ? err.message : "Send failed",
      });
    } finally {
      setSending(false);
    }
  };

  const canSendEmail =
    reviewed &&
    hasValidRecipients &&
    (gmail?.canSend ?? gmail?.connected) && Boolean(gmail?.senders?.includes(from)) &&
    !sending && !bodyEditor.dirty && !bodyEditor.saving && Boolean(draft.subject.trim() && draft.bodyPlain.trim());

  const gmailOk = gmail?.canSend ?? gmail?.connected;

  const saveInlineTemplate = () => {
    const next = { ...templateDraft, name: templateDraft.name.trim() || template.name };
    saveEmailTemplate(next, emailKind);
    setTemplate(next);
    setEditingTemplate(false);
  };

  const saveAdditionalContent = async () => {
    const updated: Listing = {
      ...listing,
      workflowEmailAdditionalContent: {
        ...(listing.workflowEmailAdditionalContent ?? {}),
        [emailKind]: additionalContent,
      },
      updatedAt: new Date().toISOString(),
    };
    await listingRepo.save(updated);
    onListingUpdate?.(updated);
  };

  const panelBody = (
    <div className={embedded ? "space-y-3 pt-2" : "space-y-4"}>
      {gmail && !gmailOk && (
        <p className="text-xs text-red-600">
          <Link href="/settings/gmail" className="underline">
            Connect Gmail
          </Link>{" "}
          to send
        </p>
      )}

      <div>
        <label className="label">Additional recipients</label>
        <input
          className="input text-sm"
          placeholder="email1@example.com, email2@example.com"
          value={additionalTo}
          onChange={(e) => setAdditionalTo(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500 truncate">
          To: {listing.vendorEmail || "—"}
          {additionalTo.trim() ? `, ${additionalTo.replace(/\n/g, ", ")}` : ""}
        </p>
        {invalidEmails.length > 0 && (
          <p className="mt-1 text-xs text-red-600">
            Invalid: {invalidEmails.join(", ")}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-surface-border bg-white p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="label mb-0">Template</label>
          <button type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={() => { setTemplateDraft(template); setEditingTemplate(!editingTemplate); }}>{editingTemplate ? "Close editor" : "Edit template here"}</button>
        </div>
        {editingTemplate ? (
          <div className="space-y-2">
            <input className="input text-sm" placeholder="Template name" value={templateDraft.name} onChange={(e) => setTemplateDraft({ ...templateDraft, name: e.target.value })} />
            <input className="input text-sm" placeholder="Subject" value={templateDraft.subjectEn} onChange={(e) => setTemplateDraft({ ...templateDraft, subjectEn: e.target.value })} />
            <textarea className="input min-h-[150px] text-sm" placeholder="Email body" value={templateDraft.bodyEn} onChange={(e) => setTemplateDraft({ ...templateDraft, bodyEn: e.target.value })} />
            <button type="button" className="btn-primary text-xs py-1.5 px-3" onClick={saveInlineTemplate}>Save template</button>
          </div>
        ) : <p className="text-xs text-slate-600">{template.name} · You can edit and save this template without leaving Workflow.</p>}
      </div>

      <div>
        <label className="label">From</label>
        <select className="input text-sm" value={from} onChange={(e) => { setFrom(e.target.value); setReviewed(false); }}><option value="">Select authorized sender</option>{(gmail?.senders ?? []).map(email => <option key={email} value={email}>{email}</option>)}</select>
        <label className="label mt-2">CC</label>
        <input className="input text-sm" placeholder="cc@example.com, another@example.com" value={cc} onChange={(e) => setCc(e.target.value)} />
        <label className="label mt-2">BCC</label>
        <input className="input text-sm" placeholder="bcc@example.com" value={bcc} onChange={(e) => setBcc(e.target.value)} />
      </div>

      <WorkflowEmailBodyEditor draft={bodyEditor} onChange={() => setReviewed(false)} disabled={sending} />
      <div>
        <label className="label">Additional content for this email (optional)</label>
        <textarea
          className="input min-h-[90px] text-sm"
          placeholder="Type any extra instructions or context for this email. It will be added to the preview and sent email only."
          value={additionalContent}
          onChange={(e) => setAdditionalContent(e.target.value)}
        />
        <button
          type="button"
          className="btn-secondary mt-2 text-xs py-1.5 px-3"
          onClick={saveAdditionalContent}
        >
          Save extra content
        </button>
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
        <Link
          href={`/templates?tab=${emailKind}`}
          className="btn-ghost text-xs py-1.5 px-3"
        >
          Edit template
        </Link>
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-700">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 rounded border-slate-300"
          checked={reviewed}
          onChange={(e) => setReviewed(e.target.checked)}
        />
        <span>I have reviewed this email before sending</span>
      </label>

      {sendResult?.ok && (
        <p className="text-xs text-green-700">
          Sent via Gmail. Use Confirm above when this workflow step is complete.
        </p>
      )}
      {sendResult?.error && (
        <p className="text-xs text-red-700">{sendResult.error}</p>
      )}
    </div>
  );

  if (embedded) {
    return (
      <>
        <div className="ml-9 mt-2 rounded-lg border border-brand-200 bg-brand-50/40">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm"
            onClick={() => setExpanded(!expanded)}
          >
            <span className="font-medium text-slate-800">
              {ui.collapseLabel}
              <span className="ml-2 font-normal text-slate-500">
                {emailSent ? "· Sent" : "· Not sent"}
              </span>
            </span>
            <span className="text-xs text-slate-500">
              {expanded ? "Hide ▲" : "Expand ▼"}
            </span>
          </button>
          {expanded && (
            <div className="border-t border-brand-200 px-3 pb-3">
              {panelBody}
            </div>
          )}
        </div>

        <EmailPreviewModal sender={from} signature={gmail?.signatures?.[from]}
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          onConfirmSend={previewMode === "send" ? sendViaGmail : undefined}
          subject={draft.subject}
          recipients={recipients}
          body={draft.bodyPlain}
          sending={sending}
          confirmLabel="Confirm & send via Gmail"
        />
      </>
    );
  }

  return (
    <>
      <div className="card">
        <h2 className="mb-4 text-sm font-semibold text-slate-900">
          {ui.collapseLabel}
        </h2>
        {panelBody}
      </div>
      <EmailPreviewModal sender={from} signature={gmail?.signatures?.[from]}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        onConfirmSend={previewMode === "send" ? sendViaGmail : undefined}
        subject={draft.subject}
        recipients={recipients}
        body={draft.bodyPlain}
        sending={sending}
        confirmLabel="Confirm & send via Gmail"
      />
    </>
  );
}
