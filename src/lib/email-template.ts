import { getCommitteeFullName } from "./committees";
import {
  formatDelegateTypeLabel,
  formatDelegationTypeLabel,
  formatInr,
} from "./format";

export const DEFAULT_EVENT_NAME = "CMRIT MUN Chapter II";
export const DEFAULT_EVENT_MOTTO = "Verity. Voice. Vision.";
export const DEFAULT_EVENT_DATES = "28 · 29 · 30 December";
export const DEFAULT_BANNER_URL = "/cmrit-mun-banner.jpg";
export const DEFAULT_CONFIRMATION_FORM_URL =
  "https://forms.gle/dBmouCByCr2F6nbo8";

export const DEFAULT_BANK_DETAILS = {
  bankName: "HDFC BANK",
  accountName: "CMR Institute of Technology - T&P",
  accountNumber: "50100877590994",
  ifscCode: "HDFC0001640",
} as const;

export const DEFAULT_EMAIL_SUBJECT_TEMPLATE =
  "Official Payment Instructions & Confirmation Form — {{committee}} | {{eventName}}";

export const DEFAULT_EMAIL_BODY_TEMPLATE = [
  "Dear {{name}},",
  "",
  "Warm greetings from the Secretariat of {{eventName}} (28 · 29 · 30 December).",
  "",
  "We are pleased to confirm that your registration has been recorded for {{committeeFull}} ({{committee}}). To secure your seat and proceed to portfolio assignment, please complete your registration fee via bank transfer using the official account details below, and then submit the payment confirmation form:",
  "",
  "{{paymentLink}}",
  "",
  "Kindly retain your transaction reference number / receipt before submitting the form. Once our Finance & Delegate Affairs team verifies your transfer, your registration will move into the pending queue for portfolio allocation within {{committee}}.",
  "",
  "Should you require any assistance or notice any discrepancy in your details listed above, please reply directly to this correspondence.",
  "",
  "Yours sincerely,",
  "The Secretariat",
  "{{eventName}}",
  "Verity. Voice. Vision.",
].join("\n");

export const DEFAULT_PORTFOLIO_EMAIL_SUBJECT_TEMPLATE =
  "Official Portfolio Allocation — {{committee}} | {{eventName}}";

export const DEFAULT_PORTFOLIO_EMAIL_BODY_TEMPLATE = [
  "Dear {{name}},",
  "",
  "Congratulations! Your payment has been verified and your official allocation for {{eventName}} (28 · 29 · 30 December) is now confirmed.",
  "",
  "{{allocationCard}}",
  "",
  "Further details including your committee Background Guide, Rules of Procedure, and reporting schedule will be shared shortly. Please review your allotment carefully and reach out by replying to this email if you have any questions.",
  "",
  "We look forward to welcoming you to committee sessions.",
  "",
  "Yours sincerely,",
  "The Secretariat",
  "{{eventName}}",
  "Verity. Voice. Vision.",
].join("\n");

export interface EmailTemplateVars {
  name: string;
  email: string;
  phone: string;
  committee: string;
  delegateType?: "internal" | "external" | null;
  delegationType?: "single" | "group" | null;
  feeAmount?: number | null;
  portfolio?: string;
  paymentLink: string;
  eventName: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  ifscCode?: string;
}

export interface PortfolioEmailTemplateVars {
  name: string;
  email: string;
  phone: string;
  committee: string;
  delegateType?: "internal" | "external" | null;
  delegationType?: "single" | "group" | null;
  feeAmount?: number | null;
  portfolio: string;
  eventName: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeBannerSrc(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("cid:")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  return isSafeHttpUrl(trimmed);
}

function wrapLetterheadHtml(params: {
  subject: string;
  eventName: string;
  noticeLabel: string;
  footerLine: string;
  bannerSrc?: string | null;
  bodyHtml: string;
}): string {
  const safeEventName = escapeHtml(params.eventName);
  const candidateBanner = params.bannerSrc?.trim() ?? DEFAULT_BANNER_URL;
  const bannerHtml = isSafeBannerSrc(candidateBanner)
    ? `<img src="${escapeHtml(candidateBanner)}" alt="${safeEventName} — ${DEFAULT_EVENT_MOTTO} (${DEFAULT_EVENT_DATES})" style="display:block;width:100%;max-width:600px;height:auto;border:0;" />`
    : `<div style="padding:28px 32px 22px;text-align:center;background:#28331f;">
        <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:700;letter-spacing:0.06em;color:#fbeed8;">${safeEventName}</p>
        <p style="margin:6px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:0.16em;color:#e8c468;text-transform:uppercase;">${DEFAULT_EVENT_MOTTO}</p>
        <p style="margin:8px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:0.14em;color:#fbeed8;text-transform:uppercase;">${DEFAULT_EVENT_DATES}</p>
      </div>`;

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(params.subject)}</title>
  </head>
  <body style="margin:0;padding:24px 12px;background:#fbeed8;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#fffcf6;border:1px solid #d9c7aa;border-radius:4px;overflow:hidden;">
      <tr>
        <td style="padding:0;background:#28331f;font-size:0;line-height:0;">
          ${bannerHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:10px 18px;background:#5e1412;border-top:2px solid #fbeed8;border-bottom:2px solid #28331f;text-align:center;">
          <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fbeed8;white-space:nowrap;">${escapeHtml(params.noticeLabel)}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px 24px;background:#fffcf6;">
          ${params.bodyHtml}
        </td>
      </tr>
      <tr>
        <td style="padding:16px 32px;background:#fbeed8;border-top:1px solid #dec9a6;text-align:center;">
          <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#28331f;">
            This is an official communication from the Secretariat of <strong>${safeEventName}</strong> (${DEFAULT_EVENT_DATES}).<br />
            ${escapeHtml(params.footerLine)}
          </p>
        </td>
      </tr>
      <tr>
        <td style="height:5px;background:#28331f;font-size:0;line-height:0;">&nbsp;</td>
      </tr>
    </table>
  </body>
</html>`;
}

function formatCategoryPair(
  delegateType: "internal" | "external" | null | undefined,
  delegationType: "single" | "group" | null | undefined
): string {
  const parts: string[] = [];
  if (delegateType) parts.push(formatDelegateTypeLabel(delegateType));
  if (delegationType) parts.push(formatDelegationTypeLabel(delegationType));
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function getResolvedVars(vars: EmailTemplateVars) {
  const committeeCode = vars.committee?.trim() || "TBD";
  const committeeFull = vars.committee?.trim()
    ? getCommitteeFullName(vars.committee)
    : "To be confirmed";

  return {
    name: vars.name,
    email: vars.email,
    phone: vars.phone,
    committee: committeeCode,
    committeeFull,
    delegateType: vars.delegateType
      ? formatDelegateTypeLabel(vars.delegateType)
      : "—",
    delegationType: vars.delegationType
      ? formatDelegationTypeLabel(vars.delegationType)
      : "—",
    feeAmount: formatInr(vars.feeAmount),
    portfolio: vars.portfolio?.trim() || "Pending Assignment",
    paymentLink: vars.paymentLink.trim(),
    eventName: vars.eventName.trim() || DEFAULT_EVENT_NAME,
    bankName: vars.bankName?.trim() || DEFAULT_BANK_DETAILS.bankName,
    accountName: vars.accountName?.trim() || DEFAULT_BANK_DETAILS.accountName,
    accountNumber:
      vars.accountNumber?.trim() || DEFAULT_BANK_DETAILS.accountNumber,
    ifscCode: vars.ifscCode?.trim() || DEFAULT_BANK_DETAILS.ifscCode,
  };
}

type PlaceholderKey =
  | "name"
  | "email"
  | "phone"
  | "committee"
  | "committeeFull"
  | "delegateType"
  | "delegationType"
  | "feeAmount"
  | "portfolio"
  | "paymentLink"
  | "eventName"
  | "bankName"
  | "accountName"
  | "accountNumber"
  | "ifscCode";

const PLACEHOLDER_REGEX =
  /\{\{(name|email|phone|committee|committeeFull|delegateType|delegationType|feeAmount|portfolio|paymentLink|eventName|bankName|accountName|accountNumber|ifscCode)\}\}/g;

export function renderFormalPaymentEmail(
  subjectTemplate: string,
  bodyTemplate: string,
  vars: EmailTemplateVars,
  options?: {
    bannerSrc?: string | null;
    strictUrl?: boolean;
  }
): { subject: string; text: string; html: string } {
  const resolved = getResolvedVars(vars);

  if (options?.strictUrl && !isSafeHttpUrl(resolved.paymentLink)) {
    throw new Error("Confirmation form link must be a valid http(s) URL");
  }

  const safeLinkHref = isSafeHttpUrl(resolved.paymentLink)
    ? resolved.paymentLink
    : DEFAULT_CONFIRMATION_FORM_URL;

  const subject = subjectTemplate
    .replace(PLACEHOLDER_REGEX, (_, key: PlaceholderKey) => resolved[key])
    .replace(/[\r\n]+/g, " ")
    .trim();

  const textBody = bodyTemplate.replace(
    PLACEHOLDER_REGEX,
    (_, key: PlaceholderKey) => resolved[key]
  );

  const categoryText = formatCategoryPair(
    vars.delegateType,
    vars.delegationType
  );
  const hasFee =
    vars.feeAmount !== null &&
    vars.feeAmount !== undefined &&
    Number.isFinite(vars.feeAmount);

  const text = [
    `${resolved.eventName.toUpperCase()} — ${DEFAULT_EVENT_MOTTO}`,
    `${DEFAULT_EVENT_DATES} | Official Payment Instructions`,
    "------------------------------------------------------------",
    "",
    textBody,
    "",
    "Delegate Registration Summary:",
    `• Name: ${resolved.name}`,
    `• Email: ${resolved.email}`,
    `• Phone: ${resolved.phone}`,
    `• Committee: ${resolved.committeeFull} (${resolved.committee})`,
    ...(categoryText !== "—" ? [`• Category: ${categoryText}`] : []),
    ...(hasFee ? [`• Total Fee Payable at Once: ${resolved.feeAmount}`] : []),
    "",
    "Step 1 — Bank Transfer Details:",
    ...(hasFee ? [`• Amount to Pay (at once): ${resolved.feeAmount}`] : []),
    `• Bank Name: ${resolved.bankName}`,
    `• Account Name: ${resolved.accountName}`,
    `• Account No.: ${resolved.accountNumber}`,
    `• IFSC Code: ${resolved.ifscCode}`,
    "",
    "Step 2 — Payment Confirmation Form:",
    safeLinkHref,
  ].join("\n");

  const safeName = escapeHtml(resolved.name);
  const safeEmail = escapeHtml(resolved.email);
  const safePhone = escapeHtml(resolved.phone);
  const safeCommitteeCode = escapeHtml(resolved.committee);
  const safeCommitteeFull = escapeHtml(resolved.committeeFull);
  const safeCategory = escapeHtml(categoryText);
  const safeFeeAmount = escapeHtml(resolved.feeAmount);
  const safePaymentLink = escapeHtml(safeLinkHref);
  const safeBankName = escapeHtml(resolved.bankName);
  const safeAccountName = escapeHtml(resolved.accountName);
  const safeAccountNumber = escapeHtml(resolved.accountNumber);
  const safeIfscCode = escapeHtml(resolved.ifscCode);

  const hasStandaloneLinkLine = bodyTemplate
    .split(/\r?\n/)
    .some((line) => line.trim() === "{{paymentLink}}");

  const summaryCategoryRow =
    categoryText !== "—"
      ? `<tr>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Delegation</td>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;font-weight:600;">${safeCategory}</td>
    </tr>`
      : "";

  const bankAmountRow = hasFee
    ? `<tr>
      <td style="padding:11px 16px;border-bottom:1px solid #d9c3a0;background:#fbeed8;width:36%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:700;color:#28331f;">Amount Payable (at once)</td>
      <td style="padding:11px 16px;border-bottom:1px solid #d9c3a0;background:#fbeed8;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:18px;font-weight:700;color:#5e1412;">${safeFeeAmount}</td>
    </tr>`
    : "";

  const summaryTableHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0 16px;border:1px solid #dec9a6;border-radius:4px;border-collapse:separate;background:#fffaf0;">
    <tr>
      <td colspan="2" style="padding:9px 16px;background:#fbeed8;border-bottom:1px solid #dec9a6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#28331f;">
        Delegate Registration Summary
      </td>
    </tr>
    <tr>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;width:36%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Participant Name</td>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;font-weight:600;">${safeName}</td>
    </tr>
    <tr>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Committee</td>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;">
        <span style="display:inline-block;background:#28331f;color:#fbeed8;font-size:11px;font-weight:700;letter-spacing:0.06em;padding:2px 8px;border-radius:3px;margin-right:6px;">${safeCommitteeCode}</span>
        <span style="color:#3e4934;font-size:12px;">${safeCommitteeFull}</span>
      </td>
    </tr>
    ${summaryCategoryRow}
    <tr>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Email Address</td>
      <td style="padding:8px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;">${safeEmail}</td>
    </tr>
    <tr>
      <td style="padding:8px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Phone Number</td>
      <td style="padding:8px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;">${safePhone}</td>
    </tr>
  </table>`;

  const bankDetailsHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 22px;border:1px solid #28331f;border-radius:4px;border-collapse:separate;background:#fffaf0;">
    <tr>
      <td colspan="2" style="padding:10px 16px;background:#28331f;border-bottom:3px solid #5e1412;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fbeed8;">
        Step 1 &middot; Official Bank Transfer Details
      </td>
    </tr>
    ${bankAmountRow}
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;width:36%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Bank Name</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;color:#28331f;">${safeBankName}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Account Name</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;color:#28331f;">${safeAccountName}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Account No.</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:14px;font-weight:700;letter-spacing:0.06em;color:#5e1412;">${safeAccountNumber}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">IFSC Code</td>
      <td style="padding:9px 16px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:14px;font-weight:700;letter-spacing:0.06em;color:#5e1412;">${safeIfscCode}</td>
    </tr>
  </table>`;

  const confirmationFormHtml = `<div style="margin:0 0 24px;text-align:center;padding:18px 20px;background:#fbeed8;border:1px solid #d9c3a0;border-radius:4px;">
    <p style="margin:0 0 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#28331f;">
      Step 2 &middot; Submit Payment Confirmation Form
    </p>
    <a href="${safePaymentLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#5e1412;color:#fbeed8;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;padding:13px 28px;border-radius:4px;border:1px solid #28331f;">Confirm Your Payment</a>
    <p style="margin:10px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#4f5b44;word-break:break-all;">Direct link: <a href="${safePaymentLink}" target="_blank" rel="noopener noreferrer" style="color:#5e1412;font-weight:600;text-decoration:underline;">${safePaymentLink}</a></p>
  </div>`;

  const actionSectionHtml = `${summaryTableHtml}\n${bankDetailsHtml}\n${confirmationFormHtml}`;

  const blocks = bodyTemplate.split(/\r?\n\r?\n/);
  let insertedSection = false;

  const renderedBlocks = blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";

      if (trimmed === "{{paymentLink}}") {
        insertedSection = true;
        return actionSectionHtml;
      }

      const lines = trimmed.split(/\r?\n/).map((line) =>
        escapeHtml(line).replace(PLACEHOLDER_REGEX, (_, key: PlaceholderKey) => {
          if (key === "paymentLink") {
            return `<a href="${safePaymentLink}" target="_blank" rel="noopener noreferrer" style="color:#5e1412;font-weight:600;text-decoration:underline;word-break:break-all;">${safePaymentLink}</a>`;
          }
          if (key === "committee") {
            return `<strong style="color:#28331f;">${safeCommitteeCode}</strong>`;
          }
          return escapeHtml(resolved[key]);
        })
      );

      return `<p style="margin:0 0 15px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.7;color:#28331f;">${lines.join("<br />")}</p>`;
    })
    .filter(Boolean)
    .join("\n");

  const fallbackSection = insertedSection
    ? ""
    : hasStandaloneLinkLine
      ? ""
      : actionSectionHtml;

  const html = wrapLetterheadHtml({
    subject,
    eventName: resolved.eventName,
    noticeLabel: `Official Payment Notice · ${resolved.committee} · ${DEFAULT_EVENT_DATES}`,
    footerLine:
      "If you have already completed your transfer and submitted the confirmation form, kindly disregard this message.",
    bannerSrc: options?.bannerSrc,
    bodyHtml: `${renderedBlocks}\n${fallbackSection}`,
  });

  return { subject, text, html };
}

export function renderFormalPortfolioEmail(
  subjectTemplate: string,
  bodyTemplate: string,
  vars: PortfolioEmailTemplateVars,
  options?: {
    bannerSrc?: string | null;
  }
): { subject: string; text: string; html: string } {
  const resolved = getResolvedVars({
    ...vars,
    paymentLink: "",
  });

  const subject = subjectTemplate
    .replace(PLACEHOLDER_REGEX, (_, key: PlaceholderKey) => resolved[key])
    .replace(/[\r\n]+/g, " ")
    .trim();

  const categoryText = formatCategoryPair(
    vars.delegateType,
    vars.delegationType
  );

  const allocationText = [
    "Official Portfolio Allocation:",
    `• Delegate Name: ${resolved.name}`,
    `• Committee: ${resolved.committeeFull} (${resolved.committee})`,
    ...(categoryText !== "—" ? [`• Delegation: ${categoryText}`] : []),
    `• Allotted Portfolio: ${resolved.portfolio}`,
    `• Email: ${resolved.email}`,
    `• Phone: ${resolved.phone}`,
    "• Status: Confirmed & Allotted",
  ].join("\n");

  const textBody = bodyTemplate
    .replaceAll("{{allocationCard}}", allocationText)
    .replace(PLACEHOLDER_REGEX, (_, key: PlaceholderKey) => resolved[key]);

  const text = [
    `${resolved.eventName.toUpperCase()} — ${DEFAULT_EVENT_MOTTO}`,
    `${DEFAULT_EVENT_DATES} | Official Portfolio Allocation`,
    "------------------------------------------------------------",
    "",
    textBody,
    ...(bodyTemplate.includes("{{allocationCard}}")
      ? []
      : ["", allocationText]),
  ].join("\n");

  const safeName = escapeHtml(resolved.name);
  const safeEmail = escapeHtml(resolved.email);
  const safePhone = escapeHtml(resolved.phone);
  const safeCommitteeCode = escapeHtml(resolved.committee);
  const safeCommitteeFull = escapeHtml(resolved.committeeFull);
  const safePortfolio = escapeHtml(resolved.portfolio);

  const allocationCategoryRow =
    categoryText !== "—"
      ? `<tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Delegation</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;font-weight:600;">${escapeHtml(categoryText)}</td>
    </tr>`
      : "";

  const allocationCardHtml = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:22px 0;border:1px solid #28331f;border-radius:4px;border-collapse:separate;background:#fffaf0;">
    <tr>
      <td colspan="2" style="padding:10px 16px;background:#28331f;border-bottom:3px solid #5e1412;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#fbeed8;">
        Official Allocation Details
      </td>
    </tr>
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;width:36%;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Delegate Name</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:600;color:#28331f;">${safeName}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Committee</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#28331f;">
        <span style="display:inline-block;background:#28331f;color:#fbeed8;font-size:11px;font-weight:700;letter-spacing:0.06em;padding:2px 8px;border-radius:3px;margin-right:6px;">${safeCommitteeCode}</span>
        <span style="color:#3e4934;font-size:12px;">${safeCommitteeFull}</span>
      </td>
    </tr>
    ${allocationCategoryRow}
    <tr>
      <td style="padding:12px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Allotted Portfolio</td>
      <td style="padding:12px 16px;border-bottom:1px solid #efe2cb;font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:700;color:#5e1412;">${safePortfolio}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Email / Phone</td>
      <td style="padding:9px 16px;border-bottom:1px solid #efe2cb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;color:#3e4934;">${safeEmail} &middot; ${safePhone}</td>
    </tr>
    <tr>
      <td style="padding:9px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;color:#4f5b44;">Status</td>
      <td style="padding:9px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:700;color:#28331f;">Confirmed &amp; Allotted</td>
    </tr>
  </table>`;

  const blocks = bodyTemplate.split(/\r?\n\r?\n/);
  let insertedCard = false;

  const renderedBlocks = blocks
    .map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return "";

      if (trimmed === "{{allocationCard}}") {
        insertedCard = true;
        return allocationCardHtml;
      }

      const lines = trimmed.split(/\r?\n/).map((line) =>
        escapeHtml(line).replace(
          /\{\{(name|email|phone|committee|committeeFull|delegateType|delegationType|feeAmount|portfolio|paymentLink|eventName|bankName|accountName|accountNumber|ifscCode|allocationCard)\}\}/g,
          (_, key: PlaceholderKey | "allocationCard") => {
            if (key === "allocationCard") {
              insertedCard = true;
              return allocationCardHtml;
            }
            if (key === "committee" || key === "portfolio") {
              return `<strong style="color:#5e1412;">${escapeHtml(resolved[key])}</strong>`;
            }
            return escapeHtml(resolved[key]);
          }
        )
      );

      return `<p style="margin:0 0 15px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.7;color:#28331f;">${lines.join("<br />")}</p>`;
    })
    .filter(Boolean)
    .join("\n");

  const fallbackCard = insertedCard ? "" : allocationCardHtml;

  const html = wrapLetterheadHtml({
    subject,
    eventName: resolved.eventName,
    noticeLabel: `Official Portfolio Allocation · ${resolved.committee} · ${DEFAULT_EVENT_DATES}`,
    footerLine:
      "Please retain this correspondence for conference check-in and committee verification.",
    bannerSrc: options?.bannerSrc,
    bodyHtml: `${renderedBlocks}\n${fallbackCard}`,
  });

  return { subject, text, html };
}
