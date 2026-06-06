"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Listing, WorkflowStage } from "@/types/listing";
import { buildEmailDraft, placeholdersFromListing } from "@/lib/email-template";
import { createAuditEntry } from "@/lib/listing-factory";
import { listingRepo } from "@/lib/storage";
import {
  type WorkflowEmailKind,
  isValidEmail,
  loadEmailTemplate,
  parseRecipientList,
} from "@/lib/storage/email-template-storage";
import { confirmStage } from "@/lib/workflow";
import { EmailPreviewModal } from "./EmailPreviewModal";
import {
  AD_FEE_EMAIL_STAGE,
  EMAIL_PANEL_UI,
  OFFER_INSTRUCTION_EMAIL_STAGE,
} from "./email-panel-config";

export { AD_FEE_EMAIL_STAGE, OFFER_INSTRUCTION_EMAIL_STAGE };

interface GmailStatus {
  configured: boolean;
  connected: boolean;
  canSend?: boolean;
  email: string | null;
}

const STAGE_BY_KIND: Record<"ad-fee", WorkflowStage> = {
  "ad-fee": AD_FEE_EMAIL_STAGE,
};

export function EmailDraftPanel({
  listing,
  onListingUpdate,
  embedded = false,
  emailKind = "ad-fee",
}: {
  listing: Listing;
  onListingUpdate?: (listing: Listing) => void;
  embedded?: boolean;
  emailKind?: "ad-fee";
}) {
  const ui = EMAIL_PANEL_UI[emailKind];
  const workflowStage = STAGE_BY_KIND[emailKind];

  const [expanded, setExpanded] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [gmail, setGmail] = useState<GmailStatus | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{
    ok?: boolean;
    error?: string;
  } | null>(null);
  const [template, setTemplate] = useState(() => loadEmailTemplate(emailKind));
  const [additionalTo, setAdditionalTo] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"view" | "send">("view");

  const stepDone = listing.completedStages.includes(workflowStage);

  useEffect(() => {
    setTemplate(loadEmailTemplate(emailKind));
  }, [emailKind]);

  const placeholders = useMemo(
    () => placeholdersFromListing(listing),
    [listing]
  );

  const draft = useMemo(
    () => buildEmailDraft(template, placeholders),
    [template, placeholders]
  );

  const recipients = useMemo(
    () => parseRecipientList(listing.vendorEmail, additionalTo),
    [listing.vendorEmail, additionalTo]
  );

  const invalidEmails = recipients.filter((e) => !isValidEmail(e));
  const hasValidRecipients =
    recipients.length > 0 && invalidEmails.length === 0;

  const loadGmailStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/gmail/status");
      setGmail(await res.json());
    } catch {
      setGmail({ configured: false, connected: false, email: null });
    }
  }, []);

  useEffect(() => {
    loadGmailStatus();
  }, [loadGmailStatus]);

  const sendViaGmail = async () => {
    if (!reviewed || !hasValidRecipients || sending) return;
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

      const { listing: withStage } = confirmStage(listing, workflowStage);
      const updated: Listing = {
        ...withStage,
        auditTrail: [
          ...withStage.auditTrail,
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
    (gmail?.canSend ?? gmail?.connected) &&
    !sending;

  const gmailOk = gmail?.canSend ?? gmail?.connected;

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

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary text-xs py-1.5 px-3"
          disabled={!reviewed}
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
          Sent · Step {ui.stepNumber} marked complete. Check Gmail Sent folder.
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
                {stepDone ? "· Sent" : "· Not sent"}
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

        <EmailPreviewModal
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
      <EmailPreviewModal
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
