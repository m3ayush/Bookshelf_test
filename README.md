# My Bookshelf 📚

A cozy, cinematic **3D reading showcase**. Your library is a wooden bookcase that
grows as you read — add real books, write reviews, level up, and share a
Spotify-Wrapped-style recap.

Built with **Next.js 16 (App Router) · React Three Fiber · drei · GSAP · Tailwind v4 · Supabase**.

## Features

- **3D library** — a persistent WebGL bookcase that grows a new shelf per ~9 books.
  Click a book to float it out and read its cover + your review.
- **Add books** — search Google Books (with an Open Library fallback) and shelve
  titles as Want / Reading / Read.
- **Levels** — Bookworm → Page-Turner → Bibliophile → **Curator** (genre-sorted
  shelves) → **Librarian**, with a confetti level-up.
- **Reading stats** — pages, top genres, ratings, and a level ladder.
- **Wrapped** — a shareable year-in-review card rendered with `next/og`
  (download PNG, copy link, native share).
- **Creamy library theme** — Fraunces + Inter, parchment palette, paper grain.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — app runs locally without it
npm run dev                  # http://localhost:3000
```

The app works out of the box in **local mode** (your shelf is saved in the
browser, seeded with a demo library). Add Supabase to persist across devices.

## Configuration (`.env.local`)

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | for accounts | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | for accounts | Supabase anon key |
| `GOOGLE_BOOKS_API_KEY` | optional | Higher search quota; search works without it |
| `NEXT_PUBLIC_SITE_URL` | for prod | Absolute base URL for share links / OG images |

### Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
   in the SQL editor (creates `profiles`, `books`, `shelf_items`, a
   `reading_stats` view, RLS policies, and an auto-profile trigger).
3. Copy the URL + anon key into `.env.local`.

## Architecture

- **One persistent `<Canvas>`** lives in the root layout; "views" (library /
  book-focus / add / wrapped) are driven by a Zustand store + GSAP camera moves.
  All forms/panels are HTML overlays above the canvas — see
  [components/three/Experience.tsx](components/three/Experience.tsx) and
  [components/hud/Hud.tsx](components/hud/Hud.tsx).
- **Book API** is proxied through [`/api/books/search`](app/api/books/search/route.ts)
  (normalized + cached); covers are proxied through
  [`/api/cover`](app/api/cover/route.ts) for clean WebGL textures.
- **Wrapped** stats are encoded into the URL so
  [`/api/og`](app/api/og/route.tsx) can render a personalized share image
  server-side without a database.
- **Data layer** degrades gracefully: local (browser) storage when Supabase
  isn't configured, ready to swap to Supabase queries.

## Scripts

```bash
npm run dev        # dev server (Turbopack)
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
```

## Deploy (Vercel + Supabase)

1. Push to GitHub and import the repo in Vercel.
2. Set the env vars above in the Vercel project (set `NEXT_PUBLIC_SITE_URL` to
   your domain).
3. Run the Supabase migration. Deploy.

## Known limitations / next up

- 3D books aren't keyboard-navigable yet (a 2D fallback renders only when WebGL
  is unavailable). Full a11y is a follow-up.
- Multi-user / social (open anyone's shelf by id, viewer counts, public reviews)
  is **Phase 2** — the schema is already multi-user-ready.
