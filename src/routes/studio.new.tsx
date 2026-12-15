import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { ProjectForm } from '@/components/studio/project-form'
import { emptyProjectForm } from '@/components/studio/project-form-model'
import { EditorSkeleton } from '@/components/studio/editor-skeleton'
import { getNewProjectDefaults } from '@/lib/studio.functions'

export const Route = createFileRoute('/studio/new')({
  loader: () => getNewProjectDefaults(),
  pendingComponent: EditorSkeleton,
  head: () => ({ meta: [{ title: 'New project — Studio' }] }),
  component: NewProject,
})

function NewProject() {
  const { artist, artists } = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <Link
        to="/studio"
        className="inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-3.5" /> All projects
      </Link>
      <h1 className="mt-4 mb-8 font-display text-6xl">New project</h1>
      <ProjectForm
        id={null}
        initial={emptyProjectForm(artist)}
        artists={artists}
      />
    </div>
  )
}
