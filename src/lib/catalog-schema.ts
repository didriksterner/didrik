import { z } from 'zod'

import { benchModes } from '@/data/home'
import { fileKinds, projectStatuses, projectTypes } from '@/data/projects'
import { isPartialDate } from '@/lib/format'

/** Validation shared by the Studio forms and the server functions that save them. */

const text = (max: number) => z.string().trim().max(max)
const hex = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex color, e.g. #2b2a24')

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const coverSchema = text(2000).refine(
  (v) => v === '' || v.startsWith('/') || /^https?:\/\//.test(v),
  'Use a full https:// link or a path starting with /',
)

const hrefSchema = text(2000).refine(
  (v) => v === '#' || /^https?:\/\//.test(v) || v.startsWith('mailto:'),
  'Use a full link starting with https://',
)

export const uploadIdSchema = z.uuid()

export const projectInput = z.object({
  title: text(200).min(1, 'Add a title'),
  slug: text(120).regex(
    slugPattern,
    'Lowercase letters, numbers and single hyphens only',
  ),
  artist: text(120).min(1, 'Add the artist'),
  type: z.enum(projectTypes),
  status: z.enum(projectStatuses),
  date: z
    .string()
    .refine(isPartialDate, 'Pick a year, a month or an exact date'),
  published: z.boolean(),
  progress: z.number().int().min(0).max(100).nullable(),
  tagline: text(400),
  cover: coverSchema,
  sleeveBg: hex,
  sleeveInk: hex,
  genres: z.array(text(60).min(1)).max(20),
  notes: z.array(text(5000).min(1)).max(50),
  tracks: z
    .array(
      z.object({
        title: text(200).min(1, 'Track needs a title'),
        duration: z.number().int().min(0).max(86400),
        note: text(120).optional(),
        lyrics: text(20000).optional(),
        audioId: uploadIdSchema.optional(),
        audioName: text(255).optional(),
      }),
    )
    .max(300),
  credits: z
    .array(
      z.object({
        role: text(120).min(1, 'Add a role'),
        name: text(200).min(1, 'Add a name'),
      }),
    )
    .max(100),
  links: z
    .array(
      z.object({
        label: text(60).min(1, 'Add a label'),
        href: hrefSchema,
      }),
    )
    .max(30),
  files: z
    .array(
      z.object({
        kind: z.enum(fileKinds),
        label: text(200).min(1, 'Add a label'),
        format: text(80),
        size: text(40),
        added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date'),
        uploadId: uploadIdSchema.optional(),
        fileName: text(255).optional(),
        bytes: z.number().int().min(0).optional(),
      }),
    )
    .max(200),
})
export type ProjectInput = z.infer<typeof projectInput>

export const profileInput = z.object({
  name: text(120).min(1, 'Add your artist name'),
  location: text(120),
  since: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getUTCFullYear() + 1),
  bio: text(3000),
})
export type ProfileInput = z.infer<typeof profileInput>

export function slugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

export const homeInput = z.object({
  heroTitle: text(200).min(1, 'Add a headline'),
  heroAccent: text(120),
  heroIntro: text(600),
  shelfTitle: text(120).min(1, 'Add a heading'),
  aboutAccent: text(120),
  benchLabel: text(60).min(1, 'Add a label'),
  featuredProjectId: z.number().int().positive().nullable(),
  benchMode: z.enum(benchModes),
  benchProjectId: z.number().int().positive().nullable(),
  /** "How close to finished" for the projects on the bench. */
  benchProgress: z
    .array(
      z.object({
        id: z.number().int().positive(),
        progress: z.number().int().min(0).max(100),
      }),
    )
    .max(200),
})
export type HomeInput = z.infer<typeof homeInput>
