import { z } from "zod";
import { COMMITTEES } from "./committees";

export const uuidSchema = z.string().uuid("Invalid participant ID");

export const committeeSchema = z.enum(COMMITTEES, {
  error: "Select a valid committee (DISEC, UNHRC, AIPPM, IP, or UNCSW)",
});

export const delegateTypeSchema = z.enum(["internal", "external"], {
  error: "Select whether the delegate is Internal or External",
});

export const delegationTypeSchema = z.enum(["single", "group"], {
  error: "Select Single Delegate or Group Delegation",
});

export const feeAmountSchema = z.preprocess(
  (val) => {
    if (typeof val === "string") {
      const trimmed = val.trim();
      return trimmed === "" ? NaN : Number(trimmed);
    }
    if (typeof val === "number") return val;
    return NaN;
  },
  z
    .number({ error: "Enter a valid fee amount" })
    .finite("Enter a valid fee amount")
    .int("Fee amount must be a whole number")
    .min(0, "Fee amount cannot be negative")
    .max(10_000_000, "Fee amount is too large")
);

export const httpUrlSchema = z
  .string()
  .trim()
  .url("Enter a valid URL starting with https:// or http://")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Confirmation form link must start with https:// or http://");

export const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Default confirmation form link must start with https:// or http://");

export const optionalBannerUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith("/") && !val.startsWith("//")) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Banner URL must be a relative path (/...) or an http(s) URL");

export const createParticipantSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160),
  email: z.string().trim().email("Enter a valid email address").max(200),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[+0-9()\-\s.]+$/, "Phone number contains invalid characters"),
  delegateType: delegateTypeSchema,
  delegationType: delegationTypeSchema,
  feeAmount: feeAmountSchema,
  committee: committeeSchema,
  paymentLink: httpUrlSchema,
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  sendImmediately: z.boolean().optional().default(false),
});

export const updateParticipantSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(160).optional(),
  email: z.string().trim().email("Enter a valid email address").max(200).optional(),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[+0-9()\-\s.]+$/, "Phone number contains invalid characters")
    .optional(),
  delegateType: delegateTypeSchema.optional(),
  delegationType: delegationTypeSchema.optional(),
  feeAmount: feeAmountSchema.optional(),
  committee: committeeSchema.optional(),
  paymentLink: httpUrlSchema.optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const sendEmailSchema = z.object({
  paymentLink: httpUrlSchema.optional(),
  committee: committeeSchema.optional(),
  delegateType: delegateTypeSchema.optional(),
  delegationType: delegationTypeSchema.optional(),
  feeAmount: feeAmountSchema.optional(),
  subject: z.string().trim().min(1).max(240).optional(),
});

export const assignPortfolioSchema = z.object({
  committee: committeeSchema,
  portfolio: z.string().trim().min(1, "Portfolio is required").max(160),
  sendEmail: z.boolean().optional().default(true),
});

export const unmarkPaidSchema = z.object({
  force: z.boolean().optional().default(false),
});

export const updateSettingsSchema = z.object({
  eventName: z.string().trim().min(1, "Event name is required").max(160),
  bannerUrl: optionalBannerUrlSchema,
  defaultPaymentLink: optionalHttpUrlSchema,
  bankName: z.string().trim().max(120),
  accountName: z.string().trim().max(160),
  accountNumber: z.string().trim().max(60),
  ifscCode: z.string().trim().max(30),
  emailSubjectTemplate: z
    .string()
    .trim()
    .min(1, "Subject template is required")
    .max(240),
  emailBodyTemplate: z
    .string()
    .trim()
    .min(1, "Body template is required")
    .max(5000),
  portfolioEmailSubjectTemplate: z
    .string()
    .trim()
    .min(1, "Portfolio email subject template is required")
    .max(240),
  portfolioEmailBodyTemplate: z
    .string()
    .trim()
    .min(1, "Portfolio email body template is required")
    .max(5000),
});

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatZodError(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" • ");
}
