"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { createEmptyListing } from "@/lib/listing-factory";
import { useListings } from "@/lib/hooks/use-listings";
import { listingRepo } from "@/lib/storage";
import { workflowProgress } from "@/lib/workflow";

export default function ListingsDashboardPage() {
  const { listings, loading, refresh } = useListings();
  const router = useRouter();

  const createListing = async () => {
    const listing = createEmptyListing();
    await listingRepo.save(listing);
    await refresh();
    router.push(`/listings/${listing.id}`);
  };

  return (
    <>
      <PageHeader
        title="Listings"
        description="Operational dashboard — property sales workflow"
        action={
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={createListing}>
            + New listing
          </button>
        }
      />

      {loading ? (
        <p className="text-sm text-slate-500">Loading listings…</p>
      ) : listings.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-slate-600">No listings yet.</p>
          <button type="button" className="btn-primary mt-4" onClick={createListing}>
            Create first listing
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {listings.map((listing) => {
            const progress = workflowProgress(listing);
            const address =
              listing.propertyAddress || "Untitled property";
            return (
              <li key={listing.id}>
                <Link
                  href={`/listings/${listing.id}`}
                  className="card block transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-medium text-slate-900">
                        {address}
                      </h2>
                      {listing.vendorName && (
                        <p className="mt-1 truncate text-sm text-slate-500">
                          {listing.vendorName}
                        </p>
                      )}
                    </div>
                    <span className="badge shrink-0 bg-brand-50 text-brand-700">
                      {progress}%
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span>
                      {listing.completedStages.length} stages done
                    </span>
                    {listing.advertisingFee && (
                      <span>· {listing.advertisingFee}</span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Updated{" "}
                    {new Date(listing.updatedAt).toLocaleDateString("en-AU")}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
