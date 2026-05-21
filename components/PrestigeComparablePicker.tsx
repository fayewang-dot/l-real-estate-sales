"use client";

import { useEffect, useMemo, useState } from "react";
import { PropertyImage } from "@/components/PropertyImage";
import { useLanguage } from "@/components/LanguageProvider";
import { formatAud } from "@/lib/format";
import type { SalesRecord } from "@/lib/types";

type Props = {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  suburb: string;
  propertyType: string;
  beds: number;
  estimateLow: number;
  estimateHigh: number;
};

export function PrestigeComparablePicker({
  selectedIds,
  onChange,
  suburb,
  propertyType,
  beds,
  estimateLow,
  estimateHigh,
}: Props) {
  const { translate } = useLanguage();
  const [records, setRecords] = useState<SalesRecord[]>([]);
  const [filterSuburb, setFilterSuburb] = useState(suburb);
  const [filterType, setFilterType] = useState(propertyType);
  const [filterBeds, setFilterBeds] = useState(String(beds));
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<"prestige" | "price_desc" | "newest">("prestige");

  useEffect(() => {
    const q = new URLSearchParams();
    if (filterSuburb) q.set("suburb", filterSuburb);
    if (filterType) q.set("propertyType", filterType);
    if (filterBeds) q.set("bedrooms", filterBeds);
    if (minPrice) q.set("minPrice", minPrice);
    if (maxPrice) q.set("maxPrice", maxPrice);
    q.set("sort", sort);
    void fetch(`/api/sales-records?${q}`)
      .then((r) => r.json())
      .then((d) => setRecords(d.records ?? []));
  }, [filterSuburb, filterType, filterBeds, minPrice, maxPrice, sort]);

  useEffect(() => {
    if (selectedIds.length > 0 || records.length === 0) return;
    const autoQ = new URLSearchParams({
      suburb,
      bedrooms: String(beds),
      auto: "1",
      estimateLow: String(estimateLow),
      estimateHigh: String(estimateHigh),
      propertyType,
    });
    void fetch(`/api/sales-records?${autoQ}`)
      .then((r) => r.json())
      .then((d) => {
        const ids = (d.records as SalesRecord[]).slice(0, 4).map((r) => r.id);
        if (ids.length) onChange(ids);
      });
  }, [records.length, suburb, beds, estimateLow, estimateHigh, propertyType, selectedIds.length, onChange]);

  const selected = useMemo(
    () => selectedIds.map((id) => records.find((r) => r.id === id)).filter(Boolean) as SalesRecord[],
    [selectedIds, records]
  );

  function toggle(id: string) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id].slice(0, 8)
    );
  }

  return (
    <section className="rounded-sm border border-[var(--line)] bg-cream-dark/30 p-6">
      <h2 className="font-display text-xl text-ink">{translate("create.comparables")}</h2>
      <p className="mt-1 text-sm text-ink-muted">{translate("create.comparables.hint")}</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Filter label={translate("filter.suburb")} value={filterSuburb} onChange={setFilterSuburb} />
        <Filter label={translate("filter.type")} value={filterType} onChange={setFilterType} />
        <Filter label={translate("filter.beds")} value={filterBeds} onChange={setFilterBeds} type="number" />
        <label className="block">
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
            Sort
          </span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="w-full rounded-sm border border-[var(--line)] bg-white/80 px-3 py-2 text-sm"
          >
            <option value="prestige">{translate("filter.sort.prestige")}</option>
            <option value="price_desc">{translate("filter.sort.priceDesc")}</option>
            <option value="newest">{translate("filter.sort.newest")}</option>
          </select>
        </label>
        <Filter label={translate("filter.minPrice")} value={minPrice} onChange={setMinPrice} />
        <Filter label={translate("filter.maxPrice")} value={maxPrice} onChange={setMaxPrice} />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {records.map((r) => {
          const on = selectedIds.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => toggle(r.id)}
              className={`group overflow-hidden rounded-sm text-left transition-all ${
                on ? "ring-2 ring-gold" : "ring-1 ring-[var(--line)]"
              }`}
            >
              <div className="relative h-40">
                <PropertyImage
                  manualImageUrl={r.manualImageUrl}
                  imageUrl={r.imageUrl}
                  alt={r.address}
                  address={r.address}
                  suburb={r.suburb}
                />
                <p className="absolute bottom-2 left-2 font-display text-lg text-cream">
                  {formatAud(r.soldPrice)}
                </p>
              </div>
              <div className="bg-white/60 p-3">
                <p className="text-xs font-medium text-ink">{r.address}</p>
                <p className="text-[10px] text-ink-muted">
                  {r.suburb} · {r.bedrooms}/{r.bathrooms} · score {r.prestigeScore}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {selected.length > 0 ? (
        <div className="mt-8 border-t border-[var(--line)] pt-6">
          <p className="text-[10px] uppercase tracking-widest text-taupe">Selected</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-muted">
            {selected.map((r) => (
              <li key={r.id}>
                {r.address}, {r.suburb} — {formatAud(r.soldPrice)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Filter({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-sm border border-[var(--line)] bg-white/80 px-3 py-2 text-sm"
      />
    </label>
  );
}
