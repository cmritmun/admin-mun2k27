"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Globe2,
  LogOut,
  Mail,
  Settings,
  Users,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAppContext } from "./AppProvider";

const NAV_ITEMS = [
  { href: "/", label: "Participants", icon: Users },
  { href: "/portfolios", label: "Portfolio Assignment", icon: Briefcase },
  { href: "/logs", label: "Email Log", icon: Mail },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { stats, emailConfig } = useAppContext();
  const [signingOut, setSigningOut] = useState(false);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const isPreview = emailConfig?.mode === "preview";

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/login");
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-[#062a25] text-emerald-50 md:flex md:sticky md:top-0 md:h-screen">
        <div className="flex items-center gap-3 border-b border-[#0f453d] px-5 py-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0b3b34] text-[#f3d284] shadow-sm ring-1 ring-[#c59b3b]/60">
            <Globe2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-white">
              CMRIT MUN
            </p>
            <p className="truncate text-xs text-[#e5c16a]">
              Chapter II · Jan 2027
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            const pendingCount =
              href === "/portfolios" ? stats.portfolioPending : 0;

            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                className={`group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#0d4038] text-white shadow-sm ring-1 ring-[#c59b3b]/40"
                    : "text-emerald-100/80 hover:bg-[#0b3831] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? "text-[#f3d284]"
                        : "text-emerald-200/60 group-hover:text-emerald-100"
                    }`}
                  />
                  {label}
                </span>
                {pendingCount > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300 tabular-nums ring-1 ring-amber-400/30">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#0f453d] p-4">
          <div className="rounded-lg bg-[#0b3831] p-3 ring-1 ring-[#16544b]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Mail Delivery
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  emailConfig === null
                    ? "bg-slate-700 text-slate-300"
                    : isPreview
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    emailConfig === null
                      ? "bg-slate-400"
                      : isPreview
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                  }`}
                />
                {emailConfig === null
                  ? "Checking"
                  : isPreview
                    ? "Preview"
                    : "SMTP Live"}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {isPreview
                ? "Add SMTP_USER & SMTP_PASS in .env.local to send live emails."
                : emailConfig?.fromAddress ?? "Connected to Neon Postgres"}
            </p>
          </div>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleLogout()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#16544b] bg-[#0b3831]/60 px-3 py-2 text-xs font-medium text-emerald-100 transition-colors hover:bg-[#0f4a41] hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 text-[#f3d284]" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Nav */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f172a] text-white">
                <Globe2 className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-slate-900">
                CMRIT MUN Ch. II
              </span>
            </div>
            <div className="flex items-center gap-2">
              {emailConfig && (
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    isPreview
                      ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                      : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                  }`}
                >
                  {isPreview ? "Preview Mode" : "SMTP Live"}
                </span>
              )}
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5">
            {NAV_ITEMS.map(({ href, label }) => {
              const active =
                href === "/" ? pathname === "/" : pathname.startsWith(href);
              const pendingCount =
                href === "/portfolios" ? stats.portfolioPending : 0;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                    active
                      ? "bg-[#0f172a] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                  {pendingCount > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold tabular-nums ${
                        active
                          ? "bg-amber-400 text-slate-950"
                          : "bg-amber-200 text-amber-900"
                      }`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
