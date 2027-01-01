ALTER TABLE "settings" ALTER COLUMN "portfolio_email_body_template" SET DEFAULT 'Dear {{name}},

Congratulations! Your payment has been verified and your official allocation for {{eventName}} (28 · 29 · 30 December) is now confirmed.

{{allocationCard}}

Further details including your committee Background Guide, Rules of Procedure, and reporting schedule will be shared shortly. Please review your allotment carefully and reach out by replying to this email if you have any questions.

We look forward to welcoming you to committee sessions.

Yours sincerely,
The Secretariat
{{eventName}}
Verity. Voice. Vision.';--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "delegate_type" text;--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "delegation_type" text;--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "fee_amount" integer;--> statement-breakpoint
CREATE INDEX "participants_delegate_type_idx" ON "participants" USING btree ("delegate_type");--> statement-breakpoint
CREATE INDEX "participants_delegation_type_idx" ON "participants" USING btree ("delegation_type");