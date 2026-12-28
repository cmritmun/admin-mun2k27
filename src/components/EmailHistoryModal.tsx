"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/format";
import type { EmailLogDTO, ParticipantDTO } from "@/lib/types";
import { Modal } from "./Modal";
import { EmailLogStatusBadge } from "./StatusBadges";

function EmailHistoryBody({ participantId }: { participantId: string }) {
  const [logs, setLogs] = useState<EmailLogDTO[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/email-logs?participantId=${participantId}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const rows: EmailLogDTO[] = data.logs ?? [];
        setLogs(rows);
        if (rows[0]) setSelectedId(rows[0].id);
      })
      .catch(() => {
        if (active) setLogs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [participantId]);

  const selectedLog = logs.find((item) => item.id === selectedId) ?? logs[0];

  if (loading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading email history…
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        No emails have been sent to this participant yet.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-[240px_1fr]">
      <div className="space-y-2">
        {logs.map((log) => (
          <button
            key={log.id}
            type="button"
            onClick={() => setSelectedId(log.id)}
            className={`w-full rounded-xl border p-3 text-left transition-colors ${
              selectedLog?.id === log.id
                ? "border-blue-600 bg-blue-50/50"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <EmailLogStatusBadge status={log.status} />
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  log.emailType === "portfolio"
                    ? "bg-[#5e1412] text-[#fbeed8]"
                    : "bg-[#28331f] text-[#fbeed8]"
                }`}
              >
                {log.emailType === "portfolio" ? "Portfolio" : "Payment"}
              </span>
            </div>
            <p className="mt-2 truncate text-xs font-medium text-slate-800">
              {log.subject}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
              {formatDateTime(log.sentAt)}
            </p>
          </button>
        ))}
      </div>

      {selectedLog && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <div className="space-y-1 border-b border-slate-200 bg-white px-4 py-3 text-xs">
            <p className="font-semibold text-slate-900">
              {selectedLog.subject}
            </p>
            <p className="text-slate-500">
              To: {selectedLog.toEmail} · {formatDateTime(selectedLog.sentAt)}
            </p>
            {selectedLog.errorMessage && (
              <p className="rounded bg-red-50 px-2 py-1 text-red-700">
                Error: {selectedLog.errorMessage}
              </p>
            )}
          </div>
          <iframe
            title="Logged email preview"
            sandbox=""
            srcDoc={selectedLog.bodyHtml}
            className="h-80 w-full bg-[#f8fafc]"
          />
        </div>
      )}
    </div>
  );
}

export function EmailHistoryModal({
  open,
  participant,
  onClose,
}: {
  open: boolean;
  participant: ParticipantDTO | null;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open && participant !== null}
      onClose={onClose}
      title="Email History"
      description={
        participant ? `${participant.name} · ${participant.email}` : undefined
      }
      maxWidthClass="max-w-3xl"
    >
      {open && participant && (
        <EmailHistoryBody key={participant.id} participantId={participant.id} />
      )}
    </Modal>
  );
}
