"use client";

import { useMemo, useState } from "react";
import {
  EMAIL_PLACEHOLDER_HINT,
  buildEmailDraft,
  placeholdersFromListing,
} from "@/lib/email-template";
import {
  type CustomEmailTemplate,
  createCustomTemplate,
  customTemplateToEmailTemplate,
  deleteCustomTemplate,
  emptyCustomTemplateDraft,
  loadCustomTemplates,
  updateCustomTemplate,
} from "@/lib/storage/email-template-storage";
import type { Listing } from "@/types/listing";

const SAMPLE_LISTING = {
  propertyAddress: "2709/288 Spencer Street, Melbourne VIC 3000",
  vendorName: "Jane Smith",
  buyerName: "Treasure Property Investments Pty Ltd",
  apartmentNumber: "2709",
  advertisingFee: "$2,500.00 including GST",
  depositAmount:
    "Total deposit $10,000 | Paid $0 | Balance due $10,000 | Due 24/04/2026",
  purchasePrice: "$320,000",
  commission: "2.20% including GST",
} as Listing;

function CustomTemplateEditor({
  template,
  onChange,
  onSave,
  onDelete,
  onCancel,
  saved,
}: {
  template: CustomEmailTemplate | null;
  onChange: (next: CustomEmailTemplate | null) => void;
  onSave: () => void;
  onDelete?: () => void;
  onCancel?: () => void;
  saved: boolean;
}) {
  const draft = useMemo(() => {
    if (!template) return null;
    const placeholders = placeholdersFromListing(SAMPLE_LISTING);
    return buildEmailDraft(customTemplateToEmailTemplate(template), placeholders);
  }, [template]);

  if (!template) {
    return (
      <p className="text-sm text-slate-500">
        Select a custom template to edit, or create a new one.
      </p>
    );
  }

  const set = (key: keyof CustomEmailTemplate, value: string) => {
    onChange({ ...template, [key]: value });
  };

  return (
    <div className="card max-w-3xl space-y-4">
      <p className="text-sm text-slate-600">
        Placeholders: <code className="text-xs">{EMAIL_PLACEHOLDER_HINT}</code>
      </p>

      <div>
        <label className="label">Template name</label>
        <input
          className="input"
          value={template.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </div>
      <div>
        <label className="label">Subject</label>
        <input
          className="input"
          value={template.subjectEn}
          onChange={(e) => set("subjectEn", e.target.value)}
        />
      </div>
      <div>
        <label className="label">Email body</label>
        <textarea
          className="input min-h-[280px] font-mono text-xs"
          value={template.bodyEn}
          onChange={(e) => set("bodyEn", e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={onSave}>
          {saved ? "Saved!" : "Save template"}
        </button>
        {onCancel && (
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn-danger" onClick={onDelete}>
            Delete
          </button>
        )}
      </div>

      {draft && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase text-slate-500">
            Sample preview
          </h3>
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-surface-border bg-slate-50 p-4 text-xs text-slate-800">
            {draft.preview}
          </pre>
        </div>
      )}
    </div>
  );
}

export function CustomTemplatesSection() {
  const [templates, setTemplates] = useState(() => loadCustomTemplates());
  const [selectedId, setSelectedId] = useState<string | null>(
    templates[0]?.id ?? null
  );
  const [draft, setDraft] = useState<CustomEmailTemplate | null>(null);
  const [saved, setSaved] = useState(false);
  const [creating, setCreating] = useState(false);

  const selected =
    draft ?? templates.find((t) => t.id === selectedId) ?? null;

  const refresh = () => setTemplates(loadCustomTemplates());

  const startCreate = () => {
    const empty = emptyCustomTemplateDraft();
    setCreating(true);
    setSelectedId(null);
    setDraft({
      id: "new",
      ...empty,
      createdAt: "",
      updatedAt: "",
    });
  };

  const handleSave = () => {
    if (!selected) return;
    if (creating || selected.id === "new") {
      const created = createCustomTemplate({
        name: selected.name,
        subjectEn: selected.subjectEn,
        bodyEn: selected.bodyEn,
      });
      refresh();
      setCreating(false);
      setDraft(null);
      setSelectedId(created.id);
    } else {
      updateCustomTemplate(selected.id, {
        name: selected.name,
        subjectEn: selected.subjectEn,
        bodyEn: selected.bodyEn,
      });
      refresh();
      setDraft(null);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleDelete = () => {
    if (!selected || selected.id === "new") return;
    if (!confirm(`Delete "${selected.name}"?`)) return;
    deleteCustomTemplate(selected.id);
    refresh();
    setDraft(null);
    setSelectedId(loadCustomTemplates()[0]?.id ?? null);
  };

  return (
    <section className="mt-10 border-t border-surface-border pt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Custom templates / 自定义模板
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create your own templates for copy/paste or future workflow use.
            Saved in your browser.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={startCreate}>
          + New custom template
        </button>
      </div>

      {templates.length === 0 && !creating ? (
        <p className="text-sm text-slate-500">
          No custom templates yet. Click &quot;New custom template&quot; to add
          one.
        </p>
      ) : (
        <div className="mb-4 flex flex-wrap gap-2">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                selectedId === t.id && !creating
                  ? "bg-brand-600 text-white"
                  : "border border-surface-border bg-white text-slate-600 hover:bg-slate-50"
              }`}
              onClick={() => {
                setCreating(false);
                setDraft(null);
                setSelectedId(t.id);
              }}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      <CustomTemplateEditor
        template={selected}
        onChange={setDraft}
        onSave={handleSave}
        onDelete={
          selected && selected.id !== "new" && !creating
            ? handleDelete
            : undefined
        }
        onCancel={
          creating
            ? () => {
                setCreating(false);
                setDraft(null);
                setSelectedId(templates[0]?.id ?? null);
              }
            : undefined
        }
        saved={saved}
      />
    </section>
  );
}
