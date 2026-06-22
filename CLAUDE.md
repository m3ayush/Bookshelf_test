@AGENTS.md

# My Bookshelf — project notes

A 3D reading showcase: Next.js 16 (App Router) · React Three Fiber · drei · GSAP ·
Tailwind v4 · Supabase. See [README.md](README.md) for the full overview.

## Key conventions

- **One persistent `<Canvas>`** in `app/layout.tsx` (via `components/three/SceneCanvas.tsx`,
  loaded with `dynamic(..., { ssr: false })`). Don't add per-route canvases — drive
  "views" through the Zustand store (`lib/store.ts`) + GSAP camera moves in
  `components/three/CameraRig.tsx`. UI panels are HTML overlays in `components/hud/Hud.tsx`.
- **Design tokens** live in `app/globals.css` (`@theme`, Tailwind v4) and are mirrored
  for 3D/JS in `lib/theme.ts` — keep the two in sync.
- **Shelf geometry** math is shared in `components/three/layout.ts` (Bookcase + Books
  both read it). Levels are in `lib/levels.ts`; stats in `lib/stats.ts`.
- **Data**: local-first (`lib/data/local.ts` + `components/StoreSync.tsx`) when Supabase
  env is unset; Supabase clients in `lib/supabase/`. Domain types in `lib/books/types.ts`.
- **next/og** card (`app/api/og/route.tsx`): every `<div>` with >1 child needs
  `display: flex`; fonts are woff files in `public/fonts` fetched from the request origin.

## Gotchas

- This is **Next.js 16** — read `node_modules/next/dist/docs/` before using framework
  APIs (async `params`/`searchParams`/`cookies`; route handlers uncached by default).
- Don't `cd` into subdirs in Bash (the cwd persists across calls) — use absolute paths.
- `window.__bookshelf` exposes the store in dev only (stripped in production).
