"use client";
import { stripLegacySignature } from "@/lib/signature/format";

import { useEffect, useId, useState } from "react";
import type { Listing } from "@/types/listing";
import { bodyOverride, MAX_EMAIL_BODY_LENGTH } from "@/lib/workflow-email-body";

export function useWorkflowEmailBody(listing: Listing, emailKey: string, templateBody: string, onBodySaved?: (listing: Listing, emailKey: string) => void) {
  const saved = bodyOverride(listing, emailKey);
  const [value, setValue] = useState<string | null>(saved);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  useEffect(() => { setValue(saved); }, [listing.id, emailKey, saved]);
  useEffect(() => { setMessage(""); setError(false); }, [listing.id, emailKey]);
  const dirty = value !== saved;
  async function save(): Promise<boolean> {
    if (saving || !dirty) return !dirty;
    setSaving(true); setMessage(""); setError(false);
    try {
      const res = await fetch(`/api/listings/${encodeURIComponent(listing.id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailBodyKey: emailKey, emailBody: value }),
      });
      const data = await res.json();
      if (!res.ok || !data.listing) throw new Error(data.error || "Unable to save email body.");
      onBodySaved?.(data.listing, emailKey);
      setMessage("Email body saved.");
      return true;
    } catch (err) {
      setError(true); setMessage(err instanceof Error ? err.message : "Unable to save email body.");
      return false;
    } finally { setSaving(false); }
  }
  return { body: stripLegacySignature(value ?? templateBody), customized: value !== null, dirty, saving, message, error,
    edit: (text: string | null) => { setValue(text); setMessage(""); setError(false); }, save };
}

export function WorkflowEmailBodyEditor({ draft, onChange, disabled = false }: {
  draft: ReturnType<typeof useWorkflowEmailBody>; onChange: () => void; disabled?: boolean;
}) {
  const id = useId();
  return <div className="space-y-2">
    <label className="label" htmlFor={id}>Email body (from template)</label>
    <textarea id={id} className="input min-h-[220px] whitespace-pre-wrap text-sm" value={draft.body}
      maxLength={MAX_EMAIL_BODY_LENGTH} disabled={draft.saving || disabled}
      onChange={e => { draft.edit(e.target.value); onChange(); }} />
    <p className="text-xs text-slate-500">Changes apply only to this email for this property, not the original template. Any additional content is appended before the selected sender’s automatic signature.</p>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn-primary text-xs py-1.5 px-3" disabled={!draft.dirty || draft.saving || disabled} onClick={() => void draft.save()}>{draft.saving ? "Saving…" : "Save email body"}</button>
      <button type="button" className="btn-secondary text-xs py-1.5 px-3" disabled={!draft.customized || draft.saving || disabled} onClick={() => { draft.edit(null); onChange(); }}>Reset to template</button>
      {draft.dirty && <span className="text-xs text-amber-700">Unsaved changes</span>}
      {draft.message && <span role="status" className={`text-xs ${draft.error ? "text-red-700" : "text-green-700"}`}>{draft.message}</span>}
    </div>
  </div>;
}
