import { getUser } from '@netlify/identity'
import { desc, eq } from 'drizzle-orm'

import { db } from '../../db/index'
import { homeSettings, profile, projects, studioOwner } from '../../db/schema'
import {
  type BenchMode,
  type HomeContent,
  defaultHomeContent,
} from '@/data/home'
import type {
  Artist,
  Project,
  ProjectStatus,
  ProjectType,
} from '@/data/projects'

/** Server-only catalog access. Import only from server function handlers. */

export type ProjectRow = typeof projects.$inferSelect

const fallbackArtist: Artist = {
  name: 'Your name',
  location: '',
  since: new Date().getUTCFullYear(),
  bio: '',
}

export function toProject(row: ProjectRow): Project {
  return {
    slug: row.slug,
    artist: row.artist,
    title: row.title,
    type: row.type as ProjectType,
    status: row.status as ProjectStatus,
    year: row.year,
    date: row.date,
    cover: row.cover || undefined,
    sleeve: { bg: row.sleeveBg, ink: row.sleeveInk },
    tagline: row.tagline,
    genres: row.genres,
    notes: row.notes,
    tracks: row.tracks,
    credits: row.credits,
    files: row.files,
    links: row.links.length ? row.links : undefined,
    progress: row.progress ?? undefined,
  }
}

export async function loadArtist(): Promise<Artist> {
  const [row] = await db.select().from(profile).where(eq(profile.id, 1))
  if (!row) return fallbackArtist
  return {
    name: row.name,
    location: row.location,
    since: row.since,
    bio: row.bio,
  }
}

export async function loadProjects(opts: { includeDrafts: boolean }) {
  const query = db.select().from(projects)
  const rows = await (
    opts.includeDrafts ? query : query.where(eq(projects.published, true))
  ).orderBy(desc(projects.date), desc(projects.id))
  return rows
}

/**
 * Returns the signed-in Identity user when they own the Studio, otherwise null.
 *
 * The Studio belongs to one account. The first confirmed account to sign in (or
 * sign up — see netlify/functions/identity.mts) claims it; every other account
 * is refused from then on.
 */
export async function getOwner() {
  const user = await getUser()
  const email = user?.email?.trim().toLowerCase()
  if (!user || !email) return null
  const ownerEmail = await claimOrReadOwner(email)
  return ownerEmail === email ? { id: user.id, email } : null
}

export async function readOwnerEmail(): Promise<string | null> {
  const [row] = await db.select().from(studioOwner).where(eq(studioOwner.id, 1))
  return row?.email ?? null
}

/** Claims the Studio for `email` if nobody owns it yet. Returns the owner's email. */
export async function claimOrReadOwner(email: string): Promise<string> {
  const existing = await readOwnerEmail()
  if (existing) return existing
  await db
    .insert(studioOwner)
    .values({ id: 1, email: email.trim().toLowerCase() })
    .onConflictDoNothing()
  return (await readOwnerEmail()) ?? email
}

/** Front-page wording and picks, with project ids turned into slugs. */
export async function loadHomeContent(
  rows: ProjectRow[],
): Promise<HomeContent> {
  const [settings] = await db
    .select()
    .from(homeSettings)
    .where(eq(homeSettings.id, 1))
  if (!settings) return defaultHomeContent
  const slugFor = (id: number | null) =>
    rows.find((r) => r.id === id)?.slug ?? null
  return {
    heroTitle: settings.heroTitle,
    heroAccent: settings.heroAccent,
    heroIntro: settings.heroIntro,
    shelfTitle: settings.shelfTitle,
    aboutAccent: settings.aboutAccent,
    benchLabel: settings.benchLabel,
    featuredSlug: slugFor(settings.featuredProjectId),
    benchMode: settings.benchMode as BenchMode,
    benchSlug: slugFor(settings.benchProjectId),
  }
}
