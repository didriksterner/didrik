# Back Catalog — Roadmap

Back Catalog is a personal website that both **displays** and **archives** every music project: albums, EPs, singles, scores, field recordings, remixes and unreleased demos, with liner notes, credits, playback and the files behind each record.

The public surface came first so the product could be seen and clicked through right away. Each milestone after that is a small piece of work that builds on the last.

## Milestone 1 — The archive surface ✅

- Home page: hero with the latest release, archive stats, a scrolling shelf of every project, an "on the bench" card for work in progress, and a year-by-year index.
- Archive page (`/archive`): search across titles, tracks and collaborators; filter by type and status; sort by date or title; switch between **Crate** (covers), **Ledger** (table) and **Timeline** views. Filters live in the URL so views can be shared.
- Project pages (`/projects/:slug`): sleeve and vinyl, tracklist, liner notes, credits, "the vault" (masters, stems, sessions, artwork), links to streaming stores, and older/newer navigation through the catalog.
- A persistent player bar that queues an album, skips, scrubs and auto-advances. It currently runs as a **silent preview** — real audio arrives in milestone 4.
- All content comes from sample data in `src/data/projects.ts`.

## Milestone 2 — Real data in Netlify Database ✅

- `db/schema.ts` (Drizzle + `@netlify/database`): a `projects` table with tracks, credits, links and vault files stored as ordered JSON lists, a single-row `profile` table for the artist, and a single-row `studio_owner` table. Migrations live in `netlify/database/migrations/` and are applied at deploy.
- A seed migration loads the original sample catalog, flagged `is_sample` so it can be cleared from the Studio.
- The root route loads the published catalog and artist profile once (`getCatalog`); project pages load through `getProjectPage`. Screens keep the same `Project` shape.
- Empty states for an empty catalog, and a loading skeleton for project pages.

## Milestone 3 — Owner sign-in and the Studio ✅

- Netlify Identity for a single owner account. The first account to confirm its email claims the Studio (`studio_owner`); the Identity event function in `netlify/functions/identity.mts` refuses signups and logins from any other address.
- `/login` handles claiming, signing in and password reset; email links (confirmation, recovery, invite) are finished by `AuthCallback` in the root layout.
- `/studio` (guarded in `beforeLoad`, and every server function re-checks ownership): project list, create/edit/delete, reorder tracks, credits, links and vault entries, artist (free text with suggestions, so one archive can hold several artists or aliases), status and progress, cover link and sleeve colors with live preview, artist profile editor, and a one-click "remove samples".
- Drafts are hidden from the public site; the owner can preview them at their normal address.

## Milestone 4a — Uploads and an editable front page ✅

- Cover images and vault files upload from the Studio to Netlify Blobs in 3 MB pieces (3 at a time, with retries), so files up to 20 GB fit within function request limits. The `uploads` table tracks each upload; unfinished or unsaved uploads are removed after a day, and files a project stops using are deleted when it's saved.
- Covers are served from `/media/<id>` (only checked images: JPEG, PNG, WebP, AVIF or GIF up to 10 MB) and resized by the Netlify Image CDN.
- Vault downloads are owner-only through `/api/vault/<id>`: files up to 12 MB in one go, bigger ones piece by piece, saved straight to disk where the browser supports it.
- Production uses the `archive-files` store; previews and local dev write to `archive-files-preview` and can only read production files.
- `/studio/home` edits the front-page headline, intro, section headings, the record next to the headline and what's "on the bench" (`home_settings` table), including how close each bench project is to finished (saved on the project's `progress`).

## Milestone 4b — Song uploads and real playback ✅

- Each track can carry a recording (`audioId` on the track), uploaded through the same piece-by-piece pipeline as vault files (MP3, M4A/AAC, WAV, FLAC, OGG/Opus or WebM, up to 1 GB; the format is confirmed from the file's own bytes). "Upload songs" builds tracklist rows from several files, with titles and lengths read from the files.
- `/audio/<id>` streams recordings as `206 Partial Content` replies of at most one stored piece, so seeking works and responses stay within function limits. Recordings on public projects are public; on drafts they're owner-only.
- The player uses a real `<audio>` element with lock-screen and media-key controls. Tracks without a recording keep the silent preview, so the `usePlayer()` API is unchanged.

## Milestone 5 — Sharing unreleased work

- Private share links for a single project or demo (for collaborators, labels or press), with optional expiry.
- Per-track visibility (e.g. a released album with private alternate takes).

## Milestone 6 — Finishing touches

- Artist profile links (name, bio and location are already editable in the Studio).
- Per-project Open Graph images, RSS feed of new releases, embeddable player.
- Simple listening stats (plays per track) stored in the database.
