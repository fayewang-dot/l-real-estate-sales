"use client";
import { SignaturePreview } from "./SignaturePreview";
import type { EmailSignature } from "@/lib/signature/format";

export function EmailPreviewModal({
  open,
  onClose,
  onConfirmSend,
  subject,
  sender,
  signature,
  recipients,
  body,
  sending,
  confirmLabel = "Send via Gmail",
}: {
  open: boolean;
  onClose: () => void;
  onConfirmSend?: () => void;
  subject: string;
  sender?: string;
  signature?: EmailSignature;
  recipients: string[];
  body: string;
  sending?: boolean;
  confirmLabel?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-preview-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-surface-border px-4 py-3 sm:px-5">
          <h2 id="email-preview-title" className="text-sm font-semibold text-slate-900">
            Email preview
          </h2>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
          {sender && <div><p className="text-xs font-medium uppercase text-slate-500">From</p><p className="mt-1 text-sm text-slate-800">{sender}</p></div>}
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">To</p>
            <ul className="mt-1 text-sm text-slate-800">
              {recipients.map((email) => (
                <li key={email}>{email}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Subject</p>
            <p className="mt-1 text-sm text-slate-800">{subject}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase text-slate-500">Body</p>
            <pre className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-800">
              {body}
            </pre>
            {signature ? <SignaturePreview signature={signature}/> : <p className="mt-2 text-xs text-slate-500">Select an authorized sender to preview their email signature.</p>}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-surface-border px-4 py-3 sm:flex-row sm:justify-end sm:px-5">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Back to edit
          </button>
          {onConfirmSend && (
            <button
              type="button"
              className="btn-primary"
              disabled={sending || !signature}
              onClick={onConfirmSend}
            >
              {sending ? "Sending…" : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
