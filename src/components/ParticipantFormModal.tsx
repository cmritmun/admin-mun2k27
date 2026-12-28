"use client";

import { useState } from "react";
import { Mail, Save, Send } from "lucide-react";
import { COMMITTEES, COMMITTEE_FULL_NAMES } from "@/lib/committees";
import { Modal } from "./Modal";
import type { EmailConfigDTO, ParticipantDTO, StatsDTO } from "@/lib/types";

interface ParticipantFormSuccessPayload {
  participant: ParticipantDTO;
  stats?: StatsDTO;
  emailResult?: {
    ok: boolean;
    deliveryMode?: string;
    status?: string;
    error?: string;
  } | null;
  action: "create" | "edit";
}

function ParticipantFormBody({
  mode,
  participant,
  defaultPaymentLink,
  emailConfig,
  onClose,
  onSuccess,
}: {
  mode: "create" | "edit";
  participant: ParticipantDTO | null;
  defaultPaymentLink: string;
  emailConfig: EmailConfigDTO | null;
  onClose: () => void;
  onSuccess: (payload: ParticipantFormSuccessPayload) => void;
}) {
  const [name, setName] = useState(
    mode === "edit" && participant ? participant.name : ""
  );
  const [email, setEmail] = useState(
    mode === "edit" && participant ? participant.email : ""
  );
  const [phone, setPhone] = useState(
    mode === "edit" && participant ? participant.phone : ""
  );
  const [committee, setCommittee] = useState(
    mode === "edit" && participant ? (participant.committee ?? "") : ""
  );
  const [paymentLink, setPaymentLink] = useState(
    mode === "edit" && participant
      ? participant.paymentLink
      : defaultPaymentLink
  );
  const [notes, setNotes] = useState(
    mode === "edit" && participant ? (participant.notes ?? "") : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<"draft" | "send" | "save" | null>(
    null
  );

  async function handleSubmit(sendImmediately: boolean) {
    setError(null);
    if (!committee) {
      setError("Please select a committee.");
      return;
    }

    setSubmitting(
      mode === "edit" ? "save" : sendImmediately ? "send" : "draft"
    );

    try {
      const url =
        mode === "edit" && participant
          ? `/api/participants/${participant.id}`
          : "/api/participants";
      const method = mode === "edit" ? "PATCH" : "POST";

      const payload =
        mode === "edit"
          ? { name, email, phone, committee, paymentLink, notes: notes || null }
          : {
              name,
              email,
              phone,
              committee,
              paymentLink,
              notes,
              sendImmediately,
            };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      onSuccess({
        participant: data.participant,
        stats: data.stats,
        emailResult: data.emailResult ?? null,
        action: mode,
      });
      onClose();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(null);
    }
  }

  const isPreview = emailConfig?.mode === "preview";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit(false);
      }}
      className="space-y-4"
    >
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="participant-name"
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Full Name <span className="text-red-500">*</span>
        </label>
        <input
          id="participant-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Aarav Sharma"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="participant-email"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            id="participant-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="participant-phone"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Phone Number <span className="text-red-500">*</span>
          </label>
          <input
            id="participant-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="participant-committee"
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Committee <span className="text-red-500">*</span>
        </label>
        <select
          id="participant-committee"
          required
          value={committee}
          onChange={(e) => setCommittee(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
        >
          <option value="">Select committee…</option>
          {COMMITTEES.map((code) => (
            <option key={code} value={code}>
              {code} — {COMMITTEE_FULL_NAMES[code]}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">
          Included in the initial email alongside bank transfer details.
        </p>
      </div>

      <div>
        <label
          htmlFor="participant-link"
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Payment Confirmation Form Link <span className="text-red-500">*</span>
        </label>
        <input
          id="participant-link"
          type="url"
          required
          value={paymentLink}
          onChange={(e) => setPaymentLink(e.target.value)}
          placeholder="https://forms.gle/dBmouCByCr2F6nbo8"
          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
        />
        <p className="mt-1 text-xs text-slate-500">
          Bank transfer details from Settings are automatically attached inside
          the email only.
        </p>
      </div>

      <div>
        <label
          htmlFor="participant-notes"
          className="mb-1.5 block text-xs font-semibold text-slate-700"
        >
          Notes <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <textarea
          id="participant-notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Institution, delegation type, referral, etc."
          className="w-full resize-none rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting !== null}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        {mode === "edit" ? (
          <button
            type="button"
            disabled={submitting !== null}
            onClick={() => void handleSubmit(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#28331f] px-4 py-2 text-sm font-medium text-[#fbeed8] transition-colors hover:bg-[#354329] disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {submitting === "save" ? "Saving…" : "Save Changes"}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => void handleSubmit(false)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <Mail className="h-4 w-4 text-slate-500" />
              {submitting === "draft" ? "Saving…" : "Save Draft"}
            </button>
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => void handleSubmit(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5e1412] px-4 py-2 text-sm font-medium text-[#fbeed8] transition-colors hover:bg-[#490f0d] disabled:opacity-50"
            >
              <Send className="h-4 w-4 text-[#fbeed8]" />
              {submitting === "send"
                ? "Sending…"
                : isPreview
                  ? "Save & Log Preview"
                  : "Save & Send Email"}
            </button>
          </>
        )}
      </div>
    </form>
  );
}

export function ParticipantFormModal({
  open,
  mode,
  participant,
  defaultPaymentLink,
  emailConfig,
  onClose,
  onSuccess,
}: {
  open: boolean;
  mode: "create" | "edit";
  participant: ParticipantDTO | null;
  defaultPaymentLink: string;
  emailConfig: EmailConfigDTO | null;
  onClose: () => void;
  onSuccess: (payload: ParticipantFormSuccessPayload) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "edit" ? "Edit Participant" : "Add Participant"}
      description={
        mode === "edit"
          ? "Update participant contact details, committee, or payment link."
          : "Enter delegate details, assign their committee, and share their payment link."
      }
    >
      {open && (
        <ParticipantFormBody
          key={`${mode}-${participant?.id ?? "new"}-${defaultPaymentLink}`}
          mode={mode}
          participant={participant}
          defaultPaymentLink={defaultPaymentLink}
          emailConfig={emailConfig}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Modal>
  );
}
