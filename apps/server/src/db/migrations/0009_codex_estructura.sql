CREATE TABLE "army_lists" (
	"army" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"data" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "special_rules" ADD COLUMN "links" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "special_rules" ADD COLUMN "section_order" integer;--> statement-breakpoint
ALTER TABLE "special_rules" ADD COLUMN "book_order" integer;--> statement-breakpoint
ALTER TABLE "special_rules" ADD COLUMN "figures" jsonb DEFAULT '[]'::jsonb NOT NULL;