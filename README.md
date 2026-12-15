# Back Catalog

A personal website to display and archive every music project — albums, EPs, singles, film scores, field recordings, remixes and unreleased demos — with tracklists, liner notes, credits, a persistent player and a "vault" of the masters, stems and session files behind each record.

## What's here

- **Home** (`/`) — latest release, archive stats, the full shelf, work in progress, and a year-by-year index.
- **Archive** (`/archive`) — search, filter by type and status, sort, and switch between Crate, Ledger and Timeline views.
- **Project pages** (`/projects/:slug`) — sleeve, tracklist with playback, liner notes, credits, archived files and store links.

The content is sample data in `src/data/projects.ts`. Edit that file to put in your own projects, artist name and bio until the database and Studio milestones land. Playback is a silent preview until audio uploads are added.

## Tech

- [TanStack Start](https://tanstack.com/start) (React 19, TanStack Router, Vite)
- Tailwind CSS 4 with theme variables in `src/styles.css`
- shadcn/ui components and lucide icons
- Netlify hosting, with the Netlify Image CDN for cover art

## Run locally

```bash
pnpm install
netlify dev        # http://localhost:8888, includes the Image CDN
# or: pnpm dev     # plain Vite on http://localhost:3000 (covers won't resize)
```

## Roadmap

See [PLAN.md](./PLAN.md). Next up:

1. Move the catalog into Netlify Database.
2. Owner sign-in and a Studio for adding and editing projects.
3. Uploads for cover art, audio and vault files (Netlify Blobs) with real playback.
4. Private share links for unreleased work.
5. Editable profile, feeds, embeds and listening stats.
