"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";

const navItems = [
  { href: "/portal", label: "Portal" },
  { href: "/faye", label: "Faye" },
  { href: "/sales", label: "Sales" },
  { href: "/templates", label: "Templates" },
  { href: "/settings/gmail", label: "Gmail" },
  { href: "/settings/signature", label: "Signature" },
  { href: "/settings/payment", label: "Payment" },
];

function NavLink({
  href,
  label,
  onClick,
}: {
  href: string;
  label: string;
  onClick?: () => void;
}) {
  const pathname = usePathname();
  const active =
    href === "/portal"
      ? pathname === "/portal" || pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        active
          ? "bg-brand-50 text-brand-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {label}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = ["/login","/forgot-password","/reset-password"].includes(pathname);
  const [identity,setIdentity] = useState<{email:string;role:string}|null>(null);
  const [identityChecked,setIdentityChecked]=useState(false);
  useEffect(()=>{
    if(isLogin){setIdentity(null);setIdentityChecked(false);return;}
    let active=true;
    async function check(){
      try{
        const response=await fetch("/api/auth/portal/session",{cache:"no-store"});
        const data=await response.json();
        if(!active)return;
        if(!response.ok||!data.authenticated){setIdentity(null);router.replace("/login");return;}
        setIdentity({email:data.email,role:data.role});setIdentityChecked(true);
      }catch{if(active)setIdentityChecked(false);}
    }
    void check();
    const timer=setInterval(check,30_000);
    const refresh=()=>{if(document.visibilityState==="visible")void check();};
    document.addEventListener("visibilitychange",refresh);
    return()=>{active=false;clearInterval(timer);document.removeEventListener("visibilitychange",refresh);};
  },[isLogin,pathname,router]);
  const name=identity?.email.split("@")[0].split(/[._-]/).map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(" ")??"";
  const roleLabel=identity?.role==="super_admin"?"Super Admin":identity?.role==="admin"?"Admin":"Employee";

  const logout = async () => {
    await fetch("/api/auth/portal/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  if (isLogin) {
    return <div className="min-h-screen">{children}</div>;
  }

  if(!identityChecked||!identity) return <div className="p-8 text-sm text-slate-500">Checking sign-in…</div>;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-surface-border bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <BrandLogo href="/portal" size="header" />

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.href} href={item.href} label={item.label} />
            ))}
            <div className="ml-2 border-l border-slate-200 pl-3 text-right leading-tight" title={identity.email}>
              <p className="text-sm font-semibold text-slate-800">{name} · {roleLabel}</p><p className="text-xs text-slate-500">{identity.email}</p>
            </div>
            <button type="button" className="btn-ghost text-sm" onClick={logout}>
              Log out
            </button>
          </nav>

          <p className="ml-auto text-right text-xs text-slate-600 lg:hidden">{name} · {roleLabel}</p>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <nav className="flex flex-col gap-1 border-t border-surface-border px-4 py-3 lg:hidden">
            <p className="px-3 text-sm font-semibold">{name} · {roleLabel}</p><p className="px-3 text-xs text-slate-500">{identity.email}</p>
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                onClick={() => setMenuOpen(false)}
              />
            ))}
            <button
              type="button"
              className="btn-ghost justify-start text-sm"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
            >
              Log out
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-surface-border py-4 text-center text-xs text-slate-400">
        Human review required · No auto-send · Server storage
      </footer>
    </div>
  );
}
