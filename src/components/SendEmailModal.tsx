"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Send } from "lucide-react";
import { COMMITTEES, COMMITTEE_FULL_NAMES } from "@/lib/committees";
import { buildPreviewEmail } from "@/lib/email-preview";
import type {
  EmailConfigDTO,
  ParticipantDTO,
  SettingsDTO,
  StatsDTO,
} from "@/lib/types";
import { Modal } from "./Modal";

function SendEmailFormBody({
  participant,
  settings,
  emailConfig,
  onClose,
  onSent,
}: {
  participant: ParticipantDTO;
  settings: SettingsDTO | null;
  emailConfig: EmailConfigDTO | null;
  onClose: () => void;
  onSent: (payload: {
    participant: ParticipantDTO;
    stats?: StatsDTO;
    deliveryMode: "smtp" | "preview";
  }) => void;
}) {
  const [committee, setCommittee] = useState(participant.committee ?? "");
  const [paymentLink, setPaymentLink] = useState(participant.paymentLink);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const preview = useMemo(() => {
    if (!settings) return null;
    return buildPreviewEmail(
      settings.emailSubjectTemplate,
      settings.emailBodyTemplate,
      {
        name: participant.name,
        email: participant.email,
        phone: participant.phone,
        committee: committee || participant.committee || "",
        paymentLink: paymentLink || participant.paymentLink,
        eventName: settings.eventName,
        bankName: settings.bankName,
        accountName: settings.accountName,
        accountNumber: settings.accountNumber,
        ifscCode: settings.ifscCode,
      },
      settings.bannerUrl
    );
  }, [participant, settings, paymentLink, committee]);

  const isPreview = emailConfig?.mode === "preview";
  const isResend = participant.emailSentCount > 0;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!committee) {
      setError("Please select a committee before sending.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch(`/api/participants/${participant.id}/send-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentLink, committee }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send email");
        return;
      }

      onSent({
        participant: data.participant,
        stats: data.stats,
        deliveryMode: data.delivery?.deliveryMode ?? "preview",
      });
      onClose();
    } catch {
      setError("Network error while sending email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSend} className="space-y-4">
      {isPreview && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="leading-relaxed">
            <strong>Preview Mode active:</strong>{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              SMTP_PASS
            </code>{" "}
            is not set yet, so this will log the rendered email in Email Log and
            advance the participant to <strong>Payment Sent</strong> without
            sending an external email.
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
        <div>
          <label
            htmlFor="send-committee"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Committee
          </label>
          <select
            id="send-committee"
            required
            value={committee}
            onChange={(e) => setCommittee(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          >
            <option value="">Select…</option>
            {COMMITTEES.map((code) => (
              <option key={code} value={code} title={COMMITTEE_FULL_NAMES[code]}>
                {code}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="send-payment-link"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Confirmation Form Link
          </label>
          <input
            id="send-payment-link"
            type="url"
            required
            value={paymentLink}
            onChange={(e) => setPaymentLink(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
          />
        </div>
      </div>

      {preview && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <div className="border-b border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Subject:</span>{" "}
            {preview.subject}
          </div>
          <iframe
            title="Formal payment email preview"
            sandbox=""
            srcDoc={preview.html}
            className="h-[460px] w-full bg-[#fbeed8]"
          />
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onClose}
          disabled={sending}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-lg bg-[#5e1412] px-4 py-2 text-sm font-medium text-[#fbeed8] hover:bg-[#490f0d] disabled:opacity-50"
        >
          <Send className="h-4 w-4 text-[#fbeed8]" />
          {sending
            ? "Sending…"
            : isPreview
              ? isResend
                ? "Log Preview Again"
                : "Log Preview & Mark Sent"
              : isResend
                ? "Resend Email"
                : "Send Email"}
        </button>
      </div>
    </form>
  );
}

export function SendEmailModal({
  open,
  participant,
  settings,
  emailConfig,
  onClose,
  onSent,
}: {
  open: boolean;
  participant: ParticipantDTO | null;
  settings: SettingsDTO | null;
  emailConfig: EmailConfigDTO | null;
  onClose: () => void;
  onSent: (payload: {
    participant: ParticipantDTO;
    stats?: StatsDTO;
    deliveryMode: "smtp" | "preview";
  }) => void;
}) {
  const isResend = (participant?.emailSentCount ?? 0) > 0;

  return (
    <Modal
      open={open && participant !== null}
      onClose={onClose}
      title={isResend ? "Resend Payment Email" : "Send Formal Payment Email"}
      description={
        participant ? `To ${participant.name} <${participant.email}>` : undefined
      }
      maxWidthClass="max-w-3xl"
    >
      {open && participant && (
        <SendEmailFormBody
          key={`${participant.id}-${participant.paymentLink}-${participant.committee ?? ""}`}
          participant={participant}
          settings={settings}
          emailConfig={emailConfig}
          onClose={onClose}
          onSent={onSent}
        />
      )}
    </Modal>
  );
}
