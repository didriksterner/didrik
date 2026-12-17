import { Link } from '@tanstack/react-router'

import { useCatalog } from '@/lib/use-catalog'

// The source JPG is 3000x3000, so request a small copy from the Image CDN.
const logoSrc = '/.netlify/images?url=/favicon.jpg&w=48&h=48&fit=cover&fm=webp'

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
          <img
            src={logoSrc}
            alt=""
            width={24}
            height={24}
            className="size-6 self-center rounded-sm object-cover"
          />
          <span className="font-display text-2xl leading-none italic">
            Stronghold Songs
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
            search={{ status: 'in-progress' }}
            className={`${navLink} hidden sm:inline`}
          >
            Upcoming
          </Link>
        </nav>
      </div>
    </header>
  )
}
