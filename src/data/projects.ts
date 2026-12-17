/**
 * Catalog types and pure helpers shared by the public pages and the Studio.
 *
 * The catalog itself lives in Netlify Database (see `db/schema.ts`) and is read
 * through the server functions in `src/lib/catalog.functions.ts`.
 */

export const projectTypes = [
  'album',
  'ep',
  'single',
  'demos',
  'score',
  'field',
  'remixes',
] as const
export type ProjectType = (typeof projectTypes)[number]

export const projectStatuses = [
  'released',
  'unreleased',
  'in-progress',
] as const
export type ProjectStatus = (typeof projectStatuses)[number]

export const fileKinds = [
  'master',
  'stems',
  'session',
  'demo',
  'lyrics',
  'artwork',
] as const
export type FileKind = (typeof fileKinds)[number]

export type Track = {
  title: string
  /** Length in seconds. */
  duration: number
  note?: string
  lyrics?: string
  /** Uploaded recording, streamed from `/audio/<audioId>`. */
  audioId?: string
  audioName?: string
}

export type Credit = { role: string; name: string }

export type ArchiveFile = {
  kind: FileKind
  label: string
  format: string
  size: string
  added: string
  /** Set when the file itself is stored in the archive. */
  uploadId?: string
  fileName?: string
  bytes?: number
}

export type Project = {
  slug: string
  /** Who the project is by. */
  artist: string
  title: string
  type: ProjectType
  status: ProjectStatus
  year: number
  /** "2019", "2019-05" or "2019-05-14". For unreleased work this is the last session date. */
  date: string
  cover?: string
  /** Colors for the typographic sleeve used when there is no cover art. */
  sleeve: { bg: string; ink: string }
  tagline: string
  genres: string[]
  notes: string[]
  tracks: Track[]
  credits: Credit[]
  files: ArchiveFile[]
  links?: { label: string; href: string }[]
  /** 0–100, only for in-progress work. */
  progress?: number
}

export type Artist = {
  name: string
  location: string
  since: number
  bio: string
}

/** Name of the bundled sample artist, used to nudge the owner to update their profile. */
export const sampleArtistName = 'Wren Calloway'

export const typeLabels: Record<ProjectType, string> = {
  album: 'Album',
  ep: 'EP',
  single: 'Single',
  demos: 'Demos',
  score: 'Score',
  field: 'Field recordings',
  remixes: 'Remixes',
}

export const statusLabels: Record<ProjectStatus, string> = {
  released: 'Released',
  unreleased: 'Unreleased',
  'in-progress': 'In progress',
}

export const fileKindLabels: Record<FileKind, string> = {
  master: 'Master',
  stems: 'Stems',
  session: 'Session',
  demo: 'Demo',
  lyrics: 'Lyrics',
  artwork: 'Artwork',
}

export function projectRuntime(p: Project): number {
  return p.tracks.reduce((sum, tr) => sum + tr.duration, 0)
}

export function archiveStats(projects: Project[]) {
  const years = projects.map((p) => p.year)
  const thisYear = new Date().getUTCFullYear()
  return {
    projects: projects.length,
    tracks: projects.reduce((n, p) => n + p.tracks.length, 0),
    runtime: projects.reduce((n, p) => n + projectRuntime(p), 0),
    firstYear: years.length ? Math.min(...years) : thisYear,
    lastYear: years.length ? Math.max(...years) : thisYear,
    files: projects.reduce((n, p) => n + p.files.length, 0),
  }
}

/** Distinct artist names across projects, most used first. */
export function projectArtists(projects: Pick<Project, 'artist'>[]): string[] {
  const counts = new Map<string, number>()
  for (const p of projects) {
    const name = p.artist.trim()
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name)
}
