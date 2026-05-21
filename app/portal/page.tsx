import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { CopyShareLink } from "@/components/CopyShareLink";
import { PortalSignOut } from "@/components/portal/PortalSignOut";
import { BRAND_NAME } from "@/lib/brand";
import { publicShareUrl } from "@/lib/share-url";
import { formatAud } from "@/lib/format";
import { listProposals } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Proposal history — ${BRAND_NAME}`,
};

export default async function PortalPage() {
  const rows = await listProposals();

  return (
    <>
      <SiteHeader showLang={false} />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-taupe">Agent portal</p>
            <h1 className="font-display mt-2 text-3xl font-light text-ink sm:text-4xl">
              Proposal history
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              All presentations you have created. Published links stay available to vendors.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/create"
              className="rounded-sm bg-charcoal px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream"
            >
              New presentation
            </Link>
            <PortalSignOut />
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="mt-12 rounded-sm border border-dashed border-[var(--line)] bg-white/60 p-10 text-center text-ink-muted">
            No proposals yet.{" "}
            <Link href="/create" className="text-gold hover:text-ink">
              Create your first presentation
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-10 space-y-4">
            {rows.map((p) => {
              const shareUrl =
                p.status === "published" ? publicShareUrl(p.slug) : null;
              return (
                <li
                  key={p.id}
                  className="rounded-sm border border-[var(--line)] bg-white/70 p-5 shadow-sm sm:p-6"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">
                        {p.property_address || "Untitled"}
                      </p>
                      <p className="mt-1 text-sm text-ink-muted">
                        {p.owner_name} · {p.suburb} · {formatAud(p.estimate_low)} –{" "}
                        {formatAud(p.estimate_high)}
                      </p>
                      <p className="mt-2 text-xs text-ink-muted">
                        <span
                          className={
                            p.status === "published"
                              ? "font-semibold text-emerald-800"
                              : "font-semibold"
                          }
                        >
                          {p.status === "published" ? "Published" : "Draft"}
                        </span>
                        {" · "}
                        {new Date(p.updated_at).toLocaleDateString("en-AU", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      {shareUrl ? (
                        <p className="mt-2 break-all text-xs text-taupe">{shareUrl}</p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {shareUrl ? (
                        <>
                          <CopyShareLink url={shareUrl} />
                          <Link
                            href={`/p/${p.slug}`}
                            className="rounded-sm border border-gold/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-gold"
                          >
                            Open
                          </Link>
                        </>
                      ) : (
                        <Link
                          href="/create"
                          className="rounded-sm border border-[var(--line)] px-4 py-2 text-xs uppercase tracking-wider text-ink-muted"
                        >
                          Continue draft
                        </Link>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
