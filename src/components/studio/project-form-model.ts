import { z } from 'zod'

import {
  type Project,
  fileKinds,
  projectStatuses,
  projectTypes,
} from '@/data/projects'
import { type ProjectInput, projectInput } from '@/lib/catalog-schema'
import { formatDuration, parseDuration } from '@/lib/format'

/** The editor works with text fields; this converts them to and from a project. */

const shape = projectInput.shape

export const projectFormSchema = z.object({
  title: shape.title,
  slug: shape.slug,
  artist: shape.artist,
  type: z.enum(projectTypes),
  status: z.enum(projectStatuses),
  date: shape.date,
  published: z.boolean(),
  progress: z
    .string()
    .trim()
    .refine(
      (v) => v === '' || (/^\d+$/.test(v) && Number(v) <= 100),
      'Use a number from 0 to 100',
    ),
  tagline: shape.tagline,
  cover: shape.cover,
  sleeveBg: shape.sleeveBg,
  sleeveInk: shape.sleeveInk,
  genres: z.string().max(1000),
  notes: z.string().max(50000),
  tracks: z.array(
    z.object({
      title: z.string().trim().min(1, 'Track needs a title').max(200),
      duration: z
        .string()
        .refine(
          (v) => parseDuration(v) !== null,
          'Use minutes:seconds, e.g. 4:12',
        ),
      note: z.string().trim().max(120),
      lyrics: z.string().max(20000).optional(),
      /** '' without a recording, `pending:…` while uploading, else the upload id. */
      audioId: z.string(),
      audioName: z.string(),
    }),
  ),
  credits: shape.credits,
  links: shape.links,
  files: z.array(
    z.object({
      kind: z.enum(fileKinds),
      label: z.string().trim().min(1, 'Add a label').max(200),
      format: z.string().trim().max(80),
      size: z.string().trim().max(40),
      added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
      /** '' when only described, otherwise the id of the uploaded file. */
      uploadId: z.string(),
      fileName: z.string(),
      bytes: z.number().int().min(0),
    }),
  ),
})
export type ProjectFormValues = z.infer<typeof projectFormSchema>

export const today = () => new Date().toISOString().slice(0, 10)

export function emptyProjectForm(artist: string): ProjectFormValues {
  return {
    title: '',
    slug: '',
    artist,
    type: 'album',
    status: 'released',
    date: today(),
    published: false,
    progress: '',
    tagline: '',
    cover: '',
    sleeveBg: '#2b2a24',
    sleeveInk: '#e8a87c',
    genres: '',
    notes: '',
    tracks: [{ title: '', duration: '', note: '', audioId: '', audioName: '' }],
    credits: [],
    links: [],
    files: [],
  }
}

export function projectToForm(
  p: Project,
  published: boolean,
): ProjectFormValues {
  return {
    title: p.title,
    slug: p.slug,
    artist: p.artist,
    type: p.type,
    status: p.status,
    date: p.date,
    published,
    progress: p.progress === undefined ? '' : String(p.progress),
    tagline: p.tagline,
    cover: p.cover ?? '',
    sleeveBg: p.sleeve.bg,
    sleeveInk: p.sleeve.ink,
    genres: p.genres.join(', '),
    notes: p.notes.join('\n\n'),
    tracks: p.tracks.map((t) => ({
      title: t.title,
      duration: formatDuration(t.duration),
      note: t.note ?? '',
      lyrics: t.lyrics ?? '',
      audioId: t.audioId ?? '',
      audioName: t.audioName ?? '',
    })),
    credits: p.credits,
    links: p.links ?? [],
    files: p.files.map((f) => ({
      kind: f.kind,
      label: f.label,
      format: f.format,
      size: f.size,
      added: f.added,
      uploadId: f.uploadId ?? '',
      fileName: f.fileName ?? '',
      bytes: f.bytes ?? 0,
    })),
  }
}

export function formToInput(v: ProjectFormValues): ProjectInput {
  return {
    ...v,
    progress: v.progress === '' ? null : Number(v.progress),
    genres: v.genres
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean),
    notes: v.notes
      .split(/\n\s*\n/)
      .map((n) => n.trim())
      .filter(Boolean),
    tracks: v.tracks.map((t) => ({
      title: t.title.trim(),
      duration: parseDuration(t.duration) ?? 0,
      ...(t.note.trim() ? { note: t.note.trim() } : {}),
      ...(t.lyrics?.trim() ? { lyrics: t.lyrics.trim() } : {}),
      ...(t.audioId ? { audioId: t.audioId, audioName: t.audioName } : {}),
    })),
    files: v.files.map(({ uploadId, fileName, bytes, ...rest }) =>
      uploadId ? { ...rest, uploadId, fileName, bytes } : rest,
    ),
  }
}

/** A Project built from the form, for the live sleeve preview. */
export function formToPreview(v: ProjectFormValues): Project {
  return {
    slug: v.slug,
    artist: v.artist,
    title: v.title || 'Untitled',
    type: v.type,
    status: v.status,
    year: Number(v.date.slice(0, 4)) || new Date().getUTCFullYear(),
    date: v.date,
    cover: /^(https?:\/\/|\/)/.test(v.cover) ? v.cover : undefined,
    sleeve: { bg: v.sleeveBg, ink: v.sleeveInk },
    tagline: v.tagline,
    genres: [],
    notes: [],
    tracks: [],
    credits: [],
    files: [],
  }
}
