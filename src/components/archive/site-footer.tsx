import { Link } from '@tanstack/react-router'

import { archiveStats, projectArtists } from '@/data/projects'
import { useCatalog } from '@/lib/use-catalog'

export function SiteFooter() {
  const { artist, projects } = useCatalog()
  const stats = archiveStats(projects)
  const artistCount = projectArtists(projects).length
  return (
    <footer className="border-t border-border/60 pb-28">
      <div className="mx-auto grid max-w-content gap-6 px-4 py-10 sm:grid-cols-[1fr_auto] sm:px-6">
        <div>
          <p className="font-display text-3xl italic">{artist.name}</p>
          <p className="mt-1 font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {[
              artist.location,
              artist.since && `Making records since ${artist.since}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <div className="font-mono text-xs uppercase leading-relaxed tracking-widest text-muted-foreground sm:text-right">
          {stats.projects > 0 ? (
            <p>
              {stats.projects} {stats.projects === 1 ? 'project' : 'projects'}
              {artistCount > 1 && ` by ${artistCount} artists`}
              <br />
              {stats.firstYear}–{stats.lastYear} · {stats.tracks} tracks
              archived
            </p>
          ) : (
            <p>The archive is empty for now</p>
          )}
          <Link
            to="/studio"
            className="mt-3 inline-block rounded-sm text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Studio
          </Link>
        </div>
      </div>
    </footer>
  )
}
