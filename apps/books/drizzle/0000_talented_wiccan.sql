CREATE SCHEMA "books";
--> statement-breakpoint
CREATE TABLE "books"."books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"isbn" text,
	"title" text NOT NULL,
	"authors" text DEFAULT '' NOT NULL,
	"cover_url" text,
	"note" text,
	"lendable" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "books_group_owner_idx" ON "books"."books" USING btree ("group_id","owner_id");