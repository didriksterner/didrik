import { useMatch } from '@tanstack/react-router'

import { type HomeContent, defaultHomeContent } from '@/data/home'
import type { Artist, Project } from '@/data/projects'

const emptyArtist: Artist = { name: '', location: '', since: 0, bio: '' }

/** The public catalog loaded once by the root route and shared by every page. */
export function useCatalog(): {
  artist: Artist
  home: HomeContent
  projects: Project[]
} {
  const data = useMatch({
    from: '__root__',
    shouldThrow: false,
    select: (match) => match.loaderData,
  })
  return data ?? { artist: emptyArtist, home: defaultHomeContent, projects: [] }
}
