import type {
  EmailLogStatus,
  PaymentStatus,
  PortfolioStatus,
} from "@/lib/types";

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, { label: string; className: string; dot: string }> = {
    draft: {
      label: "Draft",
      className: "bg-slate-100 text-slate-700 ring-slate-200",
      dot: "bg-slate-400",
    },
    mail_sent: {
      label: "Payment Sent",
      className: "bg-sky-50 text-sky-800 ring-sky-200",
      dot: "bg-sky-500",
    },
    paid: {
      label: "Paid",
      className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
      dot: "bg-emerald-500",
    },
  };

  const config = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export function PortfolioStatusBadge({
  status,
  committee,
  portfolio,
}: {
  status: PortfolioStatus;
  committee?: string | null;
  portfolio?: string | null;
}) {
  if (status === "none") {
    return (
      <span className="whitespace-nowrap text-xs text-slate-400">
        Awaiting payment
      </span>
    );
  }

  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
        Pending
      </span>
    );
  }

  return (
    <div className="space-y-0.5">
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-800 ring-1 ring-inset ring-indigo-200">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
        Assigned
      </span>
      {(committee || portfolio) && (
        <p className="text-xs font-medium text-slate-700">
          {committee}
          {committee && portfolio ? " · " : ""}
          {portfolio}
        </p>
      )}
    </div>
  );
}

export function EmailLogStatusBadge({ status }: { status: EmailLogStatus }) {
  const styles: Record<EmailLogStatus, { label: string; className: string }> = {
    sent: {
      label: "Sent",
      className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    },
    previewed: {
      label: "Previewed",
      className: "bg-amber-50 text-amber-800 ring-amber-200",
    },
    failed: {
      label: "Failed",
      className: "bg-red-50 text-red-800 ring-red-200",
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}
