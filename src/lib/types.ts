export type PaymentStatus = "draft" | "mail_sent" | "paid";
export type PortfolioStatus = "none" | "pending" | "assigned";
export type EmailDeliveryMode = "smtp" | "preview";
export type EmailLogStatus = "sent" | "previewed" | "failed";
export type EmailType = "payment" | "portfolio";
export type DelegateType = "internal" | "external";
export type DelegationType = "single" | "group";

export interface SettingsDTO {
  id: number;
  eventName: string;
  bannerUrl: string;
  defaultPaymentLink: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
  portfolioEmailSubjectTemplate: string;
  portfolioEmailBodyTemplate: string;
  updatedAt: string;
}

export interface ParticipantDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  delegateType: DelegateType | null;
  delegationType: DelegationType | null;
  feeAmount: number | null;
  paymentLink: string;
  paymentStatus: PaymentStatus;
  emailSentCount: number;
  lastEmailSentAt: string | null;
  paidAt: string | null;
  portfolioStatus: PortfolioStatus;
  committee: string | null;
  portfolio: string | null;
  portfolioAssignedAt: string | null;
  portfolioEmailSentCount: number;
  lastPortfolioEmailSentAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailLogDTO {
  id: string;
  participantId: string;
  participantName: string | null;
  emailType: EmailType;
  toEmail: string;
  subject: string;
  paymentLink: string;
  bodyHtml?: string;
  bodyText?: string;
  deliveryMode: EmailDeliveryMode;
  status: EmailLogStatus;
  providerMessageId: string | null;
  errorMessage: string | null;
  sentAt: string;
}

export interface StatsDTO {
  total: number;
  draft: number;
  mailSent: number;
  paid: number;
  portfolioPending: number;
  portfolioAssigned: number;
}

export interface EmailConfigDTO {
  mode: EmailDeliveryMode;
  fromAddress: string;
}
