/** Upload rules shared by the browser and the server. */

/** Bytes per chunk. Kept well under the ~4.5 MB binary request limit of Netlify Functions. */
export const CHUNK_SIZE = 3 * 1024 * 1024

export const coverTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
] as const

export const MAX_COVER_BYTES = 10 * 1024 * 1024
export const MAX_VAULT_BYTES = 20 * 1024 * 1024 * 1024

/** Files up to this size download in one request; bigger ones are fetched chunk by chunk. */
export const DIRECT_DOWNLOAD_BYTES = 12 * 1024 * 1024

export type UploadPurpose = 'cover' | 'vault' | 'audio'

/** Formats browsers can play. The server confirms the format from the file itself. */
export const audioExtensions = [
  'mp3',
  'm4a',
  'aac',
  'mp4',
  'wav',
  'flac',
  'ogg',
  'oga',
  'opus',
  'webm',
] as const
export const audioAccept = [
  'audio/*',
  ...audioExtensions.map((e) => `.${e}`),
].join(',')
export const MAX_AUDIO_BYTES = 1024 * 1024 * 1024

export function isAudioFile(name: string, type: string) {
  return (
    type.startsWith('audio/') ||
    (audioExtensions as readonly string[]).includes(
      formatFromName(name).toLowerCase(),
    )
  )
}

/** Public address of an uploaded recording. */
export const audioUrl = (id: string) => `/audio/${id}`

/** Cover links that point at an uploaded image look like `/media/<upload id>`. */
export const mediaPrefix = '/media/'

export function uploadIdFromCover(cover: string): string | null {
  if (!cover.startsWith(mediaPrefix)) return null
  const id = cover.slice(mediaPrefix.length)
  return /^[0-9a-f-]{36}$/.test(id) ? id : null
}

/** 2_254_857_830 -> "2.1 GB" */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} ${units[unit]}`
}

/** "mix-v3.final.wav" -> "WAV" */
export function formatFromName(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0
    ? name
        .slice(dot + 1)
        .toUpperCase()
        .slice(0, 12)
    : ''
}
