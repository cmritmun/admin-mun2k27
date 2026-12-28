"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Pencil, RotateCcw, Search } from "lucide-react";
import { COMMITTEES, COMMITTEE_FULL_NAMES } from "@/lib/committees";
import { formatDateTime } from "@/lib/format";
import type { ParticipantDTO, PortfolioStatus } from "@/lib/types";
import { useAppContext } from "./AppProvider";

export function PortfoliosView() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "assigned" ? "assigned" : "pending";

  const { stats, setStats, showToast } = useAppContext();

  const [tab, setTab] = useState<PortfolioStatus>(initialTab);
  const [rows, setRows] = useState<ParticipantDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { committee: string; portfolio: string }>
  >({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadRows = useCallback(async () => {
    try {
      const params = new URLSearchParams({ portfolioStatus: tab });
      if (query) params.set("q", query);
      const res = await fetch(`/api/participants?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to load portfolio queue",
        });
        return;
      }
      const list: ParticipantDTO[] = data.participants ?? [];
      setRows(list);
      if (data.stats) setStats(data.stats);
      setDrafts((prev) => {
        const next = { ...prev };
        for (const item of list) {
          if (!next[item.id]) {
            next[item.id] = {
              committee: item.committee ?? "",
              portfolio: item.portfolio ?? "",
            };
          }
        }
        return next;
      });
    } catch {
      showToast({
        tone: "error",
        message: "Unable to load portfolio queue.",
      });
    } finally {
      setLoading(false);
    }
  }, [tab, query, setStats, showToast]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ portfolioStatus: tab });
    if (query) params.set("q", query);

    fetch(`/api/participants?${params.toString()}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        return { ok: res.ok, data };
      })
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          showToast({
            tone: "error",
            message: data.error || "Failed to load portfolio queue",
          });
          return;
        }
        const list: ParticipantDTO[] = data.participants ?? [];
        setRows(list);
        if (data.stats) setStats(data.stats);
        setDrafts((prev) => {
          const next = { ...prev };
          for (const item of list) {
            if (!next[item.id]) {
              next[item.id] = {
                committee: item.committee ?? "",
                portfolio: item.portfolio ?? "",
              };
            }
          }
          return next;
        });
      })
      .catch(() => {
        if (active) {
          showToast({
            tone: "error",
            message: "Unable to load portfolio queue.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, query, setStats, showToast]);

  async function handleAssign(participant: ParticipantDTO) {
    const current = drafts[participant.id] ?? { committee: "", portfolio: "" };
    const committee = current.committee.trim();
    const portfolio = current.portfolio.trim();

    if (!committee || !portfolio) {
      showToast({
        tone: "error",
        message: "Enter both committee and portfolio before assigning.",
      });
      return;
    }

    setBusyId(participant.id);
    try {
      const res = await fetch(
        `/api/participants/${participant.id}/assign-portfolio`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ committee, portfolio }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to assign portfolio",
        });
        return;
      }
      if (data.stats) setStats(data.stats);
      setDrafts((prev) => ({
        ...prev,
        [participant.id]: { committee: "", portfolio: "" },
      }));
      setEditingId(null);
      showToast({
        tone: "success",
        message: `Assigned ${committee} · ${portfolio} to ${participant.name}.`,
      });
      await loadRows();
    } catch {
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveToPending(participant: ParticipantDTO) {
    setBusyId(participant.id);
    try {
      const res = await fetch(
        `/api/participants/${participant.id}/unassign-portfolio`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to move back to pending",
        });
        return;
      }
      if (data.stats) setStats(data.stats);
      setDrafts((prev) => ({
        ...prev,
        [participant.id]: {
          committee: participant.committee ?? "",
          portfolio: "",
        },
      }));
      setEditingId(null);
      showToast({
        tone: "info",
        message: `${participant.name} moved back to Pending.`,
      });
      await loadRows();
    } catch {
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Portfolio Assignment
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Every participant marked paid automatically appears in{" "}
            <strong className="font-medium text-slate-700">Pending</strong>{" "}
            until assigned a committee and portfolio.
          </p>
        </div>
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap text-sm font-medium text-blue-700 hover:underline"
        >
          ← Back to Participants
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTab("pending");
                setEditingId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === "pending"
                  ? "bg-amber-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Pending
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                  tab === "pending"
                    ? "bg-amber-500 text-white"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {stats.portfolioPending}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTab("assigned");
                setEditingId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                tab === "assigned"
                  ? "bg-[#0f172a] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Assigned
              <span
                className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                  tab === "assigned"
                    ? "bg-slate-700 text-slate-100"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {stats.portfolioAssigned}
              </span>
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search delegate, committee…"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="space-y-3 p-6">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-900">
                {tab === "pending"
                  ? "No delegates waiting for portfolio assignment."
                  : "No portfolios assigned yet."}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {tab === "pending"
                  ? "Mark a participant as Paid on the Participants page and they will show up here automatically."
                  : "Assign a committee and portfolio to delegates in the Pending tab."}
              </p>
            </div>
          ) : (
            rows.map((p) => {
              const draft = drafts[p.id] ?? {
                committee: p.committee ?? "",
                portfolio: p.portfolio ?? "",
              };
              const isEditing = tab === "pending" || editingId === p.id;
              const isBusy = busyId === p.id;

              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 lg:w-64 lg:shrink-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {p.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">{p.email}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                      {p.phone}
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-700 tabular-nums">
                      Paid {formatDateTime(p.paidAt)}
                    </p>
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleAssign(p);
                      }}
                      className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center"
                    >
                      <select
                        value={draft.committee}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, committee: e.target.value },
                          }))
                        }
                        aria-label="Committee"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none sm:w-36"
                        required
                      >
                        <option value="">Committee…</option>
                        {COMMITTEES.map((code) => (
                          <option
                            key={code}
                            value={code}
                            title={COMMITTEE_FULL_NAMES[code]}
                          >
                            {code}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={draft.portfolio}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [p.id]: { ...draft, portfolio: e.target.value },
                          }))
                        }
                        placeholder="Portfolio (e.g., France)"
                        className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                        required
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0f172a] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {isBusy
                            ? "Saving…"
                            : tab === "assigned"
                              ? "Save"
                              : "Assign"}
                        </button>
                        {tab === "assigned" && (
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200">
                            {p.committee}
                          </span>
                          <span className="text-sm font-medium text-slate-900">
                            {p.portfolio}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 tabular-nums">
                          Assigned {formatDateTime(p.portfolioAssignedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setDrafts((prev) => ({
                              ...prev,
                              [p.id]: {
                                committee: p.committee ?? "",
                                portfolio: p.portfolio ?? "",
                              },
                            }));
                            setEditingId(p.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleMoveToPending(p)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Move to Pending
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
