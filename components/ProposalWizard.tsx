"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PrestigePresentation } from "@/components/PrestigePresentation";
import type { PresentationData } from "@/lib/types";
import { CopyShareLink } from "@/components/CopyShareLink";
import { PrestigeComparablePicker } from "@/components/PrestigeComparablePicker";
import { LanguageProvider, useLanguage } from "@/components/LanguageProvider";
import { defaultPropertyInput } from "@/lib/defaults";
import type { ProposalLanguage } from "@/lib/types";
import { clientShareUrl } from "@/lib/share-url";
import { parseAudInput } from "@/lib/format";
import type {
  ComparableRow,
  GeneratedContent,
  PropertyInput,
  Proposal,
} from "@/lib/types";

type Step = "form" | "generating" | "preview" | "published";

const PROPERTY_TYPES = [
  "Apartment",
  "Townhouse",
  "House",
  "Penthouse",
  "Terrace",
  "Villa",
];

const MELBOURNE_SUBURBS = [
  "Toorak",
  "South Yarra",
  "Brighton",
  "Albert Park",
  "Malvern",
  "Armadale",
  "Kew",
  "Camberwell",
  "St Kilda",
  "Fitzroy",
  "Richmond",
  "Docklands",
];

function emptyComparable(): ComparableRow {
  return {
    address: "",
    sale_price: "",
    sold_date: "",
    days_on_market: 0,
    beds: 3,
    notes: "",
  };
}

export function ProposalWizard() {
  const router = useRouter();
  const { translate, setProposalLanguage } = useLanguage();
  const [step, setStep] = useState<Step>("form");
  const [form, setForm] = useState<PropertyInput>(defaultPropertyInput());
  const [proposalId, setProposalId] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedContent | null>(null);
  const [published, setPublished] = useState<Proposal | null>(null);
  const [previewData, setPreviewData] = useState<PresentationData | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateField<K extends keyof PropertyInput>(
    key: K,
    value: PropertyInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function updateComparable(index: number, patch: Partial<ComparableRow>) {
    setForm((prev) => ({
      ...prev,
      comparables: prev.comparables.map((row, i) =>
        i === index ? { ...row, ...patch } : row
      ),
    }));
  }

  async function handleGenerate() {
    setError(null);
    if (!form.property_address.trim() || !form.owner_name.trim()) {
      setError("Vendor name and property address are required.");
      return;
    }

    setStep("generating");

    try {
      let id = proposalId;
      if (!id) {
        const saveRes = await fetch("/api/proposals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const saveData = await saveRes.json();
        if (!saveRes.ok) throw new Error(saveData.error ?? "Save failed");
        id = saveData.proposal.id as string;
        setProposalId(id);
      }

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId: id, property: form }),
      });
      const genData = await genRes.json();
      if (!genRes.ok) throw new Error(genData.error ?? "Generation failed");

      setGenerated(genData.generated as GeneratedContent);
      const presRes = await fetch(`/api/presentation/${id}`);
      const presData = await presRes.json();
      if (presRes.ok) setPreviewData(presData.data as PresentationData);
      setStep("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setStep("form");
    }
  }

  async function handlePublish() {
    if (!proposalId) return;
    setError(null);

    const saveRes = await fetch(`/api/proposals/${proposalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ property: form }),
    });
    if (!saveRes.ok) {
      const saveData = await saveRes.json();
      setError(saveData.error ?? "Failed to save before publish");
      return;
    }

    const res = await fetch(`/api/proposals/${proposalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "publish" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Publish failed");
      return;
    }

    setPublished(data.proposal as Proposal);
    setStep("published");
  }

  if (step === "published" && published) {
    const url = clientShareUrl(published.slug);
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
          Proposal published
        </p>
        <h2 className="font-display mt-4 text-3xl font-light text-ink">
          Share with your vendor
        </h2>
        <p className="mt-4 text-sm text-ink-muted">
          Your Melbourne listing proposal is live. Copy the link or open the vendor view.
        </p>
        <p className="mt-6 break-all rounded-sm border border-[var(--line)] bg-white/60 px-4 py-3 text-sm text-ink">
          {url}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <CopyShareLink url={url} />
          <Link
            href={`/p/${published.slug}`}
            className="rounded-sm bg-charcoal px-5 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-ink"
          >
            Open proposal
          </Link>
        </div>
        <button
          type="button"
          onClick={() => router.push("/create")}
          className="mt-10 text-sm text-ink-muted underline-offset-4 hover:underline"
        >
          Create another proposal
        </button>
      </div>
    );
  }

  if (step === "preview" && previewData) {
    return (
      <div>
        <div className="no-print border-b border-[var(--line)] bg-cream-dark/40 px-6 py-4">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-ink-muted">
                AI draft ready
              </p>
              <p className="text-sm text-ink">
                Review below, then publish for a shareable vendor link.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="rounded-sm border border-[var(--line)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted hover:border-ink/30"
              >
                Edit details
              </button>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                className="rounded-sm border border-gold/50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold hover:bg-gold/10"
              >
                Regenerate
              </button>
              <button
                type="button"
                onClick={() => void handlePublish()}
                className="rounded-sm bg-charcoal px-5 py-2 text-xs font-semibold uppercase tracking-wider text-cream hover:bg-ink"
              >
                Publish & share
              </button>
            </div>
          </div>
          {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
        </div>
        <LanguageProvider defaultProposalLanguage={form.proposal_language}>
          <PrestigePresentation data={previewData} showToolbar={false} />
        </LanguageProvider>
      </div>
    );
  }

  if (step === "generating") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center px-6">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-gold/30 border-t-gold" />
        <p className="font-display mt-8 text-2xl font-light text-ink">
          Crafting your proposal
        </p>
        <p className="mt-2 max-w-md text-center text-sm text-ink-muted">
          Claude is writing Melbourne-market copy tailored to {form.suburb}…
        </p>
      </div>
    );
  }

  return (
    <form
      className="mx-auto max-w-3xl space-y-10 px-6 pb-20 pt-10"
      onSubmit={(e) => {
        e.preventDefault();
        void handleGenerate();
      }}
    >
      <div>
        <h1 className="font-display text-4xl font-light text-ink">
          Property details
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Enter vendor and listing information. AI will draft a prestige Melbourne proposal.
        </p>
      </div>

      {error ? (
        <p className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <FormSection title="Vendor">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Vendor name"
            value={form.owner_name}
            onChange={(v) => updateField("owner_name", v)}
            required
          />
          <Field
            label="Vendor email"
            type="email"
            value={form.owner_email}
            onChange={(v) => updateField("owner_email", v)}
          />
        </div>
      </FormSection>

      <FormSection title="Property">
        <Field
          label="Street address"
          value={form.property_address}
          onChange={(v) => updateField("property_address", v)}
          required
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block sm:col-span-1">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
              Suburb
            </span>
            <input
              list="melbourne-suburbs"
              value={form.suburb}
              onChange={(e) => updateField("suburb", e.target.value)}
              className={inputClass}
              required
            />
            <datalist id="melbourne-suburbs">
              {MELBOURNE_SUBURBS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <Field
            label="Postcode"
            value={form.postcode}
            onChange={(v) => updateField("postcode", v)}
          />
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
              Property type
            </span>
            <select
              value={form.property_type}
              onChange={(e) => updateField("property_type", e.target.value)}
              className={inputClass}
            >
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <NumberField label="Beds" value={form.beds} onChange={(v) => updateField("beds", v)} />
          <NumberField label="Baths" value={form.baths} onChange={(v) => updateField("baths", v)} />
          <NumberField
            label="Cars"
            value={form.car_spaces}
            onChange={(v) => updateField("car_spaces", v)}
          />
          <Field
            label="Land (sqm)"
            value={form.land_size_sqm}
            onChange={(v) => updateField("land_size_sqm", v)}
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <MoneyField
            label="Guide low (AUD)"
            value={form.estimate_low}
            onChange={(v) => updateField("estimate_low", v)}
          />
          <MoneyField
            label="Guide high (AUD)"
            value={form.estimate_high}
            onChange={(v) => updateField("estimate_high", v)}
          />
        </div>
        <Field
          label="Hero image URL (optional)"
          value={form.hero_image_url}
          onChange={(v) => updateField("hero_image_url", v)}
          placeholder="https://..."
        />
        <label className="mt-4 block">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
            Standout features
          </span>
          <textarea
            value={form.special_features}
            onChange={(e) => updateField("special_features", e.target.value)}
            rows={3}
            placeholder="River views, heritage facade, renovated kitchen…"
            className={inputClass}
          />
        </label>
      </FormSection>

      <FormSection title={translate("create.language")}>
        <div className="flex flex-wrap gap-3">
          {(
            [
              ["en", translate("create.language.en")],
              ["zh", translate("create.language.zh")],
              ["bilingual", translate("create.language.bilingual")],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-sm border px-4 py-2 text-sm ${
                form.proposal_language === value
                  ? "border-gold bg-gold/10 text-ink"
                  : "border-[var(--line)] text-ink-muted"
              }`}
            >
              <input
                type="radio"
                name="proposal_language"
                value={value}
                checked={form.proposal_language === value}
                onChange={() => {
                  updateField("proposal_language", value);
                  setProposalLanguage(value);
                }}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </FormSection>

      <PrestigeComparablePicker
        selectedIds={form.selected_sales_ids}
        onChange={(ids) => updateField("selected_sales_ids", ids)}
        suburb={form.suburb}
        propertyType={form.property_type}
        beds={form.beds}
        estimateLow={form.estimate_low}
        estimateHigh={form.estimate_high}
      />

      <FormSection title="Comparable sales (manual notes)">
        {form.comparables.map((row, index) => (
          <div
            key={index}
            className="mb-4 rounded-sm border border-[var(--line)] bg-white/50 p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-medium text-ink-muted">
                Comparable {index + 1}
              </span>
              {form.comparables.length > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "comparables",
                      form.comparables.filter((_, i) => i !== index)
                    )
                  }
                  className="text-xs text-ink-muted hover:text-ink"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <Field
              label="Address"
              value={row.address}
              onChange={(v) => updateComparable(index, { address: v })}
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field
                label="Sale price"
                value={row.sale_price}
                onChange={(v) => updateComparable(index, { sale_price: v })}
                placeholder="$1,920,000"
              />
              <Field
                label="Sold date"
                value={row.sold_date}
                onChange={(v) => updateComparable(index, { sold_date: v })}
                placeholder="Mar 2026"
              />
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            updateField("comparables", [...form.comparables, emptyComparable()])
          }
          className="text-sm font-medium text-gold hover:text-ink"
        >
          + Add comparable
        </button>
      </FormSection>

      <FormSection title="Agent & fees">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Agent name"
            value={form.agent_name}
            onChange={(v) => updateField("agent_name", v)}
            required
          />
          <Field
            label="Agency"
            value={form.agency_name}
            onChange={(v) => updateField("agency_name", v)}
          />
          <Field
            label="Phone"
            value={form.agent_phone}
            onChange={(v) => updateField("agent_phone", v)}
          />
          <Field
            label="Email"
            type="email"
            value={form.agent_email}
            onChange={(v) => updateField("agent_email", v)}
          />
          <NumberField
            label="Commission %"
            value={form.commission_pct}
            onChange={(v) => updateField("commission_pct", v)}
            step={0.05}
          />
          <MoneyField
            label="Marketing budget"
            value={form.marketing_budget}
            onChange={(v) => updateField("marketing_budget", v)}
          />
        </div>
      </FormSection>

      <button
        type="submit"
        className="w-full rounded-sm bg-charcoal py-4 text-xs font-semibold uppercase tracking-[0.2em] text-cream transition-colors hover:bg-ink sm:w-auto sm:px-12"
      >
        Generate proposal with AI
      </button>
    </form>
  );
}

const inputClass =
  "w-full rounded-sm border border-[var(--line)] bg-white/80 px-3 py-2.5 text-sm text-ink outline-none transition-colors focus:border-gold/60 focus:ring-1 focus:ring-gold/30";

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-sm border border-[var(--line)] bg-cream-dark/30 p-6">
      <h2 className="font-display text-xl font-medium text-ink">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
      <input
        type="number"
        min={0}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={inputClass}
      />
    </label>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
      <input
        type="text"
        inputMode="numeric"
        defaultValue={value.toLocaleString("en-AU")}
        onBlur={(e) => onChange(parseAudInput(e.target.value))}
        className={inputClass}
      />
    </label>
  );
}
