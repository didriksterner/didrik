import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import {
  Eye,
  LayoutTemplate,
  Pencil,
  Plus,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Cover } from '@/components/archive/cover'
import { StatusBadge } from '@/components/archive/status-badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { sampleArtistName, typeLabels } from '@/data/projects'
import { formatDate } from '@/lib/format'
import { clearSampleProjects, getStudioOverview } from '@/lib/studio.functions'

export const Route = createFileRoute('/studio/')({
  loader: () => getStudioOverview(),
  pendingComponent: StudioSkeleton,
  component: StudioHome,
})

function StudioHome() {
  const { artist, projects } = Route.useLoaderData()
  const samples = projects.filter((p) => p.isSample).length
  // Drafts first, newest edits on top, so a just-saved draft is easy to find.
  const drafts = projects
    .filter((p) => !p.published)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const published = projects.filter((p) => p.published)

  return (
    <div className="mx-auto max-w-content px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'}
            {drafts.length > 0 &&
              ` · ${drafts.length} ${drafts.length === 1 ? 'draft' : 'drafts'}`}
          </p>
          <h1 className="mt-2 font-display text-6xl">Your catalog</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link to="/studio/home">
              <LayoutTemplate /> Edit front page
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/studio/profile">
              <UserRound /> Edit profile
            </Link>
          </Button>
          <Button asChild>
            <Link to="/studio/new">
              <Plus /> New project
            </Link>
          </Button>
        </div>
      </div>

      {(samples > 0 || artist.name === sampleArtistName) && (
        <SampleNotice
          samples={samples}
          sampleProfile={artist.name === sampleArtistName}
        />
      )}

      {projects.length === 0 ? (
        <div className="mt-12 rounded-md border border-dashed border-border px-6 py-16 text-center">
          <h2 className="font-display text-4xl italic">An empty crate</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">
            Add your first record, EP, demo or score. You can save it as a draft
            and publish it when it’s ready.
          </p>
          <Button className="mt-6" asChild>
            <Link to="/studio/new">
              <Plus /> Add your first project
            </Link>
          </Button>
        </div>
      ) : (
        <>
          {drafts.length > 0 && (
            <section aria-labelledby="drafts-heading" className="mt-10">
              <h2 id="drafts-heading" className="font-display text-3xl italic">
                Drafts
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Only you can see these. Open one and switch on “Public” to put
                it on the site.
              </p>
              <ProjectTable rows={drafts} />
            </section>
          )}
          {published.length > 0 && (
            <section
              aria-labelledby={drafts.length > 0 ? 'public-heading' : undefined}
              className="mt-10"
            >
              {drafts.length > 0 && (
                <h2
                  id="public-heading"
                  className="font-display text-3xl italic"
                >
                  On the site
                </h2>
              )}
              <ProjectTable rows={published} />
            </section>
          )}
        </>
      )}
    </div>
  )
}

type StudioRow = Awaited<
  ReturnType<typeof getStudioOverview>
>['projects'][number]

function ProjectTable({ rows }: { rows: StudioRow[] }) {
  return (
    <div className="mt-4 rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">
              <span className="sr-only">Cover</span>
            </TableHead>
            <TableHead>Project</TableHead>
            <TableHead className="hidden md:table-cell">Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden sm:table-cell">Visibility</TableHead>
            <TableHead className="hidden lg:table-cell">Date</TableHead>
            <TableHead className="text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ id, published, isSample, project: p }) => (
            <TableRow key={id}>
              <TableCell>
                <span className="block size-11 overflow-hidden rounded-sm">
                  <Cover project={p} width={44} />
                </span>
              </TableCell>
              <TableCell className="max-w-[16rem]">
                <Link
                  to="/studio/projects/$id"
                  params={{ id: String(id) }}
                  className="block truncate rounded-sm font-display text-xl hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {p.title}
                </Link>
                <span className="font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground">
                  {p.artist} · {p.tracks.length}{' '}
                  {p.tracks.length === 1 ? 'track' : 'tracks'}
                  {isSample && ' · sample'}
                  {!published && (
                    <span className="text-chart-4 sm:hidden"> · draft</span>
                  )}
                </span>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {typeLabels[p.type]}
              </TableCell>
              <TableCell>
                <StatusBadge status={p.status} />
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <span
                  className={
                    published
                      ? 'font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground'
                      : 'font-mono text-[0.65rem] uppercase tracking-widest text-chart-4'
                  }
                >
                  {published ? 'Public' : 'Draft'}
                </span>
              </TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {formatDate(p.date)}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" asChild>
                    <Link
                      to="/projects/$slug"
                      params={{ slug: p.slug }}
                      aria-label={`View ${p.title}`}
                    >
                      <Eye />
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon-sm" asChild>
                    <Link
                      to="/studio/projects/$id"
                      params={{ id: String(id) }}
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil />
                    </Link>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function SampleNotice({
  samples,
  sampleProfile,
}: {
  samples: number
  sampleProfile: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)

  async function clear() {
    setPending(true)
    try {
      const { removed } = await clearSampleProjects()
      await router.invalidate()
      setOpen(false)
      toast.success(
        `Removed ${removed} sample ${removed === 1 ? 'project' : 'projects'}.`,
      )
    } catch {
      toast.error('Couldn’t remove the samples. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mt-8 flex flex-wrap items-start justify-between gap-4 rounded-md border border-primary/40 bg-primary/5 p-5">
      <div className="flex gap-3">
        <Sparkles className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <p className="font-medium">Make it yours</p>
          <p className="mt-1 max-w-reading text-sm text-muted-foreground">
            {sampleProfile && 'Your profile still shows the sample artist. '}
            {samples > 0 &&
              `${samples} sample ${samples === 1 ? 'project is' : 'projects are'} still on the site. Edit one to keep it as your own, or remove the ones you haven't touched.`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {sampleProfile && (
          <Button variant="outline" size="sm" asChild>
            <Link to="/studio/profile">Update profile</Link>
          </Button>
        )}
        {samples > 0 && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                Remove samples
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Remove the sample projects?</DialogTitle>
                <DialogDescription>
                  This deletes the {samples} sample{' '}
                  {samples === 1 ? 'project' : 'projects'} you haven’t edited.
                  Projects you’ve added or edited stay. This can’t be undone.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="ghost" disabled={pending}>
                    Keep them
                  </Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  onClick={clear}
                  disabled={pending}
                >
                  {pending ? 'Removing…' : 'Remove samples'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  )
}

function StudioSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your catalog"
      className="mx-auto max-w-content px-4 py-12 sm:px-6"
    >
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-3 h-14 w-80" />
      <div className="mt-10 space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  )
}
