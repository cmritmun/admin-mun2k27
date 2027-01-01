"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Send } from "lucide-react";
import { buildPreviewPortfolioEmail } from "@/lib/email-preview";
import type {
  EmailConfigDTO,
  ParticipantDTO,
  SettingsDTO,
  StatsDTO,
} from "@/lib/types";
import { Modal } from "./Modal";

export function SendPortfolioEmailModal({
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
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const preview = useMemo(() => {
    if (!participant || !settings || !participant.committee || !participant.portfolio) {
      return null;
    }
    return buildPreviewPortfolioEmail(
      settings.portfolioEmailSubjectTemplate,
      settings.portfolioEmailBodyTemplate,
      {
        name: participant.name,
        email: participant.email,
        phone: participant.phone,
        committee: participant.committee,
        delegateType: participant.delegateType,
        delegationType: participant.delegationType,
        feeAmount: participant.feeAmount,
        portfolio: participant.portfolio,
        eventName: settings.eventName,
      },
      settings.bannerUrl
    );
  }, [participant, settings]);

  if (!participant) return null;

  const isPreview = emailConfig?.mode === "preview";
  const isResend = participant.portfolioEmailSentCount > 0;

  async function handleSend() {
    if (!participant) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch(
        `/api/participants/${participant.id}/send-portfolio-email`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send portfolio allocation email.");
        return;
      }
      onSent({
        participant: data.participant,
        stats: data.stats,
        deliveryMode: data.delivery?.deliveryMode ?? "preview",
      });
      onClose();
    } catch {
      setError("Network error while sending portfolio allocation email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isResend
          ? "Resend Portfolio Allocation Email"
          : "Send Portfolio Allocation Email"
      }
      description={`To ${participant.name} <${participant.email}> · ${participant.committee ?? ""} · ${participant.portfolio ?? ""}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {isPreview && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="leading-relaxed">
              <strong>Preview Mode active:</strong>{" "}
              <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                SMTP_PASS
              </code>{" "}
              is not configured, so this will log the preview without sending an
              external email.
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {preview && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <div className="border-b border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Subject:</span>{" "}
              {preview.subject}
            </div>
            <iframe
              title="Portfolio allocation email preview"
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
            type="button"
            disabled={sending}
            onClick={() => void handleSend()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5e1412] px-4 py-2 text-sm font-medium text-[#fbeed8] hover:bg-[#490f0d] disabled:opacity-50"
          >
            <Send className="h-4 w-4 text-[#fbeed8]" />
            {sending
              ? "Sending…"
              : isPreview
                ? "Log Preview Email"
                : isResend
                  ? "Resend Allocation Email"
                  : "Send Allocation Email"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
