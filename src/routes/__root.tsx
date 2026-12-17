import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { NotFoundPage } from '@/components/error-pages'
import { PlayerBar, PlayerProvider } from '@/components/archive/player'
import { SiteFooter } from '@/components/archive/site-footer'
import { SiteHeader } from '@/components/archive/site-header'
import { AuthCallback } from '@/components/studio/auth-callback'
import { getCatalog } from '@/lib/catalog.functions'

import '../styles.css'

// Small copies of public/favicon.jpg from the Image CDN (the original is 3000x3000).
const favicon = '/.netlify/images?url=/favicon.jpg&w=64&h=64&fit=cover&fm=png'
const touchIcon =
  '/.netlify/images?url=/favicon.jpg&w=180&h=180&fit=cover&fm=png'

const siteName = 'Back Catalog — a living archive of music projects'
const siteDescription =
  'Every album, EP, single, demo and collaboration in one place — listen, browse the timeline, and read the story behind each project.'

export const Route = createRootRoute({
  loader: () => getCatalog(),
  staleTime: 30_000,
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: siteName,
      },
      {
        name: 'description',
        content: siteDescription,
      },
      {
        property: 'og:title',
        content: siteName,
      },
      {
        property: 'og:description',
        content: siteDescription,
      },
      {
        property: 'og:type',
        content: 'website',
      },
      {
        name: 'twitter:card',
        content: 'summary_large_image',
      },
    ],
    links: [
      { rel: 'icon', href: favicon, type: 'image/png' },
      { rel: 'apple-touch-icon', href: touchIcon },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap',
      },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFoundPage,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="grain">
        <TooltipProvider>
          <PlayerProvider>
            <SiteHeader />
            <main id="main" className="min-h-[70vh]">
              {children}
            </main>
            <SiteFooter />
            <PlayerBar />
          </PlayerProvider>
        </TooltipProvider>
        <AuthCallback />
        <Toaster />
        <Scripts />
      </body>
    </html>
  )
}
