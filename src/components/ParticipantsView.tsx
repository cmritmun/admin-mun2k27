"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  History,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { COMMITTEES } from "@/lib/committees";
import { formatShortDate, truncateUrl } from "@/lib/format";
import type {
  ParticipantDTO,
  PaymentStatus,
  SettingsDTO,
} from "@/lib/types";
import { useAppContext } from "./AppProvider";
import { EmailHistoryModal } from "./EmailHistoryModal";
import { ParticipantFormModal } from "./ParticipantFormModal";
import { SendEmailModal } from "./SendEmailModal";
import { PaymentStatusBadge, PortfolioStatusBadge } from "./StatusBadges";

type FilterTab = "all" | PaymentStatus;

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "mail_sent", label: "Payment Sent" },
  { value: "paid", label: "Paid" },
];

export function ParticipantsView() {
  const { stats, emailConfig, setStats, setEmailConfig, showToast } =
    useAppContext();

  const [participants, setParticipants] = useState<ParticipantDTO[]>([]);
  const [settings, setSettings] = useState<SettingsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [committeeFilter, setCommitteeFilter] = useState<string>("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    participant: ParticipantDTO | null;
  }>({ open: false, mode: "create", participant: null });

  const [sendModalParticipant, setSendModalParticipant] =
    useState<ParticipantDTO | null>(null);
  const [historyParticipant, setHistoryParticipant] =
    useState<ParticipantDTO | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadParticipants = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter !== "all") params.set("status", filter);
      if (committeeFilter !== "all") params.set("committee", committeeFilter);
      if (query) params.set("q", query);
      const res = await fetch(`/api/participants?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to load participants",
        });
        return;
      }
      setParticipants(data.participants ?? []);
      if (data.stats) setStats(data.stats);
      if (data.emailConfig) setEmailConfig(data.emailConfig);
    } catch {
      showToast({
        tone: "error",
        message: "Unable to load participants right now.",
      });
    } finally {
      setLoading(false);
    }
  }, [filter, committeeFilter, query, setEmailConfig, setStats, showToast]);

  useEffect(() => {
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.settings) setSettings(data.settings);
        if (data.emailConfig) setEmailConfig(data.emailConfig);
      })
      .catch(() => {
        // Ignore silent settings failure
      });
    return () => {
      active = false;
    };
  }, [setEmailConfig]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    if (committeeFilter !== "all") params.set("committee", committeeFilter);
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
            message: data.error || "Failed to load participants",
          });
          return;
        }
        setParticipants(data.participants ?? []);
        if (data.stats) setStats(data.stats);
        if (data.emailConfig) setEmailConfig(data.emailConfig);
      })
      .catch(() => {
        if (active) {
          showToast({
            tone: "error",
            message: "Unable to load participants right now.",
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filter, committeeFilter, query, setEmailConfig, setStats, showToast]);

  async function handleMarkPaid(participant: ParticipantDTO) {
    setBusyId(participant.id);
    try {
      const res = await fetch(`/api/participants/${participant.id}/mark-paid`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to mark payment as done",
        });
        return;
      }
      if (data.stats) setStats(data.stats);
      showToast({
        tone: "success",
        message: `${participant.name} marked paid and added to Pending Portfolio Assignment.`,
        actionLabel: "Open Portfolio Assignment →",
        actionHref: "/portfolios",
      });
      await loadParticipants();
    } catch {
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleUnmarkPaid(participant: ParticipantDTO) {
    setBusyId(participant.id);
    try {
      const res = await fetch(
        `/api/participants/${participant.id}/unmark-paid`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ force: false }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Could not revert payment status",
        });
        return;
      }
      if (data.stats) setStats(data.stats);
      showToast({
        tone: "info",
        message: `Reverted payment status for ${participant.name}.`,
      });
      await loadParticipants();
    } catch {
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(participant: ParticipantDTO) {
    setBusyId(participant.id);
    try {
      const res = await fetch(`/api/participants/${participant.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          tone: "error",
          message: data.error || "Failed to delete participant",
        });
        return;
      }
      if (data.stats) setStats(data.stats);
      setConfirmDeleteId(null);
      showToast({
        tone: "info",
        message: `Removed ${participant.name}.`,
      });
      await loadParticipants();
    } catch {
      showToast({ tone: "error", message: "Network error. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyLink(participant: ParticipantDTO) {
    try {
      await navigator.clipboard.writeText(participant.paymentLink);
      setCopiedId(participant.id);
      setTimeout(() => setCopiedId((prev) => (prev === participant.id ? null : prev)), 1600);
    } catch {
      showToast({ tone: "error", message: "Could not copy payment link." });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Participants &amp; Payments
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Add participants, email bank transfer instructions &amp; the
            confirmation form link, and mark verified payments to queue them for
            portfolio assignment.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setFormModal({ open: true, mode: "create", participant: null })
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0f172a] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Add Participant
        </button>
      </div>

      {/* Preview Mode Notice */}
      {emailConfig?.mode === "preview" && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-xs leading-relaxed sm:text-sm">
              <strong>Preview Mode:</strong>{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                SMTP_USER
              </code>{" "}
              /{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
                SMTP_PASS
              </code>{" "}
              not configured. Sending records the email in{" "}
              <Link href="/logs" className="font-semibold underline">
                Email Log
              </Link>{" "}
              without delivering to an external inbox.
            </p>
          </div>
          <Link
            href="/settings"
            className="shrink-0 text-xs font-semibold text-amber-900 hover:underline"
          >
            Setup guide →
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-slate-300"
        >
          <p className="text-xs font-medium text-slate-500">Total Added</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {stats.draft} draft
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter("mail_sent")}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-sky-300"
        >
          <p className="text-xs font-medium text-slate-500">
            Awaiting Payment
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-sky-700 tabular-nums">
            {stats.mailSent}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">Payment link sent</p>
        </button>

        <Link
          href="/portfolios"
          className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-amber-300"
        >
          <p className="text-xs font-medium text-amber-800">
            Pending Portfolio
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-amber-900 tabular-nums">
            {stats.portfolioPending}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-700">
            Assign queue <ArrowRight className="h-3 w-3" />
          </p>
        </Link>

        <Link
          href="/portfolios?tab=assigned"
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-indigo-300"
        >
          <p className="text-xs font-medium text-slate-500">
            Portfolios Assigned
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-indigo-700 tabular-nums">
            {stats.portfolioAssigned}
          </p>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {stats.paid} total paid
          </p>
        </Link>
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.value;
              const count =
                tab.value === "all"
                  ? stats.total
                  : tab.value === "draft"
                    ? stats.draft
                    : tab.value === "mail_sent"
                      ? stats.mailSent
                      : stats.paid;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setFilter(tab.value)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#0f172a] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`tabular-nums ${
                      active ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center lg:shrink-0">
            <select
              aria-label="Filter by committee"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
            >
              <option value="all">All Committees</option>
              {COMMITTEES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search delegates…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="space-y-3 p-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : participants.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-900">
                {query || filter !== "all"
                  ? "No participants match your filter."
                  : "No participants added yet."}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {query || filter !== "all"
                  ? "Try clearing the search or switching tabs."
                  : "Add your first participant to send them a payment link."}
              </p>
              {!query && filter === "all" && (
                <button
                  type="button"
                  onClick={() =>
                    setFormModal({
                      open: true,
                      mode: "create",
                      participant: null,
                    })
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                >
                  <Plus className="h-4 w-4" />
                  Add First Participant
                </button>
              )}
            </div>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-3 py-3">Contact &amp; Confirmation Form</th>
                  <th className="px-3 py-3 whitespace-nowrap">Payment</th>
                  <th className="px-3 py-3 whitespace-nowrap">Portfolio</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {participants.map((p) => {
                  const isBusy = busyId === p.id;
                  const confirmingDelete = confirmDeleteId === p.id;
                  return (
                    <tr
                      key={p.id}
                      className="align-top transition-colors hover:bg-slate-50/60"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900">{p.name}</p>
                        {p.committee && (
                          <span className="mt-1 inline-flex items-center rounded bg-[#06332d] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#f3d284]">
                            {p.committee}
                          </span>
                        )}
                        {p.notes && (
                          <p className="mt-1 max-w-[180px] truncate text-xs text-slate-500">
                            {p.notes}
                          </p>
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        <p className="text-slate-700">{p.email}</p>
                        <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                          {p.phone}
                        </p>
                        <div className="mt-1 flex items-center gap-1">
                          <a
                            href={p.paymentLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex max-w-[190px] items-center gap-1 truncate text-xs font-medium text-blue-700 hover:underline"
                            title={p.paymentLink}
                          >
                            <span className="truncate">
                              {truncateUrl(p.paymentLink, 28)}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleCopyLink(p)}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Copy confirmation form link"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <PaymentStatusBadge status={p.paymentStatus} />
                        <p className="mt-1 whitespace-nowrap text-[11px] text-slate-400 tabular-nums">
                          {p.paymentStatus === "paid" && p.paidAt
                            ? `Paid ${formatShortDate(p.paidAt)}`
                            : p.lastEmailSentAt
                              ? `Sent ${p.emailSentCount}× · ${formatShortDate(p.lastEmailSentAt)}`
                              : `Added ${formatShortDate(p.createdAt)}`}
                        </p>
                      </td>

                      <td className="px-3 py-3.5">
                        <PortfolioStatusBadge
                          status={p.portfolioStatus}
                          committee={p.committee}
                          portfolio={p.portfolio}
                        />
                        {p.portfolioStatus === "pending" && (
                          <Link
                            href="/portfolios"
                            className="mt-1 block whitespace-nowrap text-[11px] font-semibold text-amber-700 hover:underline"
                          >
                            Assign now →
                          </Link>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                          {confirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleDelete(p)}
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {p.paymentStatus === "draft" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setSendModalParticipant(p)}
                                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  Send Mail
                                </button>
                              )}

                              {p.paymentStatus === "mail_sent" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleMarkPaid(p)}
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Mark Paid
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setSendModalParticipant(p)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                    title="Resend payment email"
                                  >
                                    <Send className="h-3.5 w-3.5 text-slate-500" />
                                  </button>
                                </>
                              )}

                              {p.paymentStatus === "draft" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleMarkPaid(p)}
                                  className="shrink-0 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                                  title="Mark payment done directly"
                                >
                                  Mark Paid
                                </button>
                              )}

                              {p.paymentStatus === "paid" &&
                                p.portfolioStatus === "pending" && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleUnmarkPaid(p)}
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                    title="Undo paid status"
                                  >
                                    <Undo2 className="h-3.5 w-3.5" />
                                    Undo Paid
                                  </button>
                                )}

                              {(p.emailSentCount > 0 ||
                                p.portfolioEmailSentCount > 0) && (
                                <button
                                  type="button"
                                  onClick={() => setHistoryParticipant(p)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                  title="Email history"
                                >
                                  <History className="h-4 w-4" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  setFormModal({
                                    open: true,
                                    mode: "edit",
                                    participant: p,
                                  })
                                }
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                title="Edit participant"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                title="Delete participant"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modals */}
      <ParticipantFormModal
        open={formModal.open}
        mode={formModal.mode}
        participant={formModal.participant}
        defaultPaymentLink={settings?.defaultPaymentLink ?? ""}
        emailConfig={emailConfig}
        onClose={() =>
          setFormModal({ open: false, mode: "create", participant: null })
        }
        onSuccess={({ participant, stats: nextStats, emailResult, action }) => {
          if (nextStats) setStats(nextStats);
          if (action === "edit") {
            showToast({
              tone: "success",
              message: `Updated ${participant.name}.`,
            });
          } else if (emailResult && !emailResult.ok) {
            showToast({
              tone: "error",
              message: `Saved ${participant.name} as draft, but email failed: ${emailResult.error}`,
            });
          } else if (emailResult && emailResult.ok) {
            showToast({
              tone: "success",
              message:
                emailResult.deliveryMode === "preview"
                  ? `Saved ${participant.name} and logged payment email preview.`
                  : `Saved ${participant.name} and sent payment link email.`,
            });
          } else {
            showToast({
              tone: "success",
              message: `Added ${participant.name} as draft.`,
            });
          }
          void loadParticipants();
        }}
      />

      <SendEmailModal
        open={sendModalParticipant !== null}
        participant={sendModalParticipant}
        settings={settings}
        emailConfig={emailConfig}
        onClose={() => setSendModalParticipant(null)}
        onSent={({ participant, stats: nextStats, deliveryMode }) => {
          if (nextStats) setStats(nextStats);
          showToast({
            tone: "success",
            message:
              deliveryMode === "preview"
                ? `Email preview logged for ${participant.name}. Marked Payment Sent.`
                : `Payment link sent to ${participant.email}.`,
          });
          void loadParticipants();
        }}
      />

      <EmailHistoryModal
        open={historyParticipant !== null}
        participant={historyParticipant}
        onClose={() => setHistoryParticipant(null)}
      />
    </div>
  );
}
