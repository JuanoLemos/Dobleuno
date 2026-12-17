ALTER TABLE "magic_items" ADD COLUMN "format" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "special_rules" ADD COLUMN "format" text[] DEFAULT '{}' NOT NULL;