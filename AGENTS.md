# AGENTS.md

This document describes the project for developers and AI agents working on this codebase.

## Project Overview

**Back Catalog** — a personal website that displays and archives every music project by one artist (albums, EPs, singles, scores, field recordings, remixes, unreleased demos), with tracklists, liner notes, credits, a persistent player and a "vault" of archived files per project.

**Start here:** the product roadmap is in [PLAN.md](PLAN.md). Milestones 1–4 (public archive, Netlify Database, owner sign-in and Studio, uploads, front-page editing, song uploads and real playback) are complete. Continue with the next unchecked milestone rather than reworking the UI.

Current state:

- The catalog lives in Netlify Database. Schema: `db/schema.ts`; client: `db/index.ts`; migrations: `netlify/database/migrations/` (generate with `npx drizzle-kit generate --name <name>`, never apply them by hand). `src/data/projects.ts` only holds types, labels and pure helpers.
- Public reads: `src/lib/catalog.functions.ts` (`getCatalog` is loaded by the root route and read anywhere with `useCatalog()`; `getProjectPage` for project pages). Server-only DB access and the owner check live in `src/lib/catalog.server.ts`.
- Studio: routes `src/routes/studio*.tsx` and `login.tsx`, owner-only server functions in `src/lib/studio.functions.ts` (each uses the `requireOwner` middleware), editor in `src/components/studio/`. After any write, call `router.invalidate()` so the root catalog refreshes.
- Uploads: browser code in `src/components/studio/upload-client.ts` sends files in pieces to `src/routes/api.uploads.$id.$index.ts` after `startUpload` (`src/lib/upload.functions.ts`); storage helpers in `src/lib/uploads.server.ts`; limits in `src/lib/upload-limits.ts`. Covers are served by `src/routes/media.$id.ts`, private vault files by `src/routes/api.vault.$id.ts`. Raw server routes check the owner with `ownerFromRequest` (`src/lib/owner-request.server.ts`). Keep server-only helpers in `*.server.ts` files and import them only from server-function handlers or server routes; the build refuses `.server` imports that reach browser code.
- Live vs preview data: Studio edits on a Deploy Preview go to that preview's own database branch and the `archive-files-preview` blob store, never to production. The Studio shows a notice on non-production deploys (`live` from `getStudioAccess`, helpers in `src/lib/deploy-context.server.ts`). The archive the owner first built on a preview was carried into production by the `import_studio_archive` migration, with its files copied into the `archive-files` store.
- Artists: each project has a free-text `artist` (the archive holds several artists/aliases); it replaces the old catalog number, which stays in the database as the unused `catalog_no` column. `projectArtists()` lists the names; `/archive?artist=` filters by one.
- Dates: a project `date` may be a year, a month or an exact day (`2019`, `2019-05`, `2019-05-14`); check it with `isPartialDate()` and show it with `formatDate()` (`src/lib/format.ts`). The editor's picker is `src/components/studio/partial-date-input.tsx`. Vault file `added` dates stay exact.
- Front page: wording and picks are in the `home_settings` table, defaults in `src/data/home.ts`, returned by `getCatalog` as `home`, edited at `/studio/home`, which can also set the bench projects' progress (`benchProgress` in `saveHome`). Any status except released can show a progress bar.
- Auth: Netlify Identity via `@netlify/identity`. One owner: the first confirmed account claims `studio_owner`; `netlify/functions/identity.mts` denies other signups/logins. Identity doesn't run under `netlify dev`.
- Playback: `src/components/archive/player.tsx` plays tracks that have an `audioId` through one `<audio>` element streamed from `src/routes/audio.$id.ts` (range replies of at most one 3 MB piece); tracks without a recording use a silent preview clock. Keep the `usePlayer()` API (`play`, `toggle`, `next`, `prev`, `seek`, `stop`, `isCurrent`). Song uploads in the editor live in `src/components/studio/track-audio.tsx`; format checks in `src/lib/file-sniff.ts`.

### Tech Stack

| Layer         | Technology                                          |
| ------------- | --------------------------------------------------- |
| Framework     | TanStack Start                                      |
| Frontend      | React 19, TanStack Router                           |
| Build         | Vite 8                                              |
| Styling       | Tailwind CSS 4, theme variables in `src/styles.css` |
| UI Components | shadcn/ui (Radix UI + Tailwind)                     |
| Toasts        | sonner                                              |
| Icons         | lucide-react                                        |
| Language      | TypeScript 6.0 (strict mode)                        |
| Deployment    | Netlify, via `@netlify/vite-plugin-tanstack-start`  |

## Directory Structure

```
├── public
│   ├── favicon.jpg   # Site icon and header logo (3000px — serve via the Image CDN).
│   └── img/        # Generated cover art (large PNGs — always serve via cdnImage(), never directly).
├── src
│   ├── components
│   │   ├── archive     # Product components: cover (art or typographic sleeve), player (context + bar), project-card, status-badge, site-header, site-footer.
│   │   ├── error-pages.tsx # Themed 404 and route error pages with home/retry actions.
│   │   └── ui          # shadcn/ui controls, overlays, feedback, forms, and tables.
│   ├── examples
│   │   └── validated-form.tsx # Unmounted form pattern with validation, pending, error, and success states.
│   ├── data
│   │   └── projects.ts # Catalog types, labels and pure helpers (data itself is in Netlify Database).
│   ├── lib
│   │   ├── format.ts   # Duration/date formatting and cdnImage() for Netlify Image CDN URLs.
│   │   └── utils.ts    # cn() helper for merging Tailwind classes.
│   ├── routes
│   │   ├── __root.tsx  # HTML shell, fonts, metadata, PlayerProvider, header/footer/player bar layout.
│   │   ├── index.tsx   # Home (/): hero, stats, shelf, work in progress, year index.
│   │   ├── archive.tsx # Archive (/archive): search, filters, sort, crate/ledger/timeline views; state in URL search params.
│   │   └── projects.$slug.tsx # Project page: tracklist, notes, credits, vault, catalog navigation.
│   ├── router.tsx      # Creates the router from the generated route tree.
│   └── styles.css      # Tailwind import, theme variables for light and dark mode, base styles.
├── components.json     # shadcn/ui config, used by `npx shadcn add`.
├── netlify.toml        # Build command, publish directory, dev server ports.
├── package.json
├── tsconfig.json
└── vite.config.ts      # Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins.
```

`src/routeTree.gen.ts` is generated by the router plugin when the dev server or build runs. Don't edit it.

Shared framework skill source lives in `frameworks/tanstack-start-react/.claude/skills` in this repository, separate from the standalone starter. Consult the matching framework/Netlify skills when available in a generated app; don't assume the starter contains a `.claude` directory.

## Key Concepts

### File-Based Routing

Route files in `src/routes/` define pages and endpoints:

- `__root.tsx` wraps every page.
- `index.tsx` is `/`.
- `about.tsx` would be `/about`.
- `api.*.ts` files are server API endpoints. See the `tanstack-start-api-routes` skill.

### Theme Variables

Colors and corner radius are CSS variables in `src/styles.css` (`--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--radius`, and more), with a second set under `.dark`. Tailwind exposes them as classes such as `bg-primary`, `text-muted-foreground`, and `border-border`.

Set these variables for the product before you build any page. In components, use the variable classes instead of raw colors like `bg-white` or `text-gray-600`, so the whole site changes when a variable changes.

### UI Components

Ready-made components are in `src/components/ui/`. Use them before writing your own, and restyle them through the theme variables or their variants. Add more with `npx shadcn add <name>`. Show a toast by calling `toast()` from `sonner`; the container is already mounted in `__root.tsx`. `TooltipProvider` is mounted there too, so `Tooltip` works anywhere without its own provider.

| Need               | Components                                                         |
| ------------------ | ------------------------------------------------------------------ |
| Actions and status | Button, Badge, Progress, Skeleton, Alert, Sonner                   |
| Forms              | Input, Textarea, Label, Checkbox, RadioGroup, Switch, Select, Form |
| Overlays and menus | Dialog, Sheet, Popover, DropdownMenu, Tooltip                      |
| Content and layout | Card, Tabs, Accordion, Separator, Table                            |

Use `Form` with React Hook Form and the Zod resolver. Start from `src/examples/validated-form.tsx`; it isn't mounted or connected to a backend. Its required `onSubmit` callback must reject on failure. See [the form pattern](docs/forms.md) for HTTP submission and error handling.

Use Sheet for a mobile menu and DropdownMenu for short action lists. Give Dialog and Sheet an accessible title and description. Pair Checkbox, RadioGroup, Switch, and inputs with visible labels. Reserve tables for tabular data and wrap them in their provided scroll container.

### Design Choices

Back Catalog's look is a "record label catalog" in a warm, dark listening room: off-black warm background, cream text, one burnt-orange accent (`--primary`). Fonts: Instrument Serif (`font-display`, titles), Hanken Grotesk (body), JetBrains Mono (`font-mono`, artist names and metadata labels in uppercase with wide tracking). The site is dark-only (`<html class="dark">`, variables live in `:root`). A fixed film-grain overlay is applied with the `grain` class on `<body>`. Motion utilities (`rise`, `spin-record`, `eq-bar`) are in `src/styles.css` and respect reduced motion. Projects without cover art get a typographic sleeve generated from `sleeve.bg`/`sleeve.ink`.

General guidance:


- Set `--font-body` and `--font-heading` in `src/styles.css`. Use `font-display` for headings when the product needs a separate heading font.
- Use `max-w-content` for a page container and `max-w-reading` for long text. Keep consistent horizontal padding, such as `px-4 sm:px-6`, and a small repeated spacing scale, such as `gap-4`, `gap-6`, and `py-12`.
- Keep one main heading per page and a clear heading order. Use muted text for supporting copy, not essential low-contrast labels.
- Preserve focus rings. Give icon-only buttons an accessible name. Ensure actions work with a keyboard and on narrow screens.
- Use short color/opacity transitions. Add `motion-reduce:transition-none` or `motion-reduce:animate-none` when adding motion; don't make essential content depend on animation.
- Provide loading, empty, error, and success states for each data-driven screen. Skeletons should follow the shape of the content they replace.

### Routing and Server Data

Router types are registered in `src/router.tsx`, so use typed `Link` destinations and route parameters. The root route supplies the themed 404 page; the router's default error component supplies the safe retry/home page, including child-route SSR failures. Use `throw notFound()` for absent records; keep unexpected failures on the error path. See [routing conventions](src/routes/README.md).

Start with route loaders and server functions for server data. Validate server-function input with `.validator(...)`, keep secrets on the server, and handle HTTP failures before returning data. See [the data-fetching pattern](docs/data-fetching.md). Add TanStack Query only when client-side caching, mutations, or background refresh are needed.

### Browser Storage

Pages are rendered on the server first, where `window` and `localStorage` don't exist. Read `localStorage` inside `useEffect`, not during render or in a `useState` initializer, or the first render will differ from the server HTML and React will log a hydration error.

## Configuration Files

| File             | Purpose                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `vite.config.ts` | Vite path aliases and Tailwind, Netlify, TanStack Start, React plugins                           |
| `tsconfig.json`  | Strict TypeScript, with the `@/*` alias for `src/*`                                              |
| `netlify.toml`   | Builds with `vite build`, publishes `dist/client`, dev server on port 8888 proxying Vite on 3000 |

## Development Commands

Use Node 22.13+ on the Node 22 line, Node 24, or Node 26+. The installed lint and test tools set this minimum alongside the framework.

```bash
npm run dev        # Start the Vite dev server on port 3000
npm run build      # Production build
npm run typecheck  # Type-check with tsc; the build doesn't
npm run lint       # Check TypeScript and React Hooks rules
npm run format:check # Check formatting
npm run format     # Format project files
npm test           # Run local form, control, and error page tests
npm run preview    # Preview the production build
```

## Conventions

- Components: PascalCase. Utilities and hooks: camelCase. Route files: kebab-case.
- Import from `src` with the `@/` alias.
- TypeScript fails on unused locals and parameters, so remove what you don't use.
- Use React hooks for state.
- Run the dev server or build once to generate route types before type-checking a fresh copy.
- Run build, typecheck, lint, format:check, and tests before reporting completion. Verify changed user flows locally; a passing build doesn't prove an interaction works.

## Application Name

Set the product's name and description in `src/routes/__root.tsx`:

- `siteName` is the page title and the title shown when the link is shared.
- `siteDescription` is the meta description and the description shown when the link is shared.

Then replace the placeholder heading and text in `src/routes/index.tsx`.
