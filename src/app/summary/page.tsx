"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { useListings } from "@/lib/hooks/use-listings";
import { WORKSPACE_LABELS } from "@/lib/workspace";
import type { Listing } from "@/types/listing";

export default function SummaryPage() {
  const { listings: rawListings, loading } = useListings();
  const listings = rawListings as Listing[];
  const owners = ["faye", "june", "justin"];
  return <><PageHeader title="Summary / 汇总" description="All sales listings across Faye, June and Justin" backHref="/portal" />{loading ? <div className="card">Loading…</div> : <div className="space-y-6">{owners.map((owner) => { const items = listings.filter((listing) => listing.owner === owner); return <section className="card" key={owner}><h2 className="text-lg font-semibold text-slate-900">{WORKSPACE_LABELS[owner] ?? owner} <span className="text-sm font-normal text-slate-500">({items.length})</span></h2>{items.length === 0 ? <p className="mt-3 text-sm text-slate-500">No listings yet.</p> : <div className="mt-3 grid gap-2 sm:grid-cols-2">{items.map((listing) => <Link className="rounded-lg border border-slate-200 p-3 hover:bg-slate-50" href={`/listings/${listing.id}`} key={listing.id}><p className="font-medium text-slate-900">{listing.propertyAddress || "Untitled listing"}</p><p className="text-xs text-slate-500">{listing.lifecycleStatus}</p></Link>)}</div>}</section>; })}</div>}</>;
}
