ALTER TABLE "settings" ALTER COLUMN "banner_url" SET DEFAULT '/cmrit-mun-banner.jpg';--> statement-breakpoint
ALTER TABLE "settings" ALTER COLUMN "default_payment_link" SET DEFAULT 'https://forms.gle/dBmouCByCr2F6nbo8';--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "bank_name" text DEFAULT 'HDFC BANK' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "account_name" text DEFAULT 'CMR Institute of Technology - T&P' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "account_number" text DEFAULT '50100877590994' NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "ifsc_code" text DEFAULT 'HDFC0001640' NOT NULL;