import type { Project } from '@/data/projects'
import { typeLabels } from '@/data/projects'
import { cdnImage } from '@/lib/format'
import { cn } from '@/lib/utils'

type CoverProps = {
  project: Project
  /** Rendered width in CSS px; the CDN serves 2x for sharp screens. */
  width: number
  className?: string
  eager?: boolean
}

/**
 * Square sleeve for a project. Uses the cover art when there is one, otherwise
 * draws a typographic sleeve from the project's catalog number and title.
 */
export function Cover({ project, width, className, eager }: CoverProps) {
  if (project.cover) {
    return (
      <img
        src={cdnImage(project.cover, width * 2)}
        alt={`Cover art for ${project.title}`}
        width={width}
        height={width}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className={cn('aspect-square w-full object-cover', className)}
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={`Sleeve for ${project.title}`}
      className={cn(
        '@container relative aspect-square w-full overflow-hidden',
        className,
      )}
      style={{ backgroundColor: project.sleeve.bg, color: project.sleeve.ink }}
    >
      <div
        aria-hidden
        className="absolute top-1/2 -right-[18cqw] size-[70cqw] -translate-y-1/2 rounded-full border-[0.6cqw] opacity-25"
        style={{ borderColor: project.sleeve.ink }}
      />
      <div className="absolute inset-0 flex flex-col justify-between p-[7cqw]">
        <div className="flex items-start justify-between font-mono text-[4.5cqw] uppercase tracking-widest opacity-80">
          <span className="min-w-0 truncate pr-[3cqw]">{project.artist}</span>
          <span>{project.year}</span>
        </div>
        <div>
          <p className="font-display text-[13cqw] leading-[0.92] italic">
            {project.title}
          </p>
          <p className="mt-[3cqw] font-mono text-[4cqw] uppercase tracking-widest opacity-70">
            {typeLabels[project.type]}
          </p>
        </div>
      </div>
    </div>
  )
}
