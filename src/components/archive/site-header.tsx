import { Link } from '@tanstack/react-router'

import { useCatalog } from '@/lib/use-catalog'

const navLink =
  'rounded-sm px-2 py-1 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'

export function SiteHeader() {
  const { artist } = useCatalog()
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-content items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="group flex items-baseline gap-3 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <span className="relative grid size-6 place-items-center self-center rounded-full bg-foreground">
            <span className="size-2 rounded-full bg-primary transition-transform group-hover:scale-125 motion-reduce:transition-none" />
          </span>
          <span className="font-display text-2xl leading-none italic">
            Back Catalog
          </span>
          <span className="hidden font-mono text-[0.65rem] uppercase tracking-widest text-muted-foreground sm:inline">
            {artist.name}
          </span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
          <Link to="/" className={navLink} activeOptions={{ exact: true }}>
            Home
          </Link>
          <Link to="/archive" search={{}} className={navLink}>
            Archive
          </Link>
          <Link
            to="/archive"
            search={{ view: 'timeline' }}
            className={`${navLink} hidden sm:inline`}
          >
            Timeline
          </Link>
        </nav>
      </div>
    </header>
  )
}
