"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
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
import { formatInr, formatShortDate, truncateUrl } from "@/lib/format";
import type {
  DelegateType,
  DelegationType,
  ParticipantDTO,
  PaymentStatus,
} from "@/lib/types";
import { useAppContext } from "./AppProvider";
import { EmailHistoryModal } from "./EmailHistoryModal";
import { ParticipantFormModal } from "./ParticipantFormModal";
import { SendEmailModal } from "./SendEmailModal";
import {
  DelegateTypeBadge,
  DelegationTypeBadge,
  PaymentStatusBadge,
  PortfolioStatusBadge,
} from "./StatusBadges";

type FilterTab = "all" | PaymentStatus;

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "mail_sent", label: "Payment Sent" },
  { value: "paid", label: "Paid" },
];

const DELEGATION_SEGMENTS: {
  origin: DelegateType;
  delegation: DelegationType;
  label: string;
}[] = [
  { origin: "internal", delegation: "single", label: "Internal · Single" },
  { origin: "internal", delegation: "group", label: "Internal · Group" },
  { origin: "external", delegation: "single", label: "External · Single" },
  { origin: "external", delegation: "group", label: "External · Group" },
];

export function ParticipantsView() {
  const {
    participants,
    participantsLoaded,
    settings,
    stats,
    emailConfig,
    upsertParticipant,
    removeParticipant,
    replaceParticipants,
    markEmailLogsStale,
    showToast,
  } = useAppContext();

  const [filter, setFilter] = useState<FilterTab>("all");
  const [committeeFilter, setCommitteeFilter] = useState<string>("all");
  const [originFilter, setOriginFilter] = useState<"all" | DelegateType>("all");
  const [delegationFilter, setDelegationFilter] = useState<
    "all" | DelegationType
  >("all");
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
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

  const query = deferredSearch.trim().toLowerCase();

  const { segmentCounts, feesCollected, feesPending } = useMemo(() => {
    const counts: Record<string, { count: number; totalFee: number }> = {
      "internal:single": { count: 0, totalFee: 0 },
      "internal:group": { count: 0, totalFee: 0 },
      "external:single": { count: 0, totalFee: 0 },
      "external:group": { count: 0, totalFee: 0 },
    };
    let collected = 0;
    let pending = 0;

    for (const p of participants) {
      const fee = p.feeAmount ?? 0;
      if (p.paymentStatus === "paid") collected += fee;
      else pending += fee;

      if (p.delegateType && p.delegationType) {
        const key = `${p.delegateType}:${p.delegationType}`;
        if (counts[key]) {
          counts[key].count += 1;
          counts[key].totalFee += fee;
        }
      }
    }

    return {
      segmentCounts: counts,
      feesCollected: collected,
      feesPending: pending,
    };
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (filter !== "all" && p.paymentStatus !== filter) return false;
      if (committeeFilter !== "all" && p.committee !== committeeFilter) {
        return false;
      }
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
        (p.delegationType?.toLowerCase().includes(query) ?? false) ||
        (p.notes?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [
    participants,
    filter,
    committeeFilter,
    originFilter,
    delegationFilter,
    query,
  ]);

  const hasActiveFilters =
    query.length > 0 ||
    filter !== "all" ||
    committeeFilter !== "all" ||
    originFilter !== "all" ||
    delegationFilter !== "all";

  async function handleMarkPaid(participant: ParticipantDTO) {
    const snapshot = participants;
    const optimisticNow = new Date().toISOString();

    upsertParticipant({
      ...participant,
      paymentStatus: "paid",
      paidAt: participant.paidAt ?? optimisticNow,
      portfolioStatus:
        participant.portfolioStatus === "none"
          ? "pending"
          : participant.portfolioStatus,
      updatedAt: optimisticNow,
    });

    showToast({
      tone: "success",
      message: `${participant.name} marked paid and added to Pending Portfolio Assignment.`,
      actionLabel: "Open Portfolio Assignment →",
      actionHref: "/portfolios",
    });

    try {
      const res = await fetch(`/api/participants/${participant.id}/mark-paid`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        replaceParticipants(snapshot);
        showToast({
          tone: "error",
          message: data.error || "Failed to mark payment as done",
        });
        return;
      }
      if (data.participant) upsertParticipant(data.participant);
    } catch {
      replaceParticipants(snapshot);
      showToast({ tone: "error", message: "Network error. Please try again." });
    }
  }

  async function handleUnmarkPaid(participant: ParticipantDTO) {
    const snapshot = participants;
    const optimisticNow = new Date().toISOString();

    upsertParticipant({
      ...participant,
      paymentStatus: participant.lastEmailSentAt ? "mail_sent" : "draft",
      paidAt: null,
      portfolioStatus: "none",
      updatedAt: optimisticNow,
    });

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
        replaceParticipants(snapshot);
        showToast({
          tone: "error",
          message: data.error || "Could not revert payment status",
        });
        return;
      }
      if (data.participant) upsertParticipant(data.participant);
      showToast({
        tone: "info",
        message: `Reverted payment status for ${participant.name}.`,
      });
    } catch {
      replaceParticipants(snapshot);
      showToast({ tone: "error", message: "Network error. Please try again." });
    }
  }

  async function handleDelete(participant: ParticipantDTO) {
    const snapshot = participants;
    setConfirmDeleteId(null);
    removeParticipant(participant.id);

    try {
      const res = await fetch(`/api/participants/${participant.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        replaceParticipants(snapshot);
        showToast({
          tone: "error",
          message: data.error || "Failed to delete participant",
        });
        return;
      }
      showToast({
        tone: "info",
        message: `Removed ${participant.name}.`,
      });
    } catch {
      replaceParticipants(snapshot);
      showToast({ tone: "error", message: "Network error. Please try again." });
    }
  }

  async function handleCopyLink(participant: ParticipantDTO) {
    try {
      await navigator.clipboard.writeText(participant.paymentLink);
      setCopiedId(participant.id);
      setTimeout(
        () => setCopiedId((prev) => (prev === participant.id ? null : prev)),
        1600
      );
    } catch {
      showToast({ tone: "error", message: "Could not copy confirmation link." });
    }
  }

  function handleSegmentClick(
    origin: DelegateType,
    delegation: DelegationType
  ) {
    if (originFilter === origin && delegationFilter === delegation) {
      setOriginFilter("all");
      setDelegationFilter("all");
      return;
    }
    setOriginFilter(origin);
    setDelegationFilter(delegation);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#28331f]">
            Participants &amp; Payments
          </h1>
          <p className="mt-1 text-sm text-[#4f5b44]">
            Track Internal/External &amp; Single/Group delegations, email bank
            details with the exact fee payable at once, and confirm payments.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setFormModal({ open: true, mode: "create", participant: null })
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#5e1412] px-4 py-2.5 text-sm font-medium text-[#fbeed8] shadow-sm transition-colors hover:bg-[#490f0d]"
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
          className="rounded-xl border border-[#e4d4b7] bg-white p-4 text-left shadow-[0_1px_2px_rgba(40,51,31,0.04)] transition-colors hover:border-[#28331f]/40"
        >
          <p className="text-xs font-medium text-[#546049]">Total Entries</p>
          <p className="mt-1.5 text-2xl font-semibold text-[#28331f] tabular-nums">
            {stats.total}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {stats.draft} draft · {formatInr(feesCollected + feesPending)} total
          </p>
        </button>

        <button
          type="button"
          onClick={() => setFilter("mail_sent")}
          className="rounded-xl border border-[#e4d4b7] bg-white p-4 text-left shadow-[0_1px_2px_rgba(40,51,31,0.04)] transition-colors hover:border-sky-300"
        >
          <p className="text-xs font-medium text-[#546049]">
            Awaiting Payment
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-sky-700 tabular-nums">
            {stats.mailSent}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {formatInr(feesPending)} pending
          </p>
        </button>

        <Link
          href="/portfolios"
          className="rounded-xl border border-[#dec49d] bg-[#fbeed8]/70 p-4 text-left shadow-[0_1px_2px_rgba(40,51,31,0.04)] transition-colors hover:border-[#5e1412]/50"
        >
          <p className="text-xs font-medium text-[#5e1412]">
            Pending Portfolio
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-[#5e1412] tabular-nums">
            {stats.portfolioPending}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-[#5e1412]/90">
            Assign queue <ArrowRight className="h-3 w-3" />
          </p>
        </Link>

        <Link
          href="/portfolios?tab=assigned"
          className="rounded-xl border border-[#e4d4b7] bg-white p-4 text-left shadow-[0_1px_2px_rgba(40,51,31,0.04)] transition-colors hover:border-emerald-300"
        >
          <p className="text-xs font-medium text-[#546049]">
            Portfolios Assigned
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-700 tabular-nums">
            {stats.portfolioAssigned}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {formatInr(feesCollected)} collected
          </p>
        </Link>
      </div>

      {/* Delegation Separation Strip (click to filter) */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {DELEGATION_SEGMENTS.map(({ origin, delegation, label }) => {
          const active =
            originFilter === origin && delegationFilter === delegation;
          const bucket = segmentCounts[`${origin}:${delegation}`];
          return (
            <button
              key={`${origin}:${delegation}`}
              type="button"
              onClick={() => handleSegmentClick(origin, delegation)}
              className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                active
                  ? origin === "internal"
                    ? "border-[#28331f] bg-[#28331f] text-[#fbeed8]"
                    : "border-[#5e1412] bg-[#5e1412] text-[#fbeed8]"
                  : "border-[#e4d4b7] bg-[#fffcf6] text-[#28331f] hover:border-[#28331f]/40 hover:bg-[#fbeed8]/60"
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`truncate text-[11px] font-semibold tracking-wide uppercase ${
                    active ? "text-[#fbeed8]/85" : "text-[#546049]"
                  }`}
                >
                  {label}
                </p>
                <p
                  className={`mt-0.5 font-mono text-xs tabular-nums ${
                    active ? "text-[#fbeed8]/90" : "text-slate-500"
                  }`}
                >
                  {formatInr(bucket.totalFee)}
                </p>
              </div>
              <span
                className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-sm font-bold tabular-nums ${
                  active
                    ? "bg-[#fbeed8] text-[#28331f]"
                    : "bg-[#fbeed8] text-[#5e1412]"
                }`}
              >
                {bucket.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="rounded-2xl border border-[#e4d4b7] bg-white shadow-[0_1px_3px_rgba(40,51,31,0.04)]">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
                        ? "bg-[#28331f] text-[#fbeed8]"
                        : "bg-[#fbeed8]/70 text-[#28331f] hover:bg-[#fbeed8]"
                    }`}
                  >
                    {tab.label}
                    <span
                      className={`tabular-nums ${
                        active ? "text-[#fbeed8]/70" : "text-[#546049]"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-60 lg:shrink-0">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search delegates…"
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

            <select
              aria-label="Filter by committee"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-[#28331f] focus:bg-white focus:ring-2 focus:ring-[#28331f]/20 focus:outline-none"
            >
              <option value="all">All Committees</option>
              {COMMITTEES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setOriginFilter("all");
                  setDelegationFilter("all");
                  setCommitteeFilter("all");
                  setSearchInput("");
                }}
                className="text-xs font-semibold text-[#5e1412] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {!participantsLoaded ? (
            <div className="space-y-3 p-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : filteredParticipants.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-900">
                {hasActiveFilters
                  ? "No participants match your filter."
                  : "No participants added yet."}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {hasActiveFilters
                  ? "Try clearing filters or switching tabs."
                  : "Add your first participant to send them bank details, exact fee payable, and the confirmation form link."}
              </p>
              {!hasActiveFilters && (
                <button
                  type="button"
                  onClick={() =>
                    setFormModal({
                      open: true,
                      mode: "create",
                      participant: null,
                    })
                  }
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#5e1412] px-4 py-2 text-sm font-medium text-[#fbeed8] hover:bg-[#490f0d]"
                >
                  <Plus className="h-4 w-4" />
                  Add First Participant
                </button>
              )}
            </div>
          ) : (
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-[#fbeed8]/40 text-[11px] font-semibold tracking-wider text-[#546049] uppercase">
                  <th className="px-4 py-3">Participant &amp; Category</th>
                  <th className="px-3 py-3">Contact &amp; Confirmation Form</th>
                  <th className="px-3 py-3 whitespace-nowrap">Fee &amp; Payment</th>
                  <th className="px-3 py-3 whitespace-nowrap">Portfolio</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredParticipants.map((p) => {
                  const confirmingDelete = confirmDeleteId === p.id;
                  return (
                    <tr
                      key={p.id}
                      className="align-top transition-colors hover:bg-[#fbeed8]/25"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#28331f]">{p.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {p.committee && (
                            <span className="inline-flex items-center rounded bg-[#28331f] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#fbeed8]">
                              {p.committee}
                            </span>
                          )}
                          <DelegateTypeBadge type={p.delegateType} />
                          <DelegationTypeBadge type={p.delegationType} />
                        </div>
                        {p.notes && (
                          <p className="mt-1 max-w-[200px] truncate text-xs text-slate-500">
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
                            className="inline-flex max-w-[190px] items-center gap-1 truncate text-xs font-medium text-[#5e1412] hover:underline"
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
                        <p className="mb-1 font-mono text-sm font-bold text-[#5e1412] tabular-nums">
                          {formatInr(p.feeAmount)}
                        </p>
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
                            className="mt-1 block whitespace-nowrap text-[11px] font-semibold text-[#5e1412] hover:underline"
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
                                onClick={() => void handleDelete(p)}
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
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
                                  onClick={() => setSendModalParticipant(p)}
                                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#5e1412] px-2.5 py-1.5 text-xs font-medium text-[#fbeed8] transition-colors hover:bg-[#490f0d]"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  Send Mail
                                </button>
                              )}

                              {p.paymentStatus === "mail_sent" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => void handleMarkPaid(p)}
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Mark Paid
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setSendModalParticipant(p)}
                                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    title="Resend payment email"
                                  >
                                    <Send className="h-3.5 w-3.5 text-slate-500" />
                                  </button>
                                </>
                              )}

                              {p.paymentStatus === "draft" && (
                                <button
                                  type="button"
                                  onClick={() => void handleMarkPaid(p)}
                                  className="shrink-0 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                                  title="Mark payment done directly"
                                >
                                  Mark Paid
                                </button>
                              )}

                              {p.paymentStatus === "paid" &&
                                p.portfolioStatus === "pending" && (
                                  <button
                                    type="button"
                                    onClick={() => void handleUnmarkPaid(p)}
                                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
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
        onSuccess={({ participant, emailResult, action }) => {
          upsertParticipant(participant);
          if (emailResult) markEmailLogsStale();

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
                  : `Saved ${participant.name} and sent payment email.`,
            });
          } else {
            showToast({
              tone: "success",
              message: `Added ${participant.name} as draft.`,
            });
          }
        }}
      />

      <SendEmailModal
        open={sendModalParticipant !== null}
        participant={sendModalParticipant}
        settings={settings}
        emailConfig={emailConfig}
        onClose={() => setSendModalParticipant(null)}
        onSent={({ participant, deliveryMode }) => {
          upsertParticipant(participant);
          markEmailLogsStale();
          showToast({
            tone: "success",
            message:
              deliveryMode === "preview"
                ? `Email preview logged for ${participant.name}. Marked Payment Sent.`
                : `Payment email sent to ${participant.email}.`,
          });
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
