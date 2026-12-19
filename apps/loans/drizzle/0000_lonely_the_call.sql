CREATE SCHEMA "loans";
--> statement-breakpoint
CREATE TYPE "loans"."loan_status" AS ENUM('requested', 'approved', 'declined', 'cancelled', 'handed_over', 'returned');--> statement-breakpoint
CREATE TABLE "loans"."loans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"book_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"borrower_id" uuid NOT NULL,
	"status" "loans"."loan_status" DEFAULT 'requested' NOT NULL,
	"due_date" date NOT NULL,
	"message" text,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"handed_over_at" timestamp with time zone,
	"returned_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "loans_book_idx" ON "loans"."loans" USING btree ("book_id");--> statement-breakpoint
CREATE INDEX "loans_owner_idx" ON "loans"."loans" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "loans_borrower_idx" ON "loans"."loans" USING btree ("borrower_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loans_one_active_per_book" ON "loans"."loans" USING btree ("book_id") WHERE "loans"."loans"."status" in ('approved', 'handed_over');