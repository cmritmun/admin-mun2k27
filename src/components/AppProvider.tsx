"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type {
  EmailConfigDTO,
  EmailLogDTO,
  ParticipantDTO,
  SettingsDTO,
  StatsDTO,
} from "@/lib/types";

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
  actionLabel?: string;
  actionHref?: string;
}

interface AppContextValue {
  participants: ParticipantDTO[];
  participantsLoaded: boolean;
  settings: SettingsDTO | null;
  settingsLoaded: boolean;
  emailLogs: EmailLogDTO[];
  emailLogsLoaded: boolean;
  stats: StatsDTO;
  emailConfig: EmailConfigDTO | null;
  refreshParticipants: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  refreshEmailLogs: (options?: { force?: boolean }) => Promise<void>;
  loadEmailLogBody: (
    id: string
  ) => Promise<{ bodyHtml: string; bodyText: string } | null>;
  upsertParticipant: (participant: ParticipantDTO) => void;
  removeParticipant: (id: string) => void;
  replaceParticipants: (rows: ParticipantDTO[]) => void;
  setSettings: (settings: SettingsDTO) => void;
  setEmailConfig: (config: EmailConfigDTO) => void;
  markEmailLogsStale: () => void;
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function computeStats(rows: ParticipantDTO[]): StatsDTO {
  let draft = 0;
  let mailSent = 0;
  let paid = 0;
  let portfolioPending = 0;
  let portfolioAssigned = 0;

  for (const row of rows) {
    if (row.paymentStatus === "draft") draft += 1;
    else if (row.paymentStatus === "mail_sent") mailSent += 1;
    else if (row.paymentStatus === "paid") paid += 1;

    if (row.portfolioStatus === "pending") portfolioPending += 1;
    else if (row.portfolioStatus === "assigned") portfolioAssigned += 1;
  }

  return {
    total: rows.length,
    draft,
    mailSent,
    paid,
    portfolioPending,
    portfolioAssigned,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  const [participants, setParticipants] = useState<ParticipantDTO[]>([]);
  const [participantsLoaded, setParticipantsLoaded] = useState(false);
  const [settings, setSettingsState] = useState<SettingsDTO | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [emailLogs, setEmailLogs] = useState<EmailLogDTO[]>([]);
  const [emailLogsLoaded, setEmailLogsLoaded] = useState(false);
  const [emailConfig, setEmailConfig] = useState<EmailConfigDTO | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const participantsInFlight = useRef<Promise<void> | null>(null);
  const settingsInFlight = useRef<Promise<void> | null>(null);
  const logsInFlight = useRef<Promise<void> | null>(null);
  const logsStaleRef = useRef(true);
  const logBodyCacheRef = useRef<
    Map<string, { bodyHtml: string; bodyText: string }>
  >(new Map());

  const stats = useMemo(() => computeStats(participants), [participants]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const refreshParticipants = useCallback(async () => {
    if (participantsInFlight.current) return participantsInFlight.current;

    const promise = fetch("/api/participants", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setParticipants(data.participants ?? []);
        if (data.emailConfig) setEmailConfig(data.emailConfig);
        setParticipantsLoaded(true);
      })
      .catch(() => {
        setParticipantsLoaded(true);
      })
      .finally(() => {
        participantsInFlight.current = null;
      });

    participantsInFlight.current = promise;
    return promise;
  }, []);

  const refreshSettings = useCallback(async () => {
    if (settingsInFlight.current) return settingsInFlight.current;

    const promise = fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.settings) setSettingsState(data.settings);
        if (data.emailConfig) setEmailConfig(data.emailConfig);
        setSettingsLoaded(true);
      })
      .catch(() => {
        setSettingsLoaded(true);
      })
      .finally(() => {
        settingsInFlight.current = null;
      });

    settingsInFlight.current = promise;
    return promise;
  }, []);

  const refreshEmailLogs = useCallback(async (options?: { force?: boolean }) => {
    if (!options?.force && emailLogsLoaded && !logsStaleRef.current) {
      return;
    }
    if (logsInFlight.current) return logsInFlight.current;

    const promise = fetch("/api/email-logs", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setEmailLogs(data.logs ?? []);
        logsStaleRef.current = false;
        setEmailLogsLoaded(true);
      })
      .catch(() => {
        setEmailLogsLoaded(true);
      })
      .finally(() => {
        logsInFlight.current = null;
      });

    logsInFlight.current = promise;
    return promise;
  }, [emailLogsLoaded]);

  const loadEmailLogBody = useCallback(async (id: string) => {
    const cached = logBodyCacheRef.current.get(id);
    if (cached) return cached;

    try {
      const res = await fetch(`/api/email-logs/${id}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data.log?.bodyHtml) return null;
      const payload = {
        bodyHtml: String(data.log.bodyHtml),
        bodyText: String(data.log.bodyText ?? ""),
      };
      logBodyCacheRef.current.set(id, payload);
      return payload;
    } catch {
      return null;
    }
  }, []);

  const upsertParticipant = useCallback((participant: ParticipantDTO) => {
    setParticipants((prev) => {
      const idx = prev.findIndex((item) => item.id === participant.id);
      if (idx === -1) {
        return [participant, ...prev];
      }
      const next = prev.slice();
      next[idx] = participant;
      return next;
    });
  }, []);

  const removeParticipant = useCallback((id: string) => {
    setParticipants((prev) => prev.filter((item) => item.id !== id));
    logsStaleRef.current = true;
  }, []);

  const replaceParticipants = useCallback((rows: ParticipantDTO[]) => {
    setParticipants(rows);
  }, []);

  const setSettings = useCallback((next: SettingsDTO) => {
    setSettingsState(next);
    setSettingsLoaded(true);
  }, []);

  const markEmailLogsStale = useCallback(() => {
    logsStaleRef.current = true;
  }, []);

  useEffect(() => {
    if (isLoginPage) return;

    let active = true;
    Promise.all([
      fetch("/api/participants", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/settings", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([pData, sData]) => {
        if (!active) return;
        if (pData) {
          setParticipants(pData.participants ?? []);
          if (pData.emailConfig) setEmailConfig(pData.emailConfig);
        }
        setParticipantsLoaded(true);

        if (sData) {
          if (sData.settings) setSettingsState(sData.settings);
          if (sData.emailConfig) setEmailConfig(sData.emailConfig);
        }
        setSettingsLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setParticipantsLoaded(true);
        setSettingsLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [isLoginPage]);

  const contextValue = useMemo(
    () => ({
      participants,
      participantsLoaded,
      settings,
      settingsLoaded,
      emailLogs,
      emailLogsLoaded,
      stats,
      emailConfig,
      refreshParticipants,
      refreshSettings,
      refreshEmailLogs,
      loadEmailLogBody,
      upsertParticipant,
      removeParticipant,
      replaceParticipants,
      setSettings,
      setEmailConfig,
      markEmailLogsStale,
      showToast,
    }),
    [
      participants,
      participantsLoaded,
      settings,
      settingsLoaded,
      emailLogs,
      emailLogsLoaded,
      stats,
      emailConfig,
      refreshParticipants,
      refreshSettings,
      refreshEmailLogs,
      loadEmailLogBody,
      upsertParticipant,
      removeParticipant,
      replaceParticipants,
      setSettings,
      setEmailConfig,
      markEmailLogsStale,
      showToast,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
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
