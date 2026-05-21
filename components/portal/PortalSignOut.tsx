"use client";

import { useRouter } from "next/navigation";

export function PortalSignOut() {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/portal-logout", { method: "POST" });
    router.push("/portal/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      className="rounded-sm border border-[var(--line)] px-4 py-2.5 text-xs uppercase tracking-wider text-ink-muted"
    >
      Sign out
    </button>
  );
}
