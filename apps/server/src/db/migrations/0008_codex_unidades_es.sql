ALTER TABLE "kb_chunks" ADD COLUMN "title_es" text;--> statement-breakpoint
ALTER TABLE "kb_chunks" ADD COLUMN "text_en" text;--> statement-breakpoint
ALTER TABLE "units" ADD COLUMN "es" jsonb;