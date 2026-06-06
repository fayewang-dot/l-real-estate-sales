"use client";

import { Fragment } from "react";
import type { Listing, WorkflowStage } from "@/types/listing";
import { WORKFLOW_STAGES } from "@/types/listing";
import { confirmStage, undoStage } from "@/lib/workflow";
import { EmailDraftPanel } from "@/components/email/EmailDraftPanel";
import { STAGE_EMAIL_KIND } from "@/components/email/email-panel-config";
import { ManualWorkflowEmailPanel } from "@/components/workflow/ManualWorkflowEmailPanel";
import { manualEmailConfigForStage } from "@/components/workflow/manual-email-config";

const CAMPAIGN_STAGE_COUNT = 5;

function StageRow({
  stage,
  index,
  done,
  onConfirm,
  onUndo,
  hideConfirm,
}: {
  stage: WorkflowStage;
  index: number;
  done: boolean;
  onConfirm: () => void;
  onUndo: () => void;
  hideConfirm?: boolean;
}) {
  return (
    <li
      className={`flex flex-col gap-2 rounded-lg border px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between ${
        done
          ? "border-green-200 bg-green-50/50"
          : "border-surface-border bg-white"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
            done ? "bg-green-600 text-white" : "bg-slate-100 text-slate-500"
          }`}
        >
          {done ? "✓" : index + 1}
        </span>
        <span
          className={`text-sm ${done ? "text-green-900" : "text-slate-700"}`}
        >
          {stage}
        </span>
      </div>
      {!hideConfirm && (
        <div className="flex shrink-0 gap-2 pl-9 sm:pl-0">
          {done ? (
            <button
              type="button"
              className="btn-danger text-xs py-1.5 px-3"
              onClick={onUndo}
            >
              Undo
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary text-xs py-1.5 px-3"
              onClick={onConfirm}
            >
              Confirm
            </button>
          )}
        </div>
      )}
      {hideConfirm && done && (
        <div className="flex shrink-0 gap-2 pl-9 sm:pl-0">
          <button
            type="button"
            className="btn-danger text-xs py-1.5 px-3"
            onClick={onUndo}
          >
            Undo
          </button>
        </div>
      )}
    </li>
  );
}

export function WorkflowStages({
  listing,
  onUpdate,
}: {
  listing: Listing;
  onUpdate: (listing: Listing) => void;
}) {
  const handleConfirm = (stage: WorkflowStage) => {
    const { listing: next } = confirmStage(listing, stage);
    onUpdate(next);
  };

  const handleUndo = (stage: WorkflowStage) => {
    onUpdate(undoStage(listing, stage));
  };

  const campaignStages = WORKFLOW_STAGES.slice(0, CAMPAIGN_STAGE_COUNT);
  const saleStages = WORKFLOW_STAGES.slice(CAMPAIGN_STAGE_COUNT);

  const renderStageList = (
    stages: WorkflowStage[],
    indexOffset: number
  ) => (
    <ul className="space-y-2">
      {stages.map((stage, i) => {
        const index = indexOffset + i;
        const done = listing.completedStages.includes(stage);
        const emailKind = STAGE_EMAIL_KIND[stage];
        const hasEmailPanel = Boolean(emailKind);
        const manualConfig = manualEmailConfigForStage(stage);
        const hideConfirm = hasEmailPanel || Boolean(manualConfig);

        return (
          <Fragment key={stage}>
            <StageRow
              stage={stage}
              index={index}
              done={done}
              hideConfirm={hideConfirm}
              onConfirm={() => handleConfirm(stage)}
              onUndo={() => handleUndo(stage)}
            />
            {emailKind && (
              <EmailDraftPanel
                embedded
                emailKind={emailKind}
                listing={listing}
                onListingUpdate={onUpdate}
              />
            )}
            {manualConfig && (
              <ManualWorkflowEmailPanel
                listing={listing}
                config={manualConfig}
                onListingUpdate={onUpdate}
              />
            )}
          </Fragment>
        );
      })}
    </ul>
  );

  return (
    <div className="card">
      <h2 className="mb-1 text-sm font-semibold text-slate-900">Workflow</h2>
      <p className="mb-4 text-xs text-slate-500">
        Steps 3 & 6–8, 10–12 & 14: preview and send via Gmail. Step 6 & 14:
        enter recipients yourself. Buyer/vendor emails prefilled when available.
        Step 10 Welcome Pack: attach PDF manually in Gmail after send.
      </p>

      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Campaign / 推广阶段
      </p>
      {renderStageList(campaignStages, 0)}

      <div className="my-5 border-t border-surface-border" aria-hidden />

      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        Offer & settlement / 成交与交割
      </p>
      {renderStageList(saleStages, CAMPAIGN_STAGE_COUNT)}
    </div>
  );
}
