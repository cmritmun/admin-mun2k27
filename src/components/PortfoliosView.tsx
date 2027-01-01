"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { CheckCircle2, Mail, Pencil, RotateCcw, Search } from "lucide-react";
import { COMMITTEES, COMMITTEE_FULL_NAMES } from "@/lib/committees";
import { formatDateTime, formatInr } from "@/lib/format";
import type {
  DelegateType,
  DelegationType,
  ParticipantDTO,
  PortfolioStatus,
} from "@/lib/types";
import { useAppContext } from "./AppProvider";
import { SendPortfolioEmailModal } from "./SendPortfolioEmailModal";
import { DelegateTypeBadge, DelegationTypeBadge } from "./StatusBadges";

export function PortfoliosView() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "assigned" ? "assigned" : "pending";

  const {
    participants,
    participantsLoaded,
    settings,
    stats,
    emailConfig,
    upsertParticipant,
    replaceParticipants,
    markEmailLogsStale,
    showToast,
  } = useAppContext();

  const [tab, setTab] = useState<PortfolioStatus>(initialTab);
  const [originFilter, setOriginFilter] = useState<"all" | DelegateType>("all");
  const [delegationFilter, setDelegationFilter] = useState<
    "all" | DelegationType
  >("all");
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const [drafts, setDrafts] = useState<
    Record<string, { committee: string; portfolio: string }>
  >({});
  const [sendEmailFlags, setSendEmailFlags] = useState<Record<string, boolean>>(
    {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [mailModalParticipant, setMailModalParticipant] =
    useState<ParticipantDTO | null>(null);

  const query = deferredSearch.trim().toLowerCase();

  const rows = useMemo(() => {
    return participants.filter((p) => {
      if (p.portfolioStatus !== tab) return false;
      if (originFilter !== "all" && p.delegateType !== originFilter) {
        return false;
      }
      if (
        delegationFilter !== "all" &&
        p.delegationType !== delegationFilter
      ) {
        return false;
      }
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query) ||
        p.phone.toLowerCase().includes(query) ||
        (p.committee?.toLowerCase().includes(query) ?? false) ||
        (p.portfolio?.toLowerCase().includes(query) ?? false) ||
        (p.delegateType?.toLowerCase().includes(query) ?? false) ||
        (p.delegationType?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [participants, tab, originFilter, delegationFilter, query]);

  function shouldSendEmail(participantId: string): boolean {
    if (participantId in sendEmailFlags) {
      return sendEmailFlags[participantId];
    }
    return tab === "pending";
  }

  async function handleAssign(participant: ParticipantDTO) {
    const current = drafts[participant.id] ?? {
      committee: participant.committee ?? "",
      portfolio: participant.portfolio ?? "",
    };
    const committee = current.committee.trim();
    const portfolio = current.portfolio.trim();
    const sendEmail = shouldSendEmail(participant.id);

    if (!committee || !portfolio) {
      showToast({
        tone: "error",
        message: "Enter both committee and portfolio before assigning.",
      });
      return;
    }

    const snapshot = participants;

    if (!sendEmail) {
      const optimisticNow = new Date().toISOString();
      upsertParticipant({
        ...participant,
        committee,
        portfolio,
        portfolioStatus: "assigned",
        portfolioAssignedAt: optimisticNow,
        updatedAt: optimisticNow,
      });
      setDrafts((prev) => ({
        ...prev,
        [participant.id]: { committee: "", portfolio: "" },
      }));
      setEditingId(null);
      showToast({
        tone: "success",
        message: `Assigned ${committee} · ${portfolio} to ${participant.name}.`,
      });
    } else {
      setBusyId(participant.id);
    }

    try {
      const res = await fetch(
        `/api/participants/${participant.id}/assign-portfolio`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ committee, portfolio, sendEmail }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        if (!sendEmail) replaceParticipants(snapshot);
        showToast({
          tone: "error",
          message: data.error || "Failed to assign portfolio",
        });
        return;
      }

      if (data.participant) upsertParticipant(data.participant);
      if (sendEmail) {
        markEmailLogsStale();
        setDrafts((prev) => ({
          ...prev,
          [participant.id]: { committee: "", portfolio: "" },
        }));
        setEditingId(null);

        if (data.emailResult && !data.emailResult.ok) {
          showToast({
            tone: "error",
            message: `Assigned ${committee} · ${portfolio}, but allocation email failed: ${data.emailResult.error}`,
          });
        } else if (data.emailResult?.ok) {
          showToast({
            tone: "success",
            message:
              data.emailResult.deliveryMode === "preview"
                ? `Assigned ${committee} · ${portfolio} to ${participant.name} and logged allocation email preview.`
                : `Assigned ${committee} · ${portfolio} and emailed ${participant.email}.`,
          });
        }
      }
    } catch {
      if (!sendEmail) replaceParticipants(snapshot);
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      if (sendEmail) setBusyId(null);
    }
  }

  async function handleMoveToPending(participant: ParticipantDTO) {
    const snapshot = participants;
    const optimisticNow = new Date().toISOString();

    upsertParticipant({
      ...participant,
      portfolio: null,
      portfolioAssignedAt: null,
      portfolioStatus: participant.paymentStatus === "paid" ? "pending" : "none",
      updatedAt: optimisticNow,
    });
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

    try {
      const res = await fetch(
        `/api/participants/${participant.id}/unassign-portfolio`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        replaceParticipants(snapshot);
        showToast({
          tone: "error",
          message: data.error || "Failed to move back to pending",
        });
        return;
      }
      if (data.participant) upsertParticipant(data.participant);
    } catch {
      replaceParticipants(snapshot);
      showToast({ tone: "error", message: "Network error. Please try again." });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#28331f]">
            Portfolio Assignment
          </h1>
          <p className="mt-1 text-sm text-[#4f5b44]">
            Filter by Internal/External and Single/Group delegations, assign
            portfolios, and email official allocations.
          </p>
        </div>
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap text-sm font-medium text-[#5e1412] hover:underline"
        >
          ← Back to Participants
        </Link>
      </div>

      <div className="rounded-2xl border border-[#e4d4b7] bg-white shadow-[0_1px_3px_rgba(40,51,31,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setTab("pending");
                  setEditingId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  tab === "pending"
                    ? "bg-[#5e1412] text-[#fbeed8]"
                    : "bg-[#fbeed8]/70 text-[#28331f] hover:bg-[#fbeed8]"
                }`}
              >
                Pending
                <span className="rounded-full bg-[#fbeed8] px-1.5 py-0.5 text-xs font-semibold text-[#5e1412] tabular-nums">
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
                    ? "bg-[#28331f] text-[#fbeed8]"
                    : "bg-[#fbeed8]/70 text-[#28331f] hover:bg-[#fbeed8]"
                }`}
              >
                Assigned
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                    tab === "assigned"
                      ? "bg-[#3d4d30] text-[#fbeed8]"
                      : "bg-[#e9dcc4] text-[#28331f]"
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
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#28331f] focus:bg-white focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by delegate origin"
              value={originFilter}
              onChange={(e) =>
                setOriginFilter(e.target.value as "all" | DelegateType)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#28331f] focus:bg-white focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none"
            >
              <option value="all">All Origins (Internal &amp; External)</option>
              <option value="internal">Internal Only</option>
              <option value="external">External Only</option>
            </select>

            <select
              aria-label="Filter by delegation type"
              value={delegationFilter}
              onChange={(e) =>
                setDelegationFilter(e.target.value as "all" | DelegationType)
              }
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#28331f] focus:bg-white focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none"
            >
              <option value="all">All Delegations (Single &amp; Group)</option>
              <option value="single">Single Delegate</option>
              <option value="group">Group Delegation</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {!participantsLoaded ? (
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
                  ? "No matching delegates waiting for portfolio assignment."
                  : "No matching portfolios assigned yet."}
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
              const sendChecked = shouldSendEmail(p.id);

              return (
                <div
                  key={p.id}
                  className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 lg:w-64 lg:shrink-0">
                    <p className="truncate text-sm font-semibold text-[#28331f]">
                      {p.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <DelegateTypeBadge type={p.delegateType} />
                      <DelegationTypeBadge type={p.delegationType} />
                      {p.feeAmount !== null && p.feeAmount !== undefined && (
                        <span className="font-mono text-[11px] font-semibold text-[#5e1412] tabular-nums">
                          {formatInr(p.feeAmount)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {p.email}
                    </p>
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
                      className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:flex-nowrap"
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
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#28331f] focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none sm:w-32 sm:shrink-0"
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
                        className="w-full min-w-[160px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#28331f] focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none"
                        required
                      />
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 select-none">
                        <input
                          type="checkbox"
                          checked={sendChecked}
                          onChange={(e) =>
                            setSendEmailFlags((prev) => ({
                              ...prev,
                              [p.id]: e.target.checked,
                            }))
                          }
                          className="h-3.5 w-3.5 rounded border-[#d6c5a7] text-[#5e1412] focus:ring-[#5e1412]"
                        />
                        Send email
                      </label>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="submit"
                          disabled={isBusy}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#5e1412] px-3.5 py-2 text-sm font-medium text-[#fbeed8] transition-colors hover:bg-[#490f0d] disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#fbeed8]" />
                          {isBusy
                            ? sendChecked
                              ? "Sending…"
                              : "Saving…"
                            : tab === "assigned"
                              ? sendChecked
                                ? "Save & Mail"
                                : "Save"
                              : sendChecked
                                ? "Assign & Mail"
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
                          <span className="rounded-md bg-[#28331f] px-2.5 py-1 text-xs font-semibold text-[#fbeed8]">
                            {p.committee}
                          </span>
                          <span className="text-sm font-semibold text-slate-900">
                            {p.portfolio}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 tabular-nums">
                          Assigned {formatDateTime(p.portfolioAssignedAt)}
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] font-medium tabular-nums ${
                            p.portfolioEmailSentCount > 0
                              ? "text-emerald-700"
                              : "text-amber-700"
                          }`}
                        >
                          {p.portfolioEmailSentCount > 0
                            ? `Allocation mail sent ${p.portfolioEmailSentCount}× · ${formatDateTime(p.lastPortfolioEmailSentAt)}`
                            : "Allocation mail not sent yet"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMailModalParticipant(p)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#5e1412] px-3 py-1.5 text-xs font-medium text-[#fbeed8] hover:bg-[#490f0d]"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#fbeed8]" />
                          {p.portfolioEmailSentCount > 0
                            ? "Resend Mail"
                            : "Send Mail"}
                        </button>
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
                            setSendEmailFlags((prev) => ({
                              ...prev,
                              [p.id]: false,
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
                          onClick={() => void handleMoveToPending(p)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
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

      <SendPortfolioEmailModal
        open={mailModalParticipant !== null}
        participant={mailModalParticipant}
        settings={settings}
        emailConfig={emailConfig}
        onClose={() => setMailModalParticipant(null)}
        onSent={({ participant, deliveryMode }) => {
          upsertParticipant(participant);
          markEmailLogsStale();
          showToast({
            tone: "success",
            message:
              deliveryMode === "preview"
                ? `Portfolio allocation email preview logged for ${participant.name}.`
                : `Portfolio allocation email sent to ${participant.email}.`,
          });
        }}
      />
    </div>
  );
}
