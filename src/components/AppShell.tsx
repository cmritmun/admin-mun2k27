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
    <div className="min-h-screen bg-[#f7eedf] text-[#28331f] md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-[#28331f] text-[#fbeed8] md:flex md:sticky md:top-0 md:h-screen">
        <div className="flex items-center gap-3 border-b border-[#3d4d30] px-5 py-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#5e1412] text-[#fbeed8] shadow-sm ring-1 ring-[#fbeed8]/30">
            <Globe2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-[#fbeed8]">
              CMRIT MUN
            </p>
            <p className="truncate text-xs text-[#fbeed8]/75">
              Chapter II · Dec 28–30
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
                    ? "bg-[#5e1412] text-[#fbeed8] shadow-sm ring-1 ring-[#fbeed8]/20"
                    : "text-[#fbeed8]/80 hover:bg-[#354329] hover:text-[#fbeed8]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      active
                        ? "text-[#fbeed8]"
                        : "text-[#fbeed8]/60 group-hover:text-[#fbeed8]"
                    }`}
                  />
                  {label}
                </span>
                {pendingCount > 0 && (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#fbeed8] px-1.5 py-0.5 text-[11px] font-bold text-[#5e1412] tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#3d4d30] p-4">
          <div className="rounded-lg bg-[#1f2818] p-3 ring-1 ring-[#3d4d30]">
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
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#4a5b3b] bg-[#354329]/70 px-3 py-2 text-xs font-medium text-[#fbeed8] transition-colors hover:bg-[#5e1412] hover:border-[#5e1412] disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5 text-[#fbeed8]" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Nav */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="sticky top-0 z-30 border-b border-[#e4d4b7] bg-[#fffcf6] md:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#28331f] text-[#fbeed8]">
                <Globe2 className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-[#28331f]">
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
                      ? "bg-[#5e1412] text-[#fbeed8]"
                      : "bg-[#fbeed8] text-[#28331f] hover:bg-[#efe0c4]"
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
