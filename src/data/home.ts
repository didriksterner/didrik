/** Front-page wording and picks, edited in the Studio. */

export const benchModes = ['auto', 'pick', 'none'] as const
export type BenchMode = (typeof benchModes)[number]

export type HomeContent = {
  heroTitle: string
  heroAccent: string
  heroIntro: string
  shelfTitle: string
  aboutAccent: string
  benchLabel: string
  /** Slug of the project shown in the hero, or null for the newest release. */
  featuredSlug: string | null
  benchMode: BenchMode
  /** Slug of the project shown "on the bench" when benchMode is 'pick'. */
  benchSlug: string | null
}

/** Default wording, used until the owner edits it in the Studio. */
export const homeDefaults = {
  heroTitle: 'Every record,\nevery sketch,',
  heroAccent: 'kept in one place.',
  heroIntro:
    'Albums, EPs, scores, field recordings and the demos that never shipped — with liner notes, credits and the session files behind each one.',
  shelfTitle: 'Everything, newest first',
  aboutAccent: 'one long-running archive.',
  benchLabel: 'On the bench',
}

export const defaultHomeContent: HomeContent = {
  ...homeDefaults,
  featuredSlug: null,
  benchMode: 'auto',
  benchSlug: null,
}
