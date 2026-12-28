"use client";

import { useEffect, useState } from "react";
import { Eye, ExternalLink, RefreshCw } from "lucide-react";
import { formatDateTime, truncateUrl } from "@/lib/format";
import type { EmailLogDTO } from "@/lib/types";
import { useAppContext } from "./AppProvider";
import { Modal } from "./Modal";
import { EmailLogStatusBadge } from "./StatusBadges";

export function EmailLogsView() {
  const { emailLogs, emailLogsLoaded, refreshEmailLogs, loadEmailLogBody } =
    useAppContext();

  const [selected, setSelected] = useState<EmailLogDTO | null>(null);
  const [selectedHtml, setSelectedHtml] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    void refreshEmailLogs();
  }, [refreshEmailLogs]);

  async function handleOpenPreview(log: EmailLogDTO) {
    setSelected(log);
    if (log.bodyHtml) {
      setSelectedHtml(log.bodyHtml);
      setLoadingPreview(false);
      return;
    }

    setSelectedHtml(null);
    setLoadingPreview(true);
    const body = await loadEmailLogBody(log.id);
    setSelectedHtml(body?.bodyHtml ?? "");
    setLoadingPreview(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Email Log
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review every payment instructions and portfolio allocation email
            sent, previewed, or failed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshEmailLogs({ force: true })}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        <div className="overflow-x-auto">
          {!emailLogsLoaded ? (
            <div className="space-y-3 p-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : emailLogs.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-900">
                No emails logged yet.
              </p>
              <p className="mt-1 text-sm text-slate-500">
                When you send a payment or portfolio email to a participant, it
                will appear here.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-3 py-3">Subject &amp; Link</th>
                  <th className="px-3 py-3 whitespace-nowrap">Status</th>
                  <th className="px-3 py-3 whitespace-nowrap">Sent At</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">
                    Preview
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {emailLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-900">
                        {log.participantName ?? "Deleted Participant"}
                      </p>
                      <p className="text-xs text-slate-500">{log.toEmail}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="mb-1 flex items-center gap-2">
                        <span
                          className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                            log.emailType === "portfolio"
                              ? "bg-[#06332d] text-[#f3d284]"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {log.emailType === "portfolio"
                            ? "Portfolio"
                            : "Payment"}
                        </span>
                      </div>
                      <p className="max-w-[240px] truncate text-slate-800">
                        {log.subject}
                      </p>
                      {log.paymentLink && (
                        <a
                          href={log.paymentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
                        >
                          {truncateUrl(log.paymentLink, 30)}
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      )}
                      {log.errorMessage && (
                        <p className="mt-1 max-w-[240px] truncate text-xs text-red-600">
                          {log.errorMessage}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="space-y-1">
                        <EmailLogStatusBadge status={log.status} />
                        <p className="text-[11px] font-medium uppercase text-slate-400">
                          {log.deliveryMode}
                        </p>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap text-xs text-slate-500 tabular-nums">
                      {formatDateTime(log.sentAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void handleOpenPreview(log)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        open={selected !== null}
        onClose={() => {
          setSelected(null);
          setSelectedHtml(null);
          setLoadingPreview(false);
        }}
        title={selected?.subject ?? "Email Preview"}
        description={
          selected
            ? `To ${selected.toEmail} · ${formatDateTime(selected.sentAt)}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-3">
            {selected.errorMessage && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                <strong>Delivery error:</strong> {selected.errorMessage}
              </div>
            )}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {loadingPreview ? (
                <div className="flex h-96 items-center justify-center text-sm text-slate-500">
                  Loading email preview…
                </div>
              ) : (
                <iframe
                  title="Full logged email"
                  sandbox=""
                  srcDoc={selectedHtml ?? ""}
                  className="h-96 w-full bg-[#eceae4]"
                />
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
