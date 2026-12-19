import { notFound } from "next/navigation";
import { WorkspaceListingsPage } from "@/components/listing/WorkspaceListingsPage";
import { isListingOwner } from "@/lib/workspace";
import type { ListingOwner } from "@/types/listing";

export default async function DynamicWorkspacePage({ params }: { params: Promise<{ workspace: string }> }) {
  const { workspace } = await params;
  if (!isListingOwner(workspace)) notFound();
  return <WorkspaceListingsPage workspace={workspace as ListingOwner} />;
}
