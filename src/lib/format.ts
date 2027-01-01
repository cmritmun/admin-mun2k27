const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return DATE_TIME_FORMATTER.format(date);
}

export function formatShortDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return SHORT_DATE_FORMATTER.format(date);
}

export function formatInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "—";
  }
  return INR_FORMATTER.format(amount);
}

export function formatDelegateTypeLabel(
  value: "internal" | "external" | null | undefined
): string {
  if (value === "internal") return "Internal";
  if (value === "external") return "External";
  return "Unspecified";
}

export function formatDelegationTypeLabel(
  value: "single" | "group" | null | undefined
): string {
  if (value === "single") return "Single Delegate";
  if (value === "group") return "Group Delegation";
  return "Unspecified";
}

export function formatDelegationTypeShort(
  value: "single" | "group" | null | undefined
): string {
  if (value === "single") return "Single";
  if (value === "group") return "Group";
  return "—";
}

export function truncateUrl(url: string, maxLength = 34): string {
  const cleaned = url.replace(/^https?:\/\//i, "");
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1)}…`;
}
