import { createServerFn } from '@tanstack/react-start'
import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'

import { type BenchMode, homeDefaults } from '@/data/home'
import { projectArtists } from '@/data/projects'

import { db } from '../../db/index'
import { homeSettings, profile, projects } from '../../db/schema'
import { loadArtist, loadProjects, toProject } from './catalog.server'
import { requireOwner } from './require-owner'
import { uploadIdFromCover } from './upload-limits'
import {
  assertUploadsUsable,
  deleteProjectUploads,
  syncProjectUploads,
} from './uploads.server'
import { homeInput, profileInput, projectInput } from './catalog-schema'

// Every function here runs `requireOwner`, so access is enforced on the server
// regardless of which page calls it.

const idInput = z.object({ id: z.number().int().positive() })

export const getStudioOverview = createServerFn({ method: 'GET' })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const [artist, rows] = await Promise.all([
      loadArtist(),
      loadProjects({ includeDrafts: true }),
    ])
    return {
      owner: { email: context.owner.email },
      artist,
      projects: rows.map((row) => ({
        id: row.id,
        published: row.published,
        isSample: row.isSample,
        updatedAt: row.updatedAt.toISOString(),
        project: toProject(row),
      })),
    }
  })

export const getStudioProject = createServerFn({ method: 'GET' })
  .middleware([requireOwner])
  .validator(idInput)
  .handler(async ({ data }) => {
    const [row] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, data.id))
    if (!row) return null
    return {
      id: row.id,
      published: row.published,
      project: toProject(row),
      artists: await knownArtists(),
    }
  })

/** Artist names already used, for suggestions in the editor. */
async function knownArtists() {
  const [rows, owner] = await Promise.all([
    db.select({ artist: projects.artist }).from(projects),
    loadArtist(),
  ])
  const names = projectArtists(rows)
  if (owner.name && !names.includes(owner.name)) names.push(owner.name)
  return names
}

/** Defaults for a new project: credited to the profile name unless changed. */
export const getNewProjectDefaults = createServerFn({ method: 'GET' })
  .middleware([requireOwner])
  .handler(async () => {
    const [owner, artists] = await Promise.all([loadArtist(), knownArtists()])
    return { artist: owner.name, artists }
  })

export const saveProject = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(
    z.object({
      id: z.number().int().positive().nullable(),
      project: projectInput,
    }),
  )
  .handler(async ({ data }) => {
    const p = data.project
    const clash = await db
      .select({ id: projects.id })
      .from(projects)
      .where(
        data.id
          ? and(eq(projects.slug, p.slug), ne(projects.id, data.id))
          : eq(projects.slug, p.slug),
      )
    if (clash.length) {
      throw new Error(
        `Another project already uses the address /projects/${p.slug}. Pick a different URL slug.`,
      )
    }

    // Uploaded files must exist, be finished and not belong to another project.
    const referenced = [
      ...(uploadIdFromCover(p.cover)
        ? [{ id: uploadIdFromCover(p.cover)!, purpose: 'cover' as const }]
        : []),
      ...p.files.flatMap((f) =>
        f.uploadId ? [{ id: f.uploadId, purpose: 'vault' as const }] : [],
      ),
      ...p.tracks.flatMap((t) =>
        t.audioId ? [{ id: t.audioId, purpose: 'audio' as const }] : [],
      ),
    ]
    const uploadRows = await assertUploadsUsable(referenced, data.id)
    // Name and size of an uploaded file come from the upload, not the form.
    const files = p.files.map((f) => {
      const row = f.uploadId ? uploadRows.get(f.uploadId) : undefined
      const described = {
        kind: f.kind,
        label: f.label,
        format: f.format,
        size: f.size,
        added: f.added,
      }
      return row
        ? {
            ...described,
            uploadId: row.id,
            fileName: row.filename,
            bytes: row.size,
          }
        : described
    })

    const values = {
      slug: p.slug,
      artist: p.artist,
      title: p.title,
      type: p.type,
      status: p.status,
      year: Number(p.date.slice(0, 4)),
      date: p.date,
      cover: p.cover || null,
      sleeveBg: p.sleeveBg,
      sleeveInk: p.sleeveInk,
      tagline: p.tagline,
      genres: p.genres,
      notes: p.notes,
      // A recording's name comes from its upload, not from the form.
      tracks: p.tracks.map((t) => {
        const row = t.audioId ? uploadRows.get(t.audioId) : undefined
        return {
          title: t.title,
          duration: t.duration,
          ...(t.note ? { note: t.note } : {}),
          ...(t.lyrics ? { lyrics: t.lyrics } : {}),
          ...(row ? { audioId: row.id, audioName: row.filename } : {}),
        }
      }),
      credits: p.credits,
      files,
      links: p.links,
      progress:
        p.status === 'released'
          ? null
          : (p.progress ?? (p.status === 'in-progress' ? 0 : null)),
      published: p.published,
      updatedAt: new Date(),
    }

    if (data.id) {
      const [row] = await db
        .update(projects)
        .set({ ...values, isSample: false })
        .where(eq(projects.id, data.id))
        .returning({ id: projects.id, slug: projects.slug })
      if (!row) throw new Error('That project no longer exists.')
      await syncProjectUploads(row.id, referenced)
      return row
    }
    const [row] = await db
      .insert(projects)
      .values(values)
      .returning({ id: projects.id, slug: projects.slug })
    await syncProjectUploads(row.id, referenced)
    return row
  })

export const deleteProject = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(idInput)
  .handler(async ({ data }) => {
    await deleteProjectUploads(data.id)
    await db.delete(projects).where(eq(projects.id, data.id))
    return { ok: true }
  })

/** Removes the bundled sample projects that haven't been edited. */
export const clearSampleProjects = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .handler(async () => {
    const samples = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.isSample, true))
    for (const { id } of samples) await deleteProjectUploads(id)
    const removed = await db
      .delete(projects)
      .where(eq(projects.isSample, true))
      .returning({ id: projects.id })
    return { removed: removed.length }
  })

export const getStudioProfile = createServerFn({ method: 'GET' })
  .middleware([requireOwner])
  .handler(async () => loadArtist())

export const saveProfile = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(profileInput)
  .handler(async ({ data }) => {
    await db
      .insert(profile)
      .values({ id: 1, ...data })
      .onConflictDoUpdate({
        target: profile.id,
        set: { ...data, updatedAt: new Date() },
      })
    return { ok: true }
  })

/** Front-page settings plus the projects that can be picked for it. */
export const getStudioHome = createServerFn({ method: 'GET' })
  .middleware([requireOwner])
  .handler(async () => {
    const [[settings], rows] = await Promise.all([
      db.select().from(homeSettings).where(eq(homeSettings.id, 1)),
      loadProjects({ includeDrafts: true }),
    ])
    return {
      settings: {
        heroTitle: settings?.heroTitle ?? homeDefaults.heroTitle,
        heroAccent: settings?.heroAccent ?? homeDefaults.heroAccent,
        heroIntro: settings?.heroIntro ?? homeDefaults.heroIntro,
        shelfTitle: settings?.shelfTitle ?? homeDefaults.shelfTitle,
        aboutAccent: settings?.aboutAccent ?? homeDefaults.aboutAccent,
        benchLabel: settings?.benchLabel ?? homeDefaults.benchLabel,
        featuredProjectId: settings?.featuredProjectId ?? null,
        benchMode: (settings?.benchMode ?? 'auto') as BenchMode,
        benchProjectId: settings?.benchProjectId ?? null,
      },
      projects: rows.map((row) => ({
        id: row.id,
        title: row.title,
        artist: row.artist,
        status: row.status,
        published: row.published,
        progress: row.progress,
      })),
    }
  })

export const saveHome = createServerFn({ method: 'POST' })
  .middleware([requireOwner])
  .validator(homeInput)
  .handler(async ({ data }) => {
    const { benchProgress, ...settings } = data
    const values = {
      ...settings,
      benchProjectId: data.benchMode === 'pick' ? data.benchProjectId : null,
    }
    for (const { id, progress } of benchProgress) {
      await db
        .update(projects)
        .set({ progress, updatedAt: new Date() })
        // Released projects don't show a progress bar, so leave them alone.
        .where(and(eq(projects.id, id), ne(projects.status, 'released')))
    }
    await db
      .insert(homeSettings)
      .values({ id: 1, ...values })
      .onConflictDoUpdate({
        target: homeSettings.id,
        set: { ...values, updatedAt: new Date() },
      })
    return { ok: true }
  })
