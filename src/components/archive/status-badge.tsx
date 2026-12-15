import type { ProjectStatus } from '@/data/projects'
import { statusLabels } from '@/data/projects'
import { cn } from '@/lib/utils'

const tone: Record<ProjectStatus, string> = {
  released: 'border-border text-muted-foreground',
  unreleased: 'border-chart-4/50 text-chart-4',
  'in-progress': 'border-primary/60 text-primary',
}

export function StatusBadge({
  status,
  className,
}: {
  status: ProjectStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[0.65rem] uppercase tracking-wider',
        tone[status],
        className,
      )}
    >
      {status === 'in-progress' && (
        <span className="size-1.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none" />
      )}
      {statusLabels[status]}
    </span>
  )
}
