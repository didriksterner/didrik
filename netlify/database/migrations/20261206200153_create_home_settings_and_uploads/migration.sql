CREATE TABLE "home_settings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"hero_title" text DEFAULT 'Every record,
every sketch,' NOT NULL,
	"hero_accent" text DEFAULT 'kept in one place.' NOT NULL,
	"hero_intro" text DEFAULT 'Albums, EPs, scores, field recordings and the demos that never shipped — with liner notes, credits and the session files behind each one.' NOT NULL,
	"shelf_title" text DEFAULT 'Everything, newest first' NOT NULL,
	"about_accent" text DEFAULT 'one long-running archive.' NOT NULL,
	"featured_project_id" integer,
	"bench_mode" text DEFAULT 'auto' NOT NULL,
	"bench_project_id" integer,
	"bench_label" text DEFAULT 'On the bench' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uploads" (
	"id" text PRIMARY KEY,
	"project_id" integer,
	"purpose" text NOT NULL,
	"filename" text NOT NULL,
	"content_type" text NOT NULL,
	"size" bigint NOT NULL,
	"chunk_size" integer NOT NULL,
	"chunk_count" integer NOT NULL,
	"status" text DEFAULT 'uploading' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"completed_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_featured_project_id_projects_id_fkey" FOREIGN KEY ("featured_project_id") REFERENCES "projects"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "home_settings" ADD CONSTRAINT "home_settings_bench_project_id_projects_id_fkey" FOREIGN KEY ("bench_project_id") REFERENCES "projects"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "uploads" ADD CONSTRAINT "uploads_project_id_projects_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE SET NULL;