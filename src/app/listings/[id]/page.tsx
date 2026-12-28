"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { AuditTrail } from "@/components/listing/AuditTrail";
import { LifecycleBadge } from "@/components/listing/LifecycleBadge";
import { ListingLifecycleBar } from "@/components/listing/ListingLifecycleBar";
import { WorkflowStages } from "@/components/listing/WorkflowStages";
import {
  ListingForm,
  formDataToListingFields,
  listingToFormData,
} from "@/components/listing/ListingForm";
import { createAuditEntry } from "@/lib/listing-factory";
import { useListing } from "@/lib/hooks/use-listings";
import { workflowProgress } from "@/lib/workflow";

export default function ListingDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : undefined;
  const { listing, loading, save, applyEmailBody } = useListing(id);
  const [formData, setFormData] = useState<ReturnType<typeof listingToFormData> | null>(null);
  const [saved, setSaved] = useState(false);

  const savedFormJSON = listing ? JSON.stringify(listingToFormData(listing)) : null;
  useEffect(() => {
    if (savedFormJSON) setFormData(JSON.parse(savedFormJSON));
  }, [savedFormJSON, id]);

  if (loading || !listing || !formData) {
    return (
      <p className="text-sm text-slate-500">
        {loading ? "Loading…" : "Listing not found."}
      </p>
    );
  }

  const handleSave = async () => {
    const fields = formDataToListingFields(formData);
    const priceNote = formData.purchasePrice.trim()
      ? ` · Price ${formData.purchasePrice.trim()}`
      : "";
    const updated = {
      ...listing,
      ...fields,
      updatedAt: new Date().toISOString(),
      auditTrail: [
        ...listing.auditTrail,
        createAuditEntry(
          "Listing updated",
          `Property & sale details saved${priceNote}`
        ),
      ],
    };
    await save(updated);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const progress = workflowProgress(listing);

  return (
    <>
      <PageHeader
        title={listing.propertyAddress || "Listing"}
        description={`Workflow ${progress}% complete`}
        backHref={listing.owner ? `/${listing.owner}` : "/portal"}
        action={
          <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
            <LifecycleBadge status={listing.lifecycleStatus} />
            <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href={`/listings/${listing.id}/authority`}
              className="btn-secondary text-center"
            >
              Import authority
            </Link>
            <button type="button" className="btn-primary" onClick={handleSave}>
              {saved ? "Saved" : "Save details"}
            </button>
            </div>
          </div>
        }
      />

      <div className="mb-6">
        <ListingLifecycleBar listing={listing} onUpdate={save} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="card">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">
              Property & parties
            </h2>
            <ListingForm data={formData} onChange={setFormData} />
          </div>
        </div>
        <div className="space-y-6">
          <WorkflowStages
            listing={{ ...listing, ...formDataToListingFields(formData) }}
            onUpdate={save}
            onEmailBodySaved={applyEmailBody}
          />
          <AuditTrail listing={listing} />
        </div>
      </div>
    </>
  );
}
