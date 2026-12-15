import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { LayoutGrid, Rows3, Search, Waypoints, X } from 'lucide-react'
import { useMemo } from 'react'

import { Cover } from '@/components/archive/cover'
import { Equalizer, usePlayer } from '@/components/archive/player'
import { ProjectCard } from '@/components/archive/project-card'
import { StatusBadge } from '@/components/archive/status-badge'
import {
  type Project,
  type ProjectStatus,
  type ProjectType,
  projectArtists,
  projectRuntime,
  statusLabels,
  typeLabels,
} from '@/data/projects'
import { formatDate, formatDuration } from '@/lib/format'
import { useCatalog } from '@/lib/use-catalog'
import { cn } from '@/lib/utils'

const views = ['crate', 'ledger', 'timeline'] as const
const sorts = ['newest', 'oldest', 'title'] as const
type View = (typeof views)[number]
type Sort = (typeof sorts)[number]

type ArchiveSearch = {
  q?: string
  artist?: string
  type?: ProjectType
  status?: ProjectStatus
  view?: View
  sort?: Sort
}

const pick = <T extends string>(list: readonly T[], v: unknown) =>
  typeof v === 'string' && (list as readonly string[]).includes(v)
    ? (v as T)
    : undefined

export const Route = createFileRoute('/archive')({
  validateSearch: (search: Record<string, unknown>): ArchiveSearch => ({
    q: typeof search.q === 'string' && search.q ? search.q : undefined,
    artist:
      typeof search.artist === 'string' && search.artist
        ? search.artist.slice(0, 120)
        : undefined,
    type: pick(Object.keys(typeLabels) as ProjectType[], search.type),
    status: pick(Object.keys(statusLabels) as ProjectStatus[], search.status),
    view: pick(views, search.view),
    sort: pick(sorts, search.sort),
  }),
  head: () => ({ meta: [{ title: 'Archive — Back Catalog' }] }),
  component: Archive,
})

function Archive() {
  const { projects } = useCatalog()
  const artists = projectArtists(projects)
  const search = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const view = search.view ?? 'crate'
  const sort = search.sort ?? 'newest'

  const set = (patch: Partial<ArchiveSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true })

  const results = useMemo(() => {
    const q = search.q?.toLowerCase().trim()
    const list = projects.filter((p) => {
      if (search.artist && p.artist !== search.artist) return false
      if (search.type && p.type !== search.type) return false
      if (search.status && p.status !== search.status) return false
      if (!q) return true
      return [
        p.title,
        p.artist,
        p.tagline,
        ...p.genres,
        ...p.tracks.map((t) => t.title),
        ...p.credits.map((c) => c.name),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
    return list.sort((a, b) =>
      sort === 'title'
        ? a.title.localeCompare(b.title)
        : sort === 'oldest'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    )
  }, [projects, search.q, search.artist, search.type, search.status, sort])

  const filtered = Boolean(
    search.q || search.artist || search.type || search.status,
  )
  const typesInUse = (Object.keys(typeLabels) as ProjectType[]).filter((t) =>
    projects.some((p) => p.type === t),
  )

  return (
    <div className="mx-auto max-w-content px-4 pt-12 pb-16 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'}
            {artists.length > 1 && ` · ${artists.length} artists`}
          </p>
          <h1 className="mt-2 font-display text-6xl sm:text-7xl">
            The archive
          </h1>
        </div>
        <div
          role="radiogroup"
          aria-label="View"
          className="flex rounded-full border border-border p-1"
        >
          {(
            [
              ['crate', 'Crate', LayoutGrid],
              ['ledger', 'Ledger', Rows3],
              ['timeline', 'Timeline', Waypoints],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={view === value}
              onClick={() =>
                set({ view: value === 'crate' ? undefined : value })
              }
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-mono text-[0.7rem] uppercase tracking-widest transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                view === value
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky top-14 z-20 -mx-4 mt-8 border-y border-border/60 bg-background/90 px-4 py-4 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-56 flex-1 sm:max-w-xs">
            <span className="sr-only">Search the archive</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search.q ?? ''}
              onChange={(e) => set({ q: e.target.value || undefined })}
              placeholder="Titles, artists, tracks, collaborators…"
              className="h-9 w-full rounded-full border border-input bg-card pr-3 pl-9 text-sm placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            />
          </label>

          <div className="flex flex-wrap gap-1.5" aria-label="Filter by type">
            <Chip
              active={!search.type}
              onClick={() => set({ type: undefined })}
            >
              All
            </Chip>
            {typesInUse.map((t) => (
              <Chip
                key={t}
                active={search.type === t}
                onClick={() => set({ type: search.type === t ? undefined : t })}
              >
                {typeLabels[t]}
              </Chip>
            ))}
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {artists.length > 1 && (
              <>
                <label className="sr-only" htmlFor="artist">
                  Artist
                </label>
                <select
                  id="artist"
                  value={search.artist ?? ''}
                  onChange={(e) => set({ artist: e.target.value || undefined })}
                  className="h-9 max-w-48 rounded-full border border-input bg-card px-3 font-mono text-[0.7rem] uppercase tracking-widest focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <option value="">All artists</option>
                  {artists.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </>
            )}
            <label className="sr-only" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              value={search.status ?? ''}
              onChange={(e) =>
                set({ status: (e.target.value || undefined) as ProjectStatus })
              }
              className="h-9 rounded-full border border-input bg-card px-3 font-mono text-[0.7rem] uppercase tracking-widest focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="">Any status</option>
              {(Object.keys(statusLabels) as ProjectStatus[]).map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="sort">
              Sort
            </label>
            <select
              id="sort"
              value={sort}
              onChange={(e) =>
                set({
                  sort:
                    e.target.value === 'newest'
                      ? undefined
                      : (e.target.value as Sort),
                })
              }
              className="h-9 rounded-full border border-input bg-card px-3 font-mono text-[0.7rem] uppercase tracking-widest focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="title">A–Z</option>
            </select>
          </div>
        </div>
        <p
          className="mt-3 font-mono text-[0.68rem] uppercase tracking-widest text-muted-foreground"
          aria-live="polite"
        >
          {results.length} of {projects.length} projects
          {filtered && (
            <button
              type="button"
              onClick={() =>
                set({
                  q: undefined,
                  artist: undefined,
                  type: undefined,
                  status: undefined,
                })
              }
              className="ml-3 inline-flex items-center gap-1 rounded-sm text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <X className="size-3" /> Clear filters
            </button>
          )}
        </p>
      </div>

      <div className="mt-10">
        {projects.length === 0 ? (
          <EmptyCatalog />
        ) : results.length === 0 ? (
          <EmptyState
            onReset={() =>
              set({
                q: undefined,
                artist: undefined,
                type: undefined,
                status: undefined,
              })
            }
          />
        ) : view === 'ledger' ? (
          <Ledger list={results} />
        ) : view === 'timeline' ? (
          <Timeline list={results} oldestFirst={sort === 'oldest'} />
        ) : (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((p, i) => (
              <li
                key={p.slug}
                className={cn(
                  i % 4 === 1 && 'lg:translate-y-8',
                  i % 4 === 3 && 'lg:translate-y-4',
                )}
              >
                <ProjectCard
                  project={p}
                  width={280}
                  className="rise"
                  style={{ animationDelay: `${i * 0.04}s` }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-8 rounded-full border px-3 font-mono text-[0.68rem] uppercase tracking-widest transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        active
          ? 'border-primary bg-primary/15 text-foreground'
          : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function Ledger({ list }: { list: Project[] }) {
  const { isCurrent, playing } = usePlayer()
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-left">
        <thead>
          <tr className="border-b border-border font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
            <th className="py-3 pr-4 font-normal">Artist</th>
            <th className="py-3 pr-4 font-normal">Title</th>
            <th className="py-3 pr-4 font-normal">Type</th>
            <th className="py-3 pr-4 font-normal">Date</th>
            <th className="py-3 pr-4 text-right font-normal">Tracks</th>
            <th className="py-3 pr-4 text-right font-normal">Length</th>
            <th className="py-3 font-normal">Status</th>
          </tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr
              key={p.slug}
              className="group border-b border-border/60 transition-colors hover:bg-card"
            >
              <td className="max-w-[12rem] truncate py-3 pr-4 font-mono text-xs text-muted-foreground">
                {p.artist}
              </td>
              <td className="py-3 pr-4">
                <Link
                  to="/projects/$slug"
                  params={{ slug: p.slug }}
                  className="flex items-center gap-3 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="size-10 shrink-0 overflow-hidden rounded-sm">
                    <Cover project={p} width={40} />
                  </span>
                  <span className="font-display text-xl group-hover:text-primary">
                    {p.title}
                  </span>
                  {isCurrent(p) && playing && <Equalizer />}
                </Link>
              </td>
              <td className="py-3 pr-4 text-sm text-muted-foreground">
                {typeLabels[p.type]}
              </td>
              <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                {formatDate(p.date)}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums">
                {p.tracks.length}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-xs tabular-nums">
                {formatDuration(projectRuntime(p))}
              </td>
              <td className="py-3">
                <StatusBadge status={p.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Timeline({
  list,
  oldestFirst,
}: {
  list: Project[]
  oldestFirst: boolean
}) {
  const years = [...new Set(list.map((p) => p.year))].sort((a, b) =>
    oldestFirst ? a - b : b - a,
  )
  return (
    <ol className="relative">
      <span
        aria-hidden
        className="absolute top-0 bottom-0 left-[4.5rem] w-px bg-border sm:left-[6.5rem]"
      />
      {years.map((year) => (
        <li
          key={year}
          className="relative grid grid-cols-[4.5rem_1fr] gap-x-6 pb-12 sm:grid-cols-[6.5rem_1fr] sm:gap-x-10"
        >
          <p className="sticky top-40 self-start pr-4 text-right font-display text-3xl text-muted-foreground sm:text-4xl">
            {year}
          </p>
          <ul className="space-y-6">
            {list
              .filter((p) => p.year === year)
              .map((p) => (
                <li key={p.slug} className="relative">
                  <span className="absolute top-6 -left-[calc(1.5rem+5px)] size-[9px] rounded-full border border-primary bg-background sm:-left-[calc(2.5rem+5px)]" />
                  <Link
                    to="/projects/$slug"
                    params={{ slug: p.slug }}
                    className="group grid grid-cols-[5rem_1fr] items-center gap-5 rounded-md p-2 transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:grid-cols-[7rem_1fr]"
                  >
                    <span className="overflow-hidden rounded-sm shadow-lg">
                      <Cover project={p} width={112} />
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                        {p.artist} · {typeLabels[p.type]} · {formatDate(p.date)}
                        {p.status !== 'released' && (
                          <StatusBadge status={p.status} />
                        )}
                      </span>
                      <span className="mt-1 block font-display text-3xl transition-colors group-hover:text-primary">
                        {p.title}
                      </span>
                      <span className="mt-1 line-clamp-2 block max-w-reading text-sm text-muted-foreground">
                        {p.tagline}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

function EmptyCatalog() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div
        aria-hidden
        className="mx-auto size-28 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_3px,var(--border)_3px_4px)] opacity-70"
      />
      <h2 className="mt-6 font-display text-4xl italic">The crate is empty</h2>
      <p className="mt-2 text-muted-foreground">
        No projects have been published yet. Check back soon.
      </p>
    </div>
  )
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div
        aria-hidden
        className="mx-auto size-28 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_3px,var(--border)_3px_4px)] opacity-70"
      />
      <h2 className="mt-6 font-display text-4xl italic">
        Nothing in this crate
      </h2>
      <p className="mt-2 text-muted-foreground">
        No projects match those filters. Try a different word, or clear the
        filters to see the whole catalog.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="mt-6 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        Clear filters
      </button>
    </div>
  )
}
