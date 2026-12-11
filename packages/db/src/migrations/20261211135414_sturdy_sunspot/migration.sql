ALTER TABLE "forms" ADD COLUMN "published_title" text;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "published_content" jsonb;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "published_at" timestamp with time zone;