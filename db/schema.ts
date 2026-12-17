import {
  bigint,
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

import { homeDefaults } from '../src/data/home'

export type TrackRow = {
  title: string
  duration: number
  note?: string
  lyrics?:string
  audioId?: string
  audioName?: string
}
export type CreditRow = { role: string; name: string }
export type LinkRow = { label: string; href: string }
export type FileRow = {
  kind: 'stems' | 'session' | 'demo' | 'lyrics' | 'artwork' | 'master'
  label: string
  format: string
  size: string
  added: string
  /** Set when the file itself has been uploaded to the archive (see `uploads`). */
  uploadId?: string
  /** Original name of the uploaded file. */
  fileName?: string
  /** Exact size of the uploaded file in bytes. */
  bytes?: number
}

/** Every project in the catalog. Nested lists are stored as JSON, in display order. */
export const projects = pgTable('projects', {
  id: serial().primaryKey(),
  slug: text().notNull().unique(),
  /** Who the project is by. Replaced the catalog number shown on the site. */
  artist: text().notNull().default(''),
  /** Legacy catalog number, kept for reference but no longer shown. */
  catalogNo: text('catalog_no').notNull().default(''),
  title: text().notNull(),
  type: text().notNull(),
  status: text().notNull(),
  year: integer().notNull(),
  /**
   * "YYYY", "YYYY-MM" or "YYYY-MM-DD" when the exact day isn't known.
   * For unreleased work this is the last session date.
   */
  date: text().notNull(),
  cover: text(),
  sleeveBg: text('sleeve_bg').notNull().default('#2b2a24'),
  sleeveInk: text('sleeve_ink').notNull().default('#e8a87c'),
  tagline: text().notNull().default(''),
  genres: jsonb().$type<string[]>().notNull().default([]),
  notes: jsonb().$type<string[]>().notNull().default([]),
  tracks: jsonb().$type<TrackRow[]>().notNull().default([]),
  credits: jsonb().$type<CreditRow[]>().notNull().default([]),
  files: jsonb().$type<FileRow[]>().notNull().default([]),
  links: jsonb().$type<LinkRow[]>().notNull().default([]),
  progress: integer(),
  /** Drafts stay in the Studio and are hidden from the public site. */
  published: boolean().notNull().default(true),
  /** Marks the bundled sample projects so they can be cleared in one go. */
  isSample: boolean('is_sample').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

/** The artist profile shown across the site. Always a single row with id 1. */
export const profile = pgTable('profile', {
  id: integer().primaryKey().default(1),
  name: text().notNull(),
  location: text().notNull().default(''),
  since: integer().notNull(),
  bio: text().notNull().default(''),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

/** The one account allowed into the Studio. Single row with id 1. */
export const studioOwner = pgTable('studio_owner', {
  id: integer().primaryKey().default(1),
  email: text().notNull(),
  claimedAt: timestamp('claimed_at').notNull().defaultNow(),
})

/** Front-page text and picks. Always a single row with id 1. */
export const homeSettings = pgTable('home_settings', {
  id: integer().primaryKey().default(1),
  heroTitle: text('hero_title').notNull().default(homeDefaults.heroTitle),
  heroAccent: text('hero_accent').notNull().default(homeDefaults.heroAccent),
  heroIntro: text('hero_intro').notNull().default(homeDefaults.heroIntro),
  shelfTitle: text('shelf_title').notNull().default(homeDefaults.shelfTitle),
  aboutAccent: text('about_accent').notNull().default(homeDefaults.aboutAccent),
  /** Project shown in the hero. Null means the newest release. */
  featuredProjectId: integer('featured_project_id').references(
    () => projects.id,
    { onDelete: 'set null' },
  ),
  /** 'auto' shows every in-progress project, 'pick' one project, 'none' hides the section. */
  benchMode: text('bench_mode').notNull().default('auto'),
  benchProjectId: integer('bench_project_id').references(() => projects.id, {
    onDelete: 'set null',
  }),
  benchLabel: text('bench_label').notNull().default(homeDefaults.benchLabel),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
})

/**
 * Files uploaded from the Studio. The bytes live in Netlify Blobs, split into
 * chunks under `files/<id>/<index>`; this table records what each upload is.
 */
export const uploads = pgTable('uploads', {
  id: text().primaryKey(),
  /** Set once a saved project references the upload. */
  projectId: integer('project_id').references(() => projects.id, {
    onDelete: 'set null',
  }),
  /** 'cover' (public image) or 'vault' (private file). */
  purpose: text().notNull(),
  filename: text().notNull(),
  contentType: text('content_type').notNull(),
  size: bigint({ mode: 'number' }).notNull(),
  chunkSize: integer('chunk_size').notNull(),
  chunkCount: integer('chunk_count').notNull(),
  /** 'uploading' until every chunk has arrived, then 'ready'. */
  status: text().notNull().default('uploading'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  completedAt: timestamp('completed_at'),
})
