import { desc, eq, ilike, or, and, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import {
  emailLogs,
  participants,
  settings,
  type AppSettings,
  type PaymentStatus,
  type PortfolioStatus,
} from "@/db/schema";
import {
  DEFAULT_BANK_DETAILS,
  DEFAULT_BANNER_URL,
  DEFAULT_CONFIRMATION_FORM_URL,
  DEFAULT_EMAIL_BODY_TEMPLATE,
  DEFAULT_EMAIL_SUBJECT_TEMPLATE,
  DEFAULT_EVENT_NAME,
  DEFAULT_PORTFOLIO_EMAIL_BODY_TEMPLATE,
  DEFAULT_PORTFOLIO_EMAIL_SUBJECT_TEMPLATE,
  dispatchPaymentEmail,
  getEmailConfigStatus,
  loadInlineBannerAttachment,
  renderFormalPaymentEmail,
  renderFormalPortfolioEmail,
  type InlineBannerAttachment,
} from "./email";

export interface DashboardStats {
  total: number;
  draft: number;
  mailSent: number;
  paid: number;
  portfolioPending: number;
  portfolioAssigned: number;
}

export async function ensureSettings(): Promise<AppSettings> {
  const db = getDb();
  const existing = await db
    .select()
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const [inserted] = await db
    .insert(settings)
    .values({
      id: 1,
      eventName: DEFAULT_EVENT_NAME,
      bannerUrl: DEFAULT_BANNER_URL,
      defaultPaymentLink: DEFAULT_CONFIRMATION_FORM_URL,
      bankName: DEFAULT_BANK_DETAILS.bankName,
      accountName: DEFAULT_BANK_DETAILS.accountName,
      accountNumber: DEFAULT_BANK_DETAILS.accountNumber,
      ifscCode: DEFAULT_BANK_DETAILS.ifscCode,
      emailSubjectTemplate: DEFAULT_EMAIL_SUBJECT_TEMPLATE,
      emailBodyTemplate: DEFAULT_EMAIL_BODY_TEMPLATE,
      portfolioEmailSubjectTemplate: DEFAULT_PORTFOLIO_EMAIL_SUBJECT_TEMPLATE,
      portfolioEmailBodyTemplate: DEFAULT_PORTFOLIO_EMAIL_BODY_TEMPLATE,
    })
    .onConflictDoNothing()
    .returning();

  if (inserted) {
    return inserted;
  }

  const [retry] = await db
    .select()
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);

  return retry!;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const db = getDb();
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      draft: sql<number>`count(*) filter (where ${participants.paymentStatus} = 'draft')::int`,
      mailSent: sql<number>`count(*) filter (where ${participants.paymentStatus} = 'mail_sent')::int`,
      paid: sql<number>`count(*) filter (where ${participants.paymentStatus} = 'paid')::int`,
      portfolioPending: sql<number>`count(*) filter (where ${participants.portfolioStatus} = 'pending')::int`,
      portfolioAssigned: sql<number>`count(*) filter (where ${participants.portfolioStatus} = 'assigned')::int`,
    })
    .from(participants);

  return (
    row ?? {
      total: 0,
      draft: 0,
      mailSent: 0,
      paid: 0,
      portfolioPending: 0,
      portfolioAssigned: 0,
    }
  );
}

export async function listParticipants(filters?: {
  status?: PaymentStatus;
  portfolioStatus?: PortfolioStatus;
  committee?: string;
  q?: string;
}) {
  const db = getDb();
  const conditions: SQL[] = [];

  if (filters?.status) {
    conditions.push(eq(participants.paymentStatus, filters.status));
  }

  if (filters?.portfolioStatus) {
    conditions.push(eq(participants.portfolioStatus, filters.portfolioStatus));
  }

  if (filters?.committee) {
    conditions.push(eq(participants.committee, filters.committee));
  }

  const query = filters?.q?.trim();
  if (query) {
    const pattern = `%${query}%`;
    const searchCond = or(
      ilike(participants.name, pattern),
      ilike(participants.email, pattern),
      ilike(participants.phone, pattern),
      ilike(participants.committee, pattern),
      ilike(participants.portfolio, pattern)
    );
    if (searchCond) {
      conditions.push(searchCond);
    }
  }

  return db
    .select()
    .from(participants)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(participants.createdAt));
}

export async function sendEmailForParticipant(
  participantId: string,
  options?: {
    paymentLinkOverride?: string;
    committeeOverride?: string;
    subjectOverride?: string;
  }
) {
  const db = getDb();
  const [participant] = await db
    .select()
    .from(participants)
    .where(eq(participants.id, participantId))
    .limit(1);

  if (!participant) {
    return { ok: false as const, status: 404, error: "Participant not found" };
  }

  const appSettings = await ensureSettings();
  const effectivePaymentLink =
    options?.paymentLinkOverride?.trim() || participant.paymentLink;
  const effectiveCommittee =
    options?.committeeOverride?.trim() || participant.committee || "";

  const vars = {
    name: participant.name,
    email: participant.email,
    phone: participant.phone,
    committee: effectiveCommittee,
    paymentLink: effectivePaymentLink,
    eventName: appSettings.eventName,
    bankName: appSettings.bankName,
    accountName: appSettings.accountName,
    accountNumber: appSettings.accountNumber,
    ifscCode: appSettings.ifscCode,
  };

  const subjectTemplate =
    options?.subjectOverride?.trim() || appSettings.emailSubjectTemplate;

  // Browser preview / stored log uses app-hosted banner path so iframes render it cleanly.
  const storedRendered = renderFormalPaymentEmail(
    subjectTemplate,
    appSettings.emailBodyTemplate,
    vars,
    {
      bannerSrc: appSettings.bannerUrl || DEFAULT_BANNER_URL,
      strictUrl: true,
    }
  );

  let sendHtml = storedRendered.html;
  let attachments: InlineBannerAttachment[] = [];

  if (getEmailConfigStatus().mode === "smtp") {
    const inlineBanner = await loadInlineBannerAttachment(
      appSettings.bannerUrl || DEFAULT_BANNER_URL
    );
    if (inlineBanner) {
      attachments = [inlineBanner.attachment];
      sendHtml = renderFormalPaymentEmail(
        subjectTemplate,
        appSettings.emailBodyTemplate,
        vars,
        {
          bannerSrc: `cid:${inlineBanner.contentId}`,
          strictUrl: true,
        }
      ).html;
    }
  }

  const delivery = await dispatchPaymentEmail({
    to: participant.email,
    subject: storedRendered.subject,
    html: sendHtml,
    text: storedRendered.text,
    attachments,
  });

  const now = new Date();

  const [logEntry] = await db
    .insert(emailLogs)
    .values({
      participantId: participant.id,
      emailType: "payment",
      toEmail: participant.email,
      subject: storedRendered.subject,
      paymentLink: effectivePaymentLink,
      bodyHtml: storedRendered.html,
      bodyText: storedRendered.text,
      deliveryMode: delivery.deliveryMode,
      status: delivery.status,
      providerMessageId: delivery.providerMessageId,
      errorMessage: delivery.errorMessage,
      sentAt: now,
    })
    .returning();

  const overridePatch = {
    paymentLink: effectivePaymentLink,
    committee: effectiveCommittee || participant.committee,
  };

  if (delivery.status === "failed") {
    if (
      overridePatch.paymentLink !== participant.paymentLink ||
      overridePatch.committee !== participant.committee
    ) {
      await db
        .update(participants)
        .set({ ...overridePatch, updatedAt: now })
        .where(eq(participants.id, participant.id));
    }
    return {
      ok: false as const,
      status: 502,
      error: delivery.errorMessage || "Failed to send email via SMTP",
      log: logEntry,
    };
  }

  const nextPaymentStatus: PaymentStatus =
    participant.paymentStatus === "paid" ? "paid" : "mail_sent";

  const [updatedParticipant] = await db
    .update(participants)
    .set({
      ...overridePatch,
      paymentStatus: nextPaymentStatus,
      emailSentCount: sql`${participants.emailSentCount} + 1`,
      lastEmailSentAt: now,
      updatedAt: now,
    })
    .where(eq(participants.id, participant.id))
    .returning();

  return {
    ok: true as const,
    participant: updatedParticipant,
    log: logEntry,
    delivery,
  };
}

export async function sendPortfolioEmailForParticipant(participantId: string) {
  const db = getDb();
  const [participant] = await db
    .select()
    .from(participants)
    .where(eq(participants.id, participantId))
    .limit(1);

  if (!participant) {
    return { ok: false as const, status: 404, error: "Participant not found" };
  }

  if (participant.paymentStatus !== "paid") {
    return {
      ok: false as const,
      status: 409,
      error: "Mark payment as done before sending a portfolio allocation email.",
    };
  }

  if (!participant.committee || !participant.portfolio) {
    return {
      ok: false as const,
      status: 409,
      error:
        "Assign both a committee and a portfolio before sending the allocation email.",
    };
  }

  const appSettings = await ensureSettings();
  const vars = {
    name: participant.name,
    email: participant.email,
    phone: participant.phone,
    committee: participant.committee,
    portfolio: participant.portfolio,
    eventName: appSettings.eventName,
  };

  const storedRendered = renderFormalPortfolioEmail(
    appSettings.portfolioEmailSubjectTemplate,
    appSettings.portfolioEmailBodyTemplate,
    vars,
    { bannerSrc: appSettings.bannerUrl || DEFAULT_BANNER_URL }
  );

  let sendHtml = storedRendered.html;
  let attachments: InlineBannerAttachment[] = [];

  if (getEmailConfigStatus().mode === "smtp") {
    const inlineBanner = await loadInlineBannerAttachment(
      appSettings.bannerUrl || DEFAULT_BANNER_URL
    );
    if (inlineBanner) {
      attachments = [inlineBanner.attachment];
      sendHtml = renderFormalPortfolioEmail(
        appSettings.portfolioEmailSubjectTemplate,
        appSettings.portfolioEmailBodyTemplate,
        vars,
        { bannerSrc: `cid:${inlineBanner.contentId}` }
      ).html;
    }
  }

  const delivery = await dispatchPaymentEmail({
    to: participant.email,
    subject: storedRendered.subject,
    html: sendHtml,
    text: storedRendered.text,
    attachments,
  });

  const now = new Date();

  const [logEntry] = await db
    .insert(emailLogs)
    .values({
      participantId: participant.id,
      emailType: "portfolio",
      toEmail: participant.email,
      subject: storedRendered.subject,
      paymentLink: "",
      bodyHtml: storedRendered.html,
      bodyText: storedRendered.text,
      deliveryMode: delivery.deliveryMode,
      status: delivery.status,
      providerMessageId: delivery.providerMessageId,
      errorMessage: delivery.errorMessage,
      sentAt: now,
    })
    .returning();

  if (delivery.status === "failed") {
    return {
      ok: false as const,
      status: 502,
      error: delivery.errorMessage || "Failed to send allocation email via SMTP",
      log: logEntry,
    };
  }

  const [updatedParticipant] = await db
    .update(participants)
    .set({
      portfolioEmailSentCount: sql`${participants.portfolioEmailSentCount} + 1`,
      lastPortfolioEmailSentAt: now,
      updatedAt: now,
    })
    .where(eq(participants.id, participant.id))
    .returning();

  return {
    ok: true as const,
    participant: updatedParticipant,
    log: logEntry,
    delivery,
  };
}
