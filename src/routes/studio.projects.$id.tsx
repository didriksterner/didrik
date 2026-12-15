import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'

import { EditorSkeleton } from '@/components/studio/editor-skeleton'
import { ProjectForm } from '@/components/studio/project-form'
import { projectToForm } from '@/components/studio/project-form-model'
import { getStudioProject } from '@/lib/studio.functions'

export const Route = createFileRoute('/studio/projects/$id')({
  loader: async ({ params }) => {
    const id = Number(params.id)
    if (!Number.isInteger(id) || id <= 0) throw notFound()
    const row = await getStudioProject({ data: { id } })
    if (!row) throw notFound()
    return row
  },
  pendingComponent: EditorSkeleton,
  head: ({ loaderData }) => ({
    meta: [
      { title: `Edit ${loaderData?.project.title ?? 'project'} — Studio` },
    ],
  }),
  component: EditProject,
})

function EditProject() {
  const { id, published, project, artists } = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <Link
        to="/studio"
        className="inline-flex items-center gap-2 rounded-sm font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-3.5" /> All projects
      </Link>
      <p className="mt-4 font-mono text-xs uppercase tracking-widest text-primary">
        {project.artist}
      </p>
      <h1 className="mt-1 mb-8 font-display text-6xl">{project.title}</h1>
      {/* Remount when a different project loads so the form resets. */}
      <ProjectForm
        key={id}
        id={id}
        initial={projectToForm(project, published)}
        artists={artists}
      />
    </div>
  )
}
