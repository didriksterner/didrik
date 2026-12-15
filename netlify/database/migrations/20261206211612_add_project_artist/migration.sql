ALTER TABLE "projects" ADD COLUMN "artist" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ALTER COLUMN "catalog_no" SET DEFAULT '';