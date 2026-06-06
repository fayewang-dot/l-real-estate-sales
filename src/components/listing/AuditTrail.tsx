"use client";

import type { Listing } from "@/types/listing";

export function AuditTrail({ listing }: { listing: Listing }) {
  const entries = [...listing.auditTrail].reverse();

  return (
    <div className="card">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">Audit trail</h2>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">No activity recorded yet.</p>
      ) : (
        <ul className="max-h-80 space-y-3 overflow-y-auto">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="border-l-2 border-slate-200 pl-3 text-sm"
            >
              <p className="font-medium text-slate-800">{entry.action}</p>
              {entry.details && (
                <p className="mt-0.5 text-slate-600">{entry.details}</p>
              )}
              {entry.stage && (
                <p className="mt-0.5 text-xs text-brand-600">{entry.stage}</p>
              )}
              <time className="mt-1 block text-xs text-slate-400">
                {new Date(entry.timestamp).toLocaleString("en-AU", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
