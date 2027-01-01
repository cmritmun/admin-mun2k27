import type {
  DelegateType,
  DelegationType,
  EmailLogStatus,
  PaymentStatus,
  PortfolioStatus,
} from "@/lib/types";

export function DelegateTypeBadge({
  type,
}: {
  type: DelegateType | null | undefined;
}) {
  if (!type) return null;
  const isInternal = type === "internal";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ring-inset ${
        isInternal
          ? "bg-[#e7ebe2] text-[#28331f] ring-[#c3cbb8]"
          : "bg-[#f8e7e6] text-[#5e1412] ring-[#dfb8b5]"
      }`}
    >
      {isInternal ? "Internal" : "External"}
    </span>
  );
}

export function DelegationTypeBadge({
  type,
}: {
  type: DelegationType | null | undefined;
}) {
  if (!type) return null;
  const isGroup = type === "group";
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ring-inset ${
        isGroup
          ? "bg-[#fbeed8] text-[#5e1412] ring-[#dec49d]"
          : "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {isGroup ? "Group" : "Single"}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<
    PaymentStatus,
    { label: string; className: string; dot: string }
  > = {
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
