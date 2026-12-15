import { Link } from '@tanstack/react-router'
import { Pause, Play } from 'lucide-react'

import type { Project } from '@/data/projects'
import { typeLabels } from '@/data/projects'
import { cn } from '@/lib/utils'
import { Cover } from './cover'
import { Equalizer, usePlayer } from './player'
import { StatusBadge } from './status-badge'

export function ProjectCard({
  project,
  width = 280,
  className,
  style,
}: {
  project: Project
  width?: number
  className?: string
  style?: React.CSSProperties
}) {
  const { play, isCurrent, playing } = usePlayer()
  const current = isCurrent(project)
  const active = current && playing

  return (
    <article className={cn('group relative', className)} style={style}>
      <div className="relative overflow-hidden rounded-sm bg-muted shadow-[0_18px_40px_-20px_oklch(0_0_0/0.8)]">
        <Link
          to="/projects/$slug"
          params={{ slug: project.slug }}
          className="block focus-visible:outline-none"
          aria-label={`${project.title}, ${typeLabels[project.type]}, ${project.year}`}
        >
          <Cover
            project={project}
            width={width}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </Link>
        <button
          type="button"
          onClick={() => play(project, 0)}
          aria-label={
            active ? `Pause ${project.title}` : `Play ${project.title}`
          }
          className={cn(
            'absolute right-3 bottom-3 grid size-11 place-items-center rounded-full bg-foreground text-background shadow-lg transition-all duration-300 hover:scale-105 focus-visible:translate-y-0 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none',
            current
              ? 'translate-y-0 opacity-100'
              : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100',
          )}
        >
          {active ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 translate-x-px fill-current" />
          )}
        </button>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 truncate text-[0.95rem] font-semibold">
            {active && <Equalizer />}
            <Link
              to="/projects/$slug"
              params={{ slug: project.slug }}
              className="truncate rounded-sm hover:underline hover:decoration-primary hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {project.title}
            </Link>
          </h3>
          <p className="mt-0.5 font-mono text-[0.68rem] uppercase tracking-widest text-muted-foreground">
            {project.artist} · {typeLabels[project.type]} · {project.year}
          </p>
        </div>
        {project.status !== 'released' && (
          <StatusBadge status={project.status} className="shrink-0" />
        )}
      </div>
    </article>
  )
}
