CREATE TABLE "rulings" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"title_es" text,
	"body_es" text,
	"document" text DEFAULT '' NOT NULL,
	"section" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"refs" text[] DEFAULT '{}' NOT NULL,
	"search_text" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "rulings_kind_idx" ON "rulings" USING btree ("kind");