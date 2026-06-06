import type { AuditEntry, Listing, WorkflowStage } from "@/types/listing";
import { WORKFLOW_STAGES } from "@/types/listing";
import { createAuditEntry } from "./listing-factory";
import { syncListingLifecycle } from "./lifecycle";

export function getStageIndex(stage: WorkflowStage): number {
  return WORKFLOW_STAGES.indexOf(stage);
}

export function isStageComplete(listing: Listing, stage: WorkflowStage): boolean {
  return listing.completedStages.includes(stage);
}

export function getIncompleteEarlierStages(
  listing: Listing,
  stage: WorkflowStage
): WorkflowStage[] {
  const idx = getStageIndex(stage);
  if (idx <= 0) return [];
  return WORKFLOW_STAGES.slice(0, idx).filter(
    (s) => !listing.completedStages.includes(s)
  );
}

export function confirmStage(
  listing: Listing,
  stage: WorkflowStage
): { listing: Listing; auditEntries: AuditEntry[] } {
  const auditEntries: AuditEntry[] = [];
  const now = new Date().toISOString();

  if (listing.completedStages.includes(stage)) {
    return { listing, auditEntries };
  }

  const skipped = getIncompleteEarlierStages(listing, stage);
  if (skipped.length > 0) {
    auditEntries.push(
      createAuditEntry(
        "Stage confirmed with gaps",
        `Confirmed "${stage}" while earlier stages incomplete: ${skipped.join(", ")}`,
        stage
      )
    );
  }

  const completedStages = [...listing.completedStages, stage];
  auditEntries.push(
    createAuditEntry("Stage confirmed", `Marked complete: ${stage}`, stage)
  );

  return {
    listing: syncListingLifecycle({
      ...listing,
      completedStages,
      auditTrail: [...listing.auditTrail, ...auditEntries],
      updatedAt: now,
    }),
    auditEntries,
  };
}

export function undoStage(
  listing: Listing,
  stage: WorkflowStage
): Listing {
  const now = new Date().toISOString();
  if (!listing.completedStages.includes(stage)) {
    return listing;
  }

  return syncListingLifecycle({
    ...listing,
    completedStages: listing.completedStages.filter((s) => s !== stage),
    auditTrail: [
      ...listing.auditTrail,
      createAuditEntry("Stage undone", `Removed completion: ${stage}`, stage),
    ],
    updatedAt: now,
  });
}

export function workflowProgress(listing: Listing): number {
  return Math.round(
    (listing.completedStages.length / WORKFLOW_STAGES.length) * 100
  );
}
