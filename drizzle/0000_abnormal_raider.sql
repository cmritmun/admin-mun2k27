CREATE TABLE "email_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"participant_id" uuid NOT NULL,
	"to_email" text NOT NULL,
	"subject" text NOT NULL,
	"payment_link" text NOT NULL,
	"body_html" text NOT NULL,
	"body_text" text NOT NULL,
	"delivery_mode" text NOT NULL,
	"status" text NOT NULL,
	"provider_message_id" text,
	"error_message" text,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"payment_link" text NOT NULL,
	"payment_status" text DEFAULT 'draft' NOT NULL,
	"email_sent_count" integer DEFAULT 0 NOT NULL,
	"last_email_sent_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"portfolio_status" text DEFAULT 'none' NOT NULL,
	"committee" text,
	"portfolio" text,
	"portfolio_assigned_at" timestamp with time zone,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"event_name" text DEFAULT 'MUN Conference 2026' NOT NULL,
	"default_payment_link" text DEFAULT '' NOT NULL,
	"email_subject_template" text NOT NULL,
	"email_body_template" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_logs_participant_id_idx" ON "email_logs" USING btree ("participant_id");--> statement-breakpoint
CREATE INDEX "email_logs_sent_at_idx" ON "email_logs" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "participants_payment_status_idx" ON "participants" USING btree ("payment_status");--> statement-breakpoint
CREATE INDEX "participants_portfolio_status_idx" ON "participants" USING btree ("portfolio_status");--> statement-breakpoint
CREATE INDEX "participants_email_idx" ON "participants" USING btree ("email");--> statement-breakpoint
CREATE INDEX "participants_created_at_idx" ON "participants" USING btree ("created_at");