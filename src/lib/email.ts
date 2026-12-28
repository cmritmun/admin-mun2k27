import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import type { EmailDeliveryMode, EmailLogStatus } from "@/db/schema";
import {
  DEFAULT_BANK_DETAILS,
  DEFAULT_BANNER_URL,
  DEFAULT_CONFIRMATION_FORM_URL,
  DEFAULT_EMAIL_BODY_TEMPLATE,
  DEFAULT_EMAIL_SUBJECT_TEMPLATE,
  DEFAULT_EVENT_NAME,
  DEFAULT_PORTFOLIO_EMAIL_BODY_TEMPLATE,
  DEFAULT_PORTFOLIO_EMAIL_SUBJECT_TEMPLATE,
  renderFormalPaymentEmail,
  renderFormalPortfolioEmail,
  type EmailTemplateVars,
  type PortfolioEmailTemplateVars,
} from "./email-template";

export {
  DEFAULT_BANK_DETAILS,
  DEFAULT_BANNER_URL,
  DEFAULT_CONFIRMATION_FORM_URL,
  DEFAULT_EMAIL_BODY_TEMPLATE,
  DEFAULT_EMAIL_SUBJECT_TEMPLATE,
  DEFAULT_EVENT_NAME,
  DEFAULT_PORTFOLIO_EMAIL_BODY_TEMPLATE,
  DEFAULT_PORTFOLIO_EMAIL_SUBJECT_TEMPLATE,
  renderFormalPaymentEmail,
  renderFormalPortfolioEmail,
  type EmailTemplateVars,
  type PortfolioEmailTemplateVars,
};

export interface InlineBannerAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
  cid: string;
}

declare global {
  var __munadminSmtpTransport:
    | { key: string; transporter: Transporter }
    | undefined;
  var __munadminBannerCache:
    | Map<string, { mtimeMs: number; value: InlineBannerAttachment }>
    | undefined;
}

function getSmtpSettings() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const parsedPort = Number.parseInt(process.env.SMTP_PORT?.trim() || "465", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 465;
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure =
    secureEnv === "true"
      ? true
      : secureEnv === "false"
        ? false
        : port === 465;

  const user = process.env.SMTP_USER?.trim() || "";
  const rawPass = process.env.SMTP_PASS?.trim() || "";
  // Google displays 16-character App Passwords with spaces; strip them cleanly for Gmail SMTP.
  const pass = host.toLowerCase().includes("gmail.com")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;

  const fromAddress =
    process.env.EMAIL_FROM?.trim() ||
    (user
      ? `CMRIT MUN Secretariat <${user}>`
      : "CMRIT MUN Secretariat <mun@cmritonline.ac.in>");

  return { host, port, secure, user, pass, fromAddress };
}

function getPooledTransporter(smtp: ReturnType<typeof getSmtpSettings>) {
  const key = `${smtp.host}|${smtp.port}|${smtp.secure}|${smtp.user}|${smtp.pass}`;
  if (globalThis.__munadminSmtpTransport?.key === key) {
    return globalThis.__munadminSmtpTransport.transporter;
  }

  if (globalThis.__munadminSmtpTransport) {
    globalThis.__munadminSmtpTransport.transporter.close();
  }

  const transporter = nodemailer.createTransport({
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  globalThis.__munadminSmtpTransport = { key, transporter };
  return transporter;
}

export function getEmailConfigStatus(): {
  mode: EmailDeliveryMode;
  fromAddress: string;
} {
  const smtp = getSmtpSettings();
  return {
    mode: smtp.user && smtp.pass ? "smtp" : "preview",
    fromAddress: smtp.fromAddress,
  };
}

export interface EmailSendResult {
  deliveryMode: EmailDeliveryMode;
  status: EmailLogStatus;
  providerMessageId: string | null;
  errorMessage: string | null;
}

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function loadInlineBannerAttachment(bannerUrl: string): Promise<{
  contentId: string;
  attachment: InlineBannerAttachment;
} | null> {
  const trimmed = bannerUrl.trim() || DEFAULT_BANNER_URL;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }

  const publicRoot = path.resolve(process.cwd(), "public");
  const candidatePath = path.resolve(publicRoot, `.${trimmed}`);
  if (!candidatePath.startsWith(`${publicRoot}${path.sep}`)) {
    return null;
  }

  if (!globalThis.__munadminBannerCache) {
    globalThis.__munadminBannerCache = new Map();
  }

  try {
    const fileStat = await stat(candidatePath);
    const cached = globalThis.__munadminBannerCache.get(candidatePath);
    if (cached && cached.mtimeMs === fileStat.mtimeMs) {
      return { contentId: cached.value.cid, attachment: cached.value };
    }

    const content = await readFile(candidatePath);
    const ext = path.extname(candidatePath).toLowerCase();
    const attachment: InlineBannerAttachment = {
      filename: path.basename(candidatePath),
      content,
      contentType: MIME_BY_EXT[ext] ?? "image/png",
      cid: "cmrit-mun-banner",
    };

    globalThis.__munadminBannerCache.set(candidatePath, {
      mtimeMs: fileStat.mtimeMs,
      value: attachment,
    });

    return { contentId: attachment.cid, attachment };
  } catch {
    return null;
  }
}

export async function dispatchPaymentEmail(payload: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: InlineBannerAttachment[];
}): Promise<EmailSendResult> {
  const smtp = getSmtpSettings();

  if (!smtp.user || !smtp.pass) {
    return {
      deliveryMode: "preview",
      status: "previewed",
      providerMessageId: null,
      errorMessage: null,
    };
  }

  try {
    const transporter = getPooledTransporter(smtp);
    const info = await transporter.sendMail({
      from: smtp.fromAddress,
      replyTo: smtp.user,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      attachments:
        payload.attachments && payload.attachments.length > 0
          ? payload.attachments.map((item) => ({
              filename: item.filename,
              content: item.content,
              contentType: item.contentType,
              cid: item.cid,
              contentDisposition: "inline" as const,
            }))
          : undefined,
    });

    return {
      deliveryMode: "smtp",
      status: "sent",
      providerMessageId: info.messageId ?? null,
      errorMessage: null,
    };
  } catch (err) {
    return {
      deliveryMode: "smtp",
      status: "failed",
      providerMessageId: null,
      errorMessage:
        err instanceof Error ? err.message : "Unexpected SMTP delivery error",
    };
  }
}
