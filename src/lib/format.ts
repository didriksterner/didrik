/** 254 -> "4:14" */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** 15123 -> "4 h 12 min" */
export function formatLongDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return h > 0 ? `${h} h ${m} min` : `${m} min`
}

/** How precise a project date is: "2019", "2019-05" or "2019-05-14". */
export type DatePrecision = 'year' | 'month' | 'day'

export function datePrecision(value: string): DatePrecision {
  if (/^\d{4}$/.test(value)) return 'year'
  if (/^\d{4}-\d{2}$/.test(value)) return 'month'
  return 'day'
}

/** True for a real "YYYY", "YYYY-MM" or "YYYY-MM-DD" (no 30 February). */
export function isPartialDate(value: string): boolean {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value)
  if (!m) return false
  const year = Number(m[1])
  if (year < 1900 || year > 2100) return false
  if (m[2] === undefined) return true
  const month = Number(m[2])
  if (month < 1 || month > 12) return false
  if (m[3] === undefined) return true
  const day = Number(m[3])
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return day >= 1 && day <= last
}

/** "2019-05-14" -> "14 May 2019", "2019-05" -> "May 2019", "2019" -> "2019". */
export function formatDate(iso: string): string {
  const precision = datePrecision(iso)
  if (precision === 'year') return iso
  const day = precision === 'month' ? `${iso}-01` : iso
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: precision === 'day' ? 'numeric' : undefined,
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/**
 * Serve an image in /public through the Netlify Image CDN at a given width.
 * Links to images on other sites are used as they are.
 */
export function cdnImage(src: string, width: number): string {
  if (/^https?:\/\//.test(src)) return src
  return `/.netlify/images?url=${encodeURIComponent(src)}&w=${width}&fm=webp`
}

/** "4:14" or "1:02:03" -> seconds. Returns null when the text isn't a duration. */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(':')
  if (parts.length < 1 || parts.length > 3) return null
  if (!parts.every((p) => /^\d+$/.test(p))) return null
  const nums = parts.map(Number)
  if (nums.slice(1).some((n) => n >= 60)) return null
  return nums.reduce((total, n) => total * 60 + n, 0)
}
