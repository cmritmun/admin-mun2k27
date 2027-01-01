import { desc, eq, ilike, or, and, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import {
  emailLogs,
  participants,
  settings,
  type AppSettings,
  type DelegateType,
  type DelegationType,
  type Participant,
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

const SETTINGS_TTL_MS = 60_000;

declare global {
  var __munadminSettingsCache:
    | { value: AppSettings; expiresAt: number }
    | undefined;
}

export function setSettingsCache(value: AppSettings) {
  globalThis.__munadminSettingsCache = {
    value,
    expiresAt: Date.now() + SETTINGS_TTL_MS,
  };
}

export function invalidateSettingsCache() {
  globalThis.__munadminSettingsCache = undefined;
}

export function computeStatsFromRows(rows: Participant[]): DashboardStats {
  let draft = 0;
  let mailSent = 0;
  let paid = 0;
  let portfolioPending = 0;
  let portfolioAssigned = 0;

  for (const row of rows) {
    if (row.paymentStatus === "draft") draft += 1;
    else if (row.paymentStatus === "mail_sent") mailSent += 1;
    else if (row.paymentStatus === "paid") paid += 1;

    if (row.portfolioStatus === "pending") portfolioPending += 1;
    else if (row.portfolioStatus === "assigned") portfolioAssigned += 1;
  }

  return {
    total: rows.length,
    draft,
    mailSent,
    paid,
    portfolioPending,
    portfolioAssigned,
  };
}

export async function ensureSettings(): Promise<AppSettings> {
  const cached = globalThis.__munadminSettingsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const db = getDb();
  const existing = await db
    .select()
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);

  if (existing[0]) {
    setSettingsCache(existing[0]);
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
    setSettingsCache(inserted);
    return inserted;
  }

  const [retry] = await db
    .select()
    .from(settings)
    .where(eq(settings.id, 1))
    .limit(1);

  setSettingsCache(retry!);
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
  delegateType?: DelegateType;
  delegationType?: DelegationType;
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

  if (filters?.delegateType) {
    conditions.push(eq(participants.delegateType, filters.delegateType));
  }

  if (filters?.delegationType) {
    conditions.push(eq(participants.delegationType, filters.delegationType));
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
    participant?: Participant;
    paymentLinkOverride?: string;
    committeeOverride?: string;
    delegateTypeOverride?: DelegateType;
    delegationTypeOverride?: DelegationType;
    feeAmountOverride?: number;
    subjectOverride?: string;
  }
) {
  const db = getDb();

  const [participant, appSettings] = await Promise.all([
    options?.participant
      ? Promise.resolve(options.participant)
      : db
          .select()
          .from(participants)
          .where(eq(participants.id, participantId))
          .limit(1)
          .then((rows) => rows[0] ?? null),
    ensureSettings(),
  ]);

  if (!participant) {
    return { ok: false as const, status: 404, error: "Participant not found" };
  }

  const effectivePaymentLink =
    options?.paymentLinkOverride?.trim() || participant.paymentLink;
  const effectiveCommittee =
    options?.committeeOverride?.trim() || participant.committee || "";
  const effectiveDelegateType =
    options?.delegateTypeOverride ?? participant.delegateType;
  const effectiveDelegationType =
    options?.delegationTypeOverride ?? participant.delegationType;
  const effectiveFeeAmount =
    options?.feeAmountOverride !== undefined
      ? options.feeAmountOverride
      : participant.feeAmount;

  const vars = {
    name: participant.name,
    email: participant.email,
    phone: participant.phone,
    committee: effectiveCommittee,
    delegateType: effectiveDelegateType,
    delegationType: effectiveDelegationType,
    feeAmount: effectiveFeeAmount,
    paymentLink: effectivePaymentLink,
    eventName: appSettings.eventName,
    bankName: appSettings.bankName,
    accountName: appSettings.accountName,
    accountNumber: appSettings.accountNumber,
    ifscCode: appSettings.ifscCode,
  };

  const subjectTemplate =
    options?.subjectOverride?.trim() || appSettings.emailSubjectTemplate;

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
  const overridePatch = {
    paymentLink: effectivePaymentLink,
    committee: effectiveCommittee || participant.committee,
    delegateType: effectiveDelegateType,
    delegationType: effectiveDelegationType,
    feeAmount: effectiveFeeAmount,
  };

  const logInsertPromise = db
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

  if (delivery.status === "failed") {
    const shouldPatchOverride =
      overridePatch.paymentLink !== participant.paymentLink ||
      overridePatch.committee !== participant.committee ||
      overridePatch.delegateType !== participant.delegateType ||
      overridePatch.delegationType !== participant.delegationType ||
      overridePatch.feeAmount !== participant.feeAmount;

    const [[logEntry]] = await Promise.all([
      logInsertPromise,
      shouldPatchOverride
        ? db
            .update(participants)
            .set({ ...overridePatch, updatedAt: now })
            .where(eq(participants.id, participant.id))
        : Promise.resolve(null),
    ]);

    return {
      ok: false as const,
      status: 502,
      error: delivery.errorMessage || "Failed to send email via SMTP",
      log: logEntry,
    };
  }

  const nextPaymentStatus: PaymentStatus =
    participant.paymentStatus === "paid" ? "paid" : "mail_sent";

  const [[logEntry], [updatedParticipant]] = await Promise.all([
    logInsertPromise,
    db
      .update(participants)
      .set({
        ...overridePatch,
        paymentStatus: nextPaymentStatus,
        emailSentCount: sql`${participants.emailSentCount} + 1`,
        lastEmailSentAt: now,
        updatedAt: now,
      })
      .where(eq(participants.id, participant.id))
      .returning(),
  ]);

  return {
    ok: true as const,
    participant: updatedParticipant,
    log: logEntry,
    delivery,
  };
}

export async function sendPortfolioEmailForParticipant(
  participantId: string,
  options?: { participant?: Participant }
) {
  const db = getDb();

  const [participant, appSettings] = await Promise.all([
    options?.participant
      ? Promise.resolve(options.participant)
      : db
          .select()
          .from(participants)
          .where(eq(participants.id, participantId))
          .limit(1)
          .then((rows) => rows[0] ?? null),
    ensureSettings(),
  ]);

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

  const vars = {
    name: participant.name,
    email: participant.email,
    phone: participant.phone,
    committee: participant.committee,
    delegateType: participant.delegateType,
    delegationType: participant.delegationType,
    feeAmount: participant.feeAmount,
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
  const logInsertPromise = db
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
    const [logEntry] = await logInsertPromise;
    return {
      ok: false as const,
      status: 502,
      error: delivery.errorMessage || "Failed to send allocation email via SMTP",
      log: logEntry,
    };
  }

  const [[logEntry], [updatedParticipant]] = await Promise.all([
    logInsertPromise,
    db
      .update(participants)
      .set({
        portfolioEmailSentCount: sql`${participants.portfolioEmailSentCount} + 1`,
        lastPortfolioEmailSentAt: now,
        updatedAt: now,
      })
      .where(eq(participants.id, participant.id))
      .returning(),
  ]);

  return {
    ok: true as const,
    participant: updatedParticipant,
    log: logEntry,
    delivery,
  };
}
