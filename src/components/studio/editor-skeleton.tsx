import { Skeleton } from '@/components/ui/skeleton'

export function EditorSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading editor"
      className="mx-auto max-w-content px-4 py-10 sm:px-6"
    >
      <Skeleton className="h-4 w-28" />
      <Skeleton className="mt-4 h-14 w-72" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-5">
          <Skeleton className="h-8 w-40" />
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
          <Skeleton className="h-40 w-full" />
        </div>
        <Skeleton className="aspect-square w-full" />
      </div>
    </div>
  )
}
