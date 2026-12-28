ALTER TABLE "email_logs" ADD COLUMN "email_type" text DEFAULT 'payment' NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "portfolio_email_sent_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "participants" ADD COLUMN "last_portfolio_email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "portfolio_email_subject_template" text DEFAULT 'Official Portfolio Allocation — {{committee}} | {{eventName}}' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "portfolio_email_body_template" text DEFAULT 'Dear {{name}},

Congratulations! Your payment has been verified and your official allocation for {{eventName}} (28th – 30th January 2027) is now confirmed.

{{allocationCard}}

Further details including your committee Background Guide, Rules of Procedure, and reporting schedule will be shared shortly. Please review your allotment carefully and reach out by replying to this email if you have any questions.

We look forward to welcoming you to committee sessions.

Yours sincerely,
The Secretariat
{{eventName}}
Verity. Voice. Vision.' NOT NULL;