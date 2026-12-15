import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { Fragment } from 'react'

import { Cover } from '@/components/archive/cover'
import { usePlayer } from '@/components/archive/player'
import { ProjectCard } from '@/components/archive/project-card'
import { StatusBadge } from '@/components/archive/status-badge'
import {
  type Artist,
  type Project,
  archiveStats,
  projectRuntime,
  typeLabels,
} from '@/data/projects'
import type { HomeContent } from '@/data/home'
import { formatDate, formatLongDuration } from '@/lib/format'
import { useCatalog } from '@/lib/use-catalog'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  const { artist, home, projects } = useCatalog()
  const stats = archiveStats(projects)
  const picked = projects.find((p) => p.slug === home.featuredSlug)
  const featured =
    picked ?? projects.find((p) => p.status === 'released') ?? projects[0]
  const bench =
    home.benchMode === 'none'
      ? []
      : home.benchMode === 'pick'
        ? projects.filter((p) => p.slug === home.benchSlug)
        : projects.filter((p) => p.status === 'in-progress')
  const byYear = groupByYear(projects)

  if (!featured) return <EmptyHome artist={artist} />

  return (
    <>
      <Hero
        featured={featured}
        picked={Boolean(picked)}
        artist={artist}
        home={home}
        stats={stats}
      />

      <section
        aria-label="Archive at a glance"
        className="border-y border-border/60"
      >
        <dl className="mx-auto grid max-w-content grid-cols-2 px-4 sm:px-6 md:grid-cols-4">
          {[
            ['Projects', String(stats.projects)],
            ['Tracks', String(stats.tracks)],
            ['Total runtime', formatLongDuration(stats.runtime)],
            ['Files in the vault', String(stats.files)],
          ].map(([label, value], i) => (
            <div
              key={label}
              className="rise border-border/60 py-6 pr-4 odd:border-r md:border-r md:last:border-r-0 md:[&:not(:first-child)]:pl-6"
              style={{ animationDelay: `${0.4 + i * 0.08}s` }}
            >
              <dt className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                {label}
              </dt>
              <dd className="mt-1 font-display text-4xl">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-content px-4 py-16 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">
              The shelf
            </p>
            <h2 className="mt-2 font-display text-5xl">{home.shelfTitle}</h2>
          </div>
          <Link
            to="/archive"
            search={{}}
            className="hidden items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:inline-flex"
          >
            Open the archive <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </section>
      <div className="-mt-6 overflow-x-auto pb-6 [scrollbar-width:thin]">
        <ul className="flex w-max gap-6 px-4 sm:px-[max(1.5rem,calc((100vw-var(--content-width))/2+1.5rem))]">
          {projects.map((p, i) => (
            <li key={p.slug} className="w-56 shrink-0 sm:w-64">
              <ProjectCard
                project={p}
                width={256}
                className="rise"
                style={{ animationDelay: `${0.1 + i * 0.05}s` }}
              />
            </li>
          ))}
        </ul>
      </div>

      {bench.length > 0 && (
        <section className="mx-auto max-w-content px-4 py-16 sm:px-6">
          {bench.map((p) => (
            <Link
              key={p.slug}
              to="/projects/$slug"
              params={{ slug: p.slug }}
              className="group grid items-center gap-8 rounded-md border border-dashed border-primary/40 p-6 transition-colors hover:border-primary hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-8 md:grid-cols-[14rem_1fr]"
            >
              <div className="w-44 -rotate-2 overflow-hidden rounded-sm shadow-xl transition-transform group-hover:rotate-0 motion-reduce:transition-none md:w-full">
                <Cover project={p} width={224} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-mono text-xs uppercase tracking-widest text-primary">
                    {home.benchLabel}
                  </p>
                  <StatusBadge status={p.status} />
                </div>
                <h2 className="mt-3 font-display text-5xl italic">{p.title}</h2>
                <p className="mt-3 max-w-reading text-muted-foreground">
                  {p.tagline}
                </p>
                {p.status !== 'released' && p.progress !== undefined ? (
                  <div className="mt-6 max-w-md">
                    <div className="flex justify-between font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                      <span>
                        {p.tracks.length}{' '}
                        {p.tracks.length === 1 ? 'track' : 'tracks'} · last
                        session {formatDate(p.date)}
                      </span>
                      <span className="text-foreground">{p.progress}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="mt-6 font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                    {typeLabels[p.type]} · {p.tracks.length}{' '}
                    {p.tracks.length === 1 ? 'track' : 'tracks'} ·{' '}
                    {formatDate(p.date)}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </section>
      )}

      <section
        id="about"
        className="mx-auto grid max-w-content gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.3fr]"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            Year by year
          </p>
          <h2 className="mt-2 font-display text-5xl">
            {yearsLabel(stats.lastYear - stats.firstYear + 1)},
            <br />
            <span className="italic text-muted-foreground">
              {home.aboutAccent}
            </span>
          </h2>
          <p className="mt-6 max-w-reading leading-relaxed text-muted-foreground">
            {artist.bio}
          </p>
          <Link
            to="/archive"
            search={{ view: 'timeline' }}
            className="mt-8 inline-flex items-center gap-2 rounded-sm border-b border-primary pb-1 font-mono text-xs uppercase tracking-widest transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            See the full timeline <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
        <ol className="relative border-l border-border">
          {byYear.map(([year, list]) => (
            <li key={year} className="relative pb-7 pl-8 last:pb-0">
              <span className="absolute top-2 -left-[5px] size-[9px] rounded-full border border-primary bg-background" />
              <p className="font-mono text-xs tracking-widest text-muted-foreground">
                {year}
              </p>
              <ul className="mt-1 space-y-1">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link
                      to="/projects/$slug"
                      params={{ slug: p.slug }}
                      className="group inline-flex items-baseline gap-3 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="font-display text-2xl transition-colors group-hover:text-primary">
                        {p.title}
                      </span>
                      <span className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                        {typeLabels[p.type]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

function Hero({
  featured,
  picked,
  artist,
  home,
  stats,
}: {
  featured: Project
  picked: boolean
  artist: Artist
  home: HomeContent
  stats: ReturnType<typeof archiveStats>
}) {
  const titleLines = home.heroTitle.split('\n').filter((l) => l.trim())
  const { play, isCurrent, playing } = usePlayer()
  const spinning = isCurrent(featured) && playing

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] size-[42rem] rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-content items-center gap-12 px-4 pt-14 pb-16 sm:px-6 md:pt-20 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p
            className="rise font-mono text-xs uppercase tracking-widest text-muted-foreground"
            style={{ animationDelay: '0.05s' }}
          >
            The complete catalog of {artist.name} · {stats.firstYear}–
            {stats.lastYear}
          </p>
          <h1
            className="rise mt-5 font-display text-6xl leading-[0.95] sm:text-7xl lg:text-8xl"
            style={{ animationDelay: '0.12s' }}
          >
            {titleLines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </Fragment>
            ))}
            {home.heroAccent && (
              <>
                <br />
                <span className="italic text-primary">{home.heroAccent}</span>
              </>
            )}
          </h1>
          <p
            className="rise mt-6 max-w-md text-lg leading-relaxed text-muted-foreground"
            style={{ animationDelay: '0.2s' }}
          >
            {home.heroIntro}
          </p>
          <div
            className="rise mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '0.28s' }}
          >
            <Link
              to="/archive"
              search={{}}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none motion-reduce:transition-none"
            >
              Browse the archive <ArrowRight className="size-4" />
            </Link>
            <button
              type="button"
              onClick={() => play(featured, 0)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {spinning ? (
                <Pause className="size-4 fill-current" />
              ) : (
                <Play className="size-4 fill-current" />
              )}
              {spinning ? 'Pause' : 'Play'}
              {picked ? '' : ' the latest'}: {featured.title}
            </button>
          </div>
        </div>

        <div
          className="rise relative mx-auto w-full max-w-md lg:max-w-none"
          style={{ animationDelay: '0.2s' }}
        >
          <div className="relative aspect-square w-[86%]">
            <div
              aria-hidden
              className={`absolute inset-[4%] rounded-full bg-[radial-gradient(circle,var(--primary)_0_9%,oklch(0.14_0.01_62)_9.5%_11%,oklch(0.19_0.01_62)_11.5%_100%)] shadow-2xl transition-transform duration-700 motion-reduce:transition-none ${spinning ? 'translate-x-[38%]' : 'translate-x-[22%]'}`}
            >
              <div
                className={`absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_3px,oklch(1_0_0/0.035)_3px_4px)] ${spinning ? 'spin-record' : ''}`}
              />
            </div>
            <Link
              to="/projects/$slug"
              params={{ slug: featured.slug }}
              className="relative block overflow-hidden rounded-sm shadow-[0_40px_80px_-30px_oklch(0_0_0/0.9)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Cover project={featured} width={480} eager />
            </Link>
          </div>
          <div className="mt-5 flex items-baseline justify-between gap-4 pr-[14%]">
            <div>
              <p className="font-mono text-[0.65rem] uppercase tracking-widest text-primary">
                {picked
                  ? 'Featured'
                  : featured.status === 'released'
                    ? 'Latest release'
                    : 'Latest'}{' '}
                · {featured.artist}
              </p>
              <p className="mt-1 font-display text-3xl italic">
                {featured.title}
              </p>
            </div>
            <p className="text-right font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
              {typeLabels[featured.type]} · {featured.tracks.length} tracks
              <br />
              {formatLongDuration(projectRuntime(featured))}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function EmptyHome({ artist }: { artist: Artist }) {
  return (
    <section className="mx-auto max-w-content px-4 py-24 sm:px-6">
      <div
        aria-hidden
        className="size-32 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_3px,var(--border)_3px_4px)] opacity-70"
      />
      <p className="mt-8 font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {artist.name || 'Back Catalog'}
      </p>
      <h1 className="mt-3 font-display text-6xl leading-[0.95] sm:text-7xl">
        The archive is
        <br />
        <span className="italic text-primary">being filled.</span>
      </h1>
      {artist.bio && (
        <p className="mt-6 max-w-reading leading-relaxed text-muted-foreground">
          {artist.bio}
        </p>
      )}
    </section>
  )
}

function groupByYear(projects: Project[]) {
  const map = new Map<number, Project[]>()
  for (const p of projects) {
    map.set(p.year, [...(map.get(p.year) ?? []), p])
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0])
}

function yearsLabel(n: number) {
  return n === 1 ? 'One year' : `${n} years`
}
