ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'user';--> statement-breakpoint
ALTER TABLE "job_searches" ADD COLUMN "status" text DEFAULT 'completed' NOT NULL;--> statement-breakpoint
ALTER TABLE "job_searches" ADD COLUMN "error_message" text;--> statement-breakpoint
CREATE INDEX "job_searches_status_updated_at_idx" ON "job_searches" USING btree ("status","updated_at");