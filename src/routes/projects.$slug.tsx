import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  Layers,
  Lock,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react'

import { Cover } from '@/components/archive/cover'
import { Equalizer, usePlayer } from '@/components/archive/player'
import { StatusBadge } from '@/components/archive/status-badge'
import { VaultDownload } from '@/components/archive/vault-download'
import {
  type ArchiveFile,
  type Project,
  projectRuntime,
  typeLabels,
} from '@/data/projects'
import { getProjectPage } from '@/lib/catalog.functions'
import { useCatalog } from '@/lib/use-catalog'
import {
  cdnImage,
  formatDate,
  formatDuration,
  formatLongDuration,
} from '@/lib/format'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/projects/$slug')({
  loader: async ({ params }) => {
    const page = await getProjectPage({ data: { slug: params.slug } })
    if (!page) throw notFound()
    return page
  },
  pendingComponent: ProjectSkeleton,
  head: ({ loaderData }) => {
    const p = loaderData?.project
    if (!p) return {}
    return {
      meta: [
        { title: `${p.title} (${p.year}) — Back Catalog` },
        { name: 'description', content: p.tagline },
        { property: 'og:title', content: `${p.title} (${p.year})` },
        { property: 'og:description', content: p.tagline },
        ...(p.cover
          ? [{ property: 'og:image', content: cdnImage(p.cover, 1200) }]
          : []),
      ],
    }
  },
  component: ProjectPage,
})

const fileIcons: Record<ArchiveFile['kind'], typeof FileAudio> = {
  master: FileAudio,
  stems: Layers,
  session: SlidersHorizontal,
  demo: FileAudio,
  lyrics: FileText,
  artwork: FileImage,
}

function ProjectPage() {
  const { project: p, draft, isOwner } = Route.useLoaderData()
  const { projects } = useCatalog()
  const { play, toggle, isCurrent, playing } = usePlayer()
  const index = projects.findIndex((x) => x.slug === p.slug)
  const newer = index > 0 ? projects[index - 1] : undefined
  const older = index >= 0 ? projects[index + 1] : undefined
  const albumActive = isCurrent(p) && playing

  return (
    <article>
      {draft && (
        <p className="border-b border-primary/40 bg-primary/10 px-4 py-2 text-center font-mono text-[0.68rem] uppercase tracking-widest text-primary">
          Draft preview · only you can see this page
        </p>
      )}
      <div className="relative overflow-hidden">
        {p.cover && (
          <img
            aria-hidden
            alt=""
            src={cdnImage(p.cover, 64)}
            className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-25 blur-3xl"
          />
        )}
        {!p.cover && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{ backgroundColor: p.sleeve.bg }}
          />
        )}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-background/60 to-background" />

        <div className="relative mx-auto max-w-content px-4 pt-8 pb-12 sm:px-6">
          <Link
            to="/archive"
            search={{}}
            className="inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeft className="size-3.5" /> Archive
          </Link>

          <div className="mt-8 grid items-end gap-10 md:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14">
            <div className="rise relative w-full max-w-sm">
              <div
                aria-hidden
                className={cn(
                  'absolute inset-[5%] rounded-full bg-[radial-gradient(circle,var(--primary)_0_9%,oklch(0.14_0.01_62)_9.5%_11%,oklch(0.19_0.01_62)_11.5%_100%)] shadow-2xl transition-transform duration-700 motion-reduce:transition-none',
                  albumActive ? 'translate-x-[30%]' : 'translate-x-[8%]',
                )}
              >
                <div
                  className={cn(
                    'absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,transparent_0_3px,oklch(1_0_0/0.035)_3px_4px)]',
                    albumActive && 'spin-record',
                  )}
                />
              </div>
              <div className="relative overflow-hidden rounded-sm shadow-[0_40px_80px_-30px_oklch(0_0_0/0.9)]">
                <Cover project={p} width={352} eager />
              </div>
            </div>

            <div className="rise" style={{ animationDelay: '0.1s' }}>
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
                <Link
                  to="/archive"
                  search={{ artist: p.artist }}
                  className="rounded-sm text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {p.artist}
                </Link>
                <span>{typeLabels[p.type]}</span>
                <span aria-hidden>·</span>
                <span>{formatDate(p.date)}</span>
                <StatusBadge status={p.status} />
              </div>
              <h1 className="mt-4 font-display text-6xl leading-[0.95] sm:text-7xl lg:text-8xl">
                {p.title}
              </h1>
              <p className="mt-5 max-w-reading text-lg leading-relaxed text-muted-foreground">
                {p.tagline}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => (isCurrent(p) ? toggle() : play(p, 0))}
                  className="inline-flex h-12 items-center gap-2.5 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none motion-reduce:transition-none"
                >
                  {albumActive ? (
                    <Pause className="size-4 fill-current" />
                  ) : (
                    <Play className="size-4 fill-current" />
                  )}
                  {albumActive
                    ? 'Pause'
                    : isCurrent(p)
                      ? 'Resume'
                      : 'Play from the top'}
                </button>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  {p.tracks.length} tracks ·{' '}
                  {formatLongDuration(projectRuntime(p))}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {p.genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-content gap-14 px-4 pb-16 sm:px-6 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="tracklist">
          <SectionLabel id="tracklist">Tracklist</SectionLabel>
          {p.status === 'in-progress' && p.progress !== undefined && (
            <div className="mb-6 rounded-md border border-dashed border-primary/40 p-4">
              <div className="flex justify-between font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                <span>
                  Work in progress · last session {formatDate(p.date)}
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
          )}
          <ol className="divide-y divide-border/60 border-y border-border/60">
            {p.tracks.map((t, i) => {
              const current = isCurrent(p, i)
              const active = current && playing
              return (
                <li key={t.title}>
                  <button
                    type="button"
                    onClick={() => play(p, i)}
                    aria-label={`${active ? 'Pause' : 'Play'} ${t.title}`}
                    className={cn(
                      'group grid w-full grid-cols-[2.25rem_1fr_auto] items-center gap-3 px-2 py-3 text-left transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                      current && 'bg-card',
                    )}
                  >
                    <span className="grid size-7 place-items-center font-mono text-xs text-muted-foreground tabular-nums">
                      {active ? (
                        <Equalizer />
                      ) : (
                        <>
                          <span className="group-hover:hidden">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <Play className="hidden size-3.5 fill-current text-foreground group-hover:block" />
                        </>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          'block truncate',
                          current && 'text-primary',
                        )}
                      >
                        {t.title}
                      </span>
                      {t.note && (
                        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-muted-foreground">
                          {t.note}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {formatDuration(t.duration)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          <SectionLabel id="notes" className="mt-14">
            Liner notes
          </SectionLabel>
          <div className="max-w-reading space-y-5 text-[1.05rem] leading-relaxed">
            {p.notes.map((n, i) => (
              <p
                key={i}
                className={cn(
                  i === 0 &&
                    'first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.85] first-letter:text-primary',
                )}
              >
                {n}
              </p>
            ))}
          </div>
        </section>

        <aside className="space-y-14">
          <section aria-labelledby="credits">
            <SectionLabel id="credits">Credits</SectionLabel>
            <dl className="space-y-3">
              {p.credits.map((c) => (
                <div
                  key={c.role + c.name}
                  className="grid grid-cols-[9rem_1fr] gap-4 border-b border-border/60 pb-3"
                >
                  <dt className="font-mono text-[0.68rem] uppercase tracking-widest text-muted-foreground">
                    {c.role}
                  </dt>
                  <dd className="text-sm">{c.name}</dd>
                </div>
              ))}
            </dl>
          </section>

          {p.files.length > 0 && (
            <section aria-labelledby="vault">
              <SectionLabel id="vault">The vault</SectionLabel>
              <p className="-mt-2 mb-4 text-sm text-muted-foreground">
                Masters, stems, sessions and artwork archived for this project.
              </p>
              <ul className="space-y-2">
                {p.files.map((f, i) => {
                  const Icon = fileIcons[f.kind] ?? FileArchive
                  return (
                    <li
                      key={`${i}-${f.label}`}
                      className="flex items-center gap-3 rounded-md border border-border/70 bg-card/60 p-3"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-sm bg-muted text-muted-foreground">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">
                          {f.label}
                        </span>
                        <span className="font-mono text-[0.62rem] uppercase tracking-widest text-muted-foreground">
                          {f.format} · {f.size} · added {formatDate(f.added)}
                        </span>
                      </span>
                      {isOwner && f.uploadId ? (
                        <VaultDownload uploadId={f.uploadId} label={f.label} />
                      ) : (
                        <span
                          className="inline-flex items-center gap-1 font-mono text-[0.6rem] uppercase tracking-widest text-muted-foreground/70"
                          title="Private to the archive owner"
                        >
                          <Lock className="size-3" /> Private
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {p.links && p.links.length > 0 && (
            <section aria-labelledby="listen">
              <SectionLabel id="listen">Listen elsewhere</SectionLabel>
              <ul className="flex flex-wrap gap-2">
                {p.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      {l.label} <ArrowUpRight className="size-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      <nav
        aria-label="More from the catalog"
        className="mx-auto grid max-w-content gap-4 border-t border-border/60 px-4 py-10 sm:grid-cols-2 sm:px-6"
      >
        {older ? <CatalogStep project={older} direction="older" /> : <span />}
        {newer && <CatalogStep project={newer} direction="newer" />}
      </nav>
    </article>
  )
}

function SectionLabel({
  id,
  children,
  className,
}: {
  id: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <h2
      id={id}
      className={cn(
        'mb-5 flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-primary after:h-px after:flex-1 after:bg-border/60',
        className,
      )}
    >
      {children}
    </h2>
  )
}

function CatalogStep({
  project,
  direction,
}: {
  project: Project
  direction: 'older' | 'newer'
}) {
  const newer = direction === 'newer'
  return (
    <Link
      to="/projects/$slug"
      params={{ slug: project.slug }}
      className={cn(
        'group flex items-center gap-4 rounded-md p-3 transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        newer && 'flex-row-reverse text-right sm:col-start-2',
      )}
    >
      {newer ? (
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
      ) : (
        <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-1" />
      )}
      <span className="size-14 shrink-0 overflow-hidden rounded-sm">
        <Cover project={project} width={56} />
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-[0.62rem] uppercase tracking-widest text-muted-foreground">
          {newer ? 'Newer' : 'Older'} · {project.artist}
        </span>
        <span className="block truncate font-display text-2xl group-hover:text-primary">
          {project.title}
        </span>
      </span>
    </Link>
  )
}

function ProjectSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading project"
      className="mx-auto max-w-content px-4 pt-8 pb-12 sm:px-6"
    >
      <Skeleton className="h-4 w-24" />
      <div className="mt-8 grid items-end gap-10 md:grid-cols-[minmax(0,22rem)_1fr] lg:gap-14">
        <Skeleton className="aspect-square w-full max-w-sm rounded-sm" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-20 w-3/4" />
          <Skeleton className="h-5 w-full max-w-reading" />
          <Skeleton className="h-11 w-40 rounded-full" />
        </div>
      </div>
      <div className="mt-14 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  )
}
