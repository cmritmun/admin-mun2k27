"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { EmailConfigDTO, StatsDTO } from "@/lib/types";

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
  actionLabel?: string;
  actionHref?: string;
}

interface AppContextValue {
  stats: StatsDTO;
  emailConfig: EmailConfigDTO | null;
  refreshStats: () => Promise<void>;
  setStats: (stats: StatsDTO) => void;
  setEmailConfig: (config: EmailConfigDTO) => void;
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const DEFAULT_STATS: StatsDTO = {
  total: 0,
  draft: 0,
  mailSent: 0,
  paid: 0,
  portfolioPending: 0,
  portfolioAssigned: 0,
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<StatsDTO>(DEFAULT_STATS);
  const [emailConfig, setEmailConfig] = useState<EmailConfigDTO | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      if (data.emailConfig) setEmailConfig(data.emailConfig);
    } catch {
      // Ignore transient network errors on background stat sync
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/stats", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.stats) setStats(data.stats);
        if (data.emailConfig) setEmailConfig(data.emailConfig);
      })
      .catch(() => {
        // Ignore transient network errors on initial stat sync
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppContext.Provider
      value={{
        stats,
        emailConfig,
        refreshStats,
        setStats,
        setEmailConfig,
        showToast,
      }}
    >
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.tone === "success";
          const isError = toast.tone === "error";
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg transition-all ${
                isSuccess
                  ? "border-emerald-200 bg-white text-slate-900"
                  : isError
                    ? "border-red-200 bg-red-50 text-red-900"
                    : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : isError ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              )}
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-medium">{toast.message}</p>
                {toast.actionLabel && toast.actionHref && (
                  <Link
                    href={toast.actionHref}
                    onClick={() => dismissToast(toast.id)}
                    className="mt-1 inline-block text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                  >
                    {toast.actionLabel}
                  </Link>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProvider");
  }
  return ctx;
}
