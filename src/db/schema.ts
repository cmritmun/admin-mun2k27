import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type PaymentStatus = "draft" | "mail_sent" | "paid";
export type PortfolioStatus = "none" | "pending" | "assigned";
export type EmailDeliveryMode = "smtp" | "preview";
export type EmailLogStatus = "sent" | "previewed" | "failed";
export type EmailType = "payment" | "portfolio";
export type DelegateType = "internal" | "external";
export type DelegationType = "single" | "group";

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    delegateType: text("delegate_type").$type<DelegateType>(),
    delegationType: text("delegation_type").$type<DelegationType>(),
    feeAmount: integer("fee_amount"),
    paymentLink: text("payment_link").notNull(),
    paymentStatus: text("payment_status")
      .$type<PaymentStatus>()
      .notNull()
      .default("draft"),
    emailSentCount: integer("email_sent_count").notNull().default(0),
    lastEmailSentAt: timestamp("last_email_sent_at", { withTimezone: true }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    portfolioStatus: text("portfolio_status")
      .$type<PortfolioStatus>()
      .notNull()
      .default("none"),
    committee: text("committee"),
    portfolio: text("portfolio"),
    portfolioAssignedAt: timestamp("portfolio_assigned_at", {
      withTimezone: true,
    }),
    portfolioEmailSentCount: integer("portfolio_email_sent_count")
      .notNull()
      .default(0),
    lastPortfolioEmailSentAt: timestamp("last_portfolio_email_sent_at", {
      withTimezone: true,
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("participants_payment_status_idx").on(table.paymentStatus),
    index("participants_portfolio_status_idx").on(table.portfolioStatus),
    index("participants_delegate_type_idx").on(table.delegateType),
    index("participants_delegation_type_idx").on(table.delegationType),
    index("participants_email_idx").on(table.email),
    index("participants_created_at_idx").on(table.createdAt),
  ]
);

export const emailLogs = pgTable(
  "email_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    emailType: text("email_type").$type<EmailType>().notNull().default("payment"),
    toEmail: text("to_email").notNull(),
    subject: text("subject").notNull(),
    paymentLink: text("payment_link").notNull(),
    bodyHtml: text("body_html").notNull(),
    bodyText: text("body_text").notNull(),
    deliveryMode: text("delivery_mode").$type<EmailDeliveryMode>().notNull(),
    status: text("status").$type<EmailLogStatus>().notNull(),
    providerMessageId: text("provider_message_id"),
    errorMessage: text("error_message"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("email_logs_participant_id_idx").on(table.participantId),
    index("email_logs_sent_at_idx").on(table.sentAt),
  ]
);

export const settings = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  eventName: text("event_name").notNull().default("CMRIT MUN Chapter II"),
  bannerUrl: text("banner_url").notNull().default("/cmrit-mun-banner.jpg"),
  defaultPaymentLink: text("default_payment_link")
    .notNull()
    .default("https://forms.gle/dBmouCByCr2F6nbo8"),
  bankName: text("bank_name").notNull().default("HDFC BANK"),
  accountName: text("account_name")
    .notNull()
    .default("CMR Institute of Technology - T&P"),
  accountNumber: text("account_number").notNull().default("50100877590994"),
  ifscCode: text("ifsc_code").notNull().default("HDFC0001640"),
  emailSubjectTemplate: text("email_subject_template").notNull(),
  emailBodyTemplate: text("email_body_template").notNull(),
  portfolioEmailSubjectTemplate: text("portfolio_email_subject_template")
    .notNull()
    .default("Official Portfolio Allocation — {{committee}} | {{eventName}}"),
  portfolioEmailBodyTemplate: text("portfolio_email_body_template")
    .notNull()
    .default(
      "Dear {{name}},\n\nCongratulations! Your payment has been verified and your official allocation for {{eventName}} (28 · 29 · 30 December) is now confirmed.\n\n{{allocationCard}}\n\nFurther details including your committee Background Guide, Rules of Procedure, and reporting schedule will be shared shortly. Please review your allotment carefully and reach out by replying to this email if you have any questions.\n\nWe look forward to welcoming you to committee sessions.\n\nYours sincerely,\nThe Secretariat\n{{eventName}}\nVerity. Voice. Vision."
    ),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Participant = typeof participants.$inferSelect;
export type NewParticipant = typeof participants.$inferInsert;
export type EmailLog = typeof emailLogs.$inferSelect;
export type AppSettings = typeof settings.$inferSelect;
