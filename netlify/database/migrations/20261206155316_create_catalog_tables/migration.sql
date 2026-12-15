CREATE TABLE "profile" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"name" text NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"since" integer NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" serial PRIMARY KEY,
	"slug" text NOT NULL UNIQUE,
	"catalog_no" text NOT NULL,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"status" text NOT NULL,
	"year" integer NOT NULL,
	"date" text NOT NULL,
	"cover" text,
	"sleeve_bg" text DEFAULT '#2b2a24' NOT NULL,
	"sleeve_ink" text DEFAULT '#e8a87c' NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"genres" jsonb DEFAULT '[]' NOT NULL,
	"notes" jsonb DEFAULT '[]' NOT NULL,
	"tracks" jsonb DEFAULT '[]' NOT NULL,
	"credits" jsonb DEFAULT '[]' NOT NULL,
	"files" jsonb DEFAULT '[]' NOT NULL,
	"links" jsonb DEFAULT '[]' NOT NULL,
	"progress" integer,
	"published" boolean DEFAULT true NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "studio_owner" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"email" text NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL
);
