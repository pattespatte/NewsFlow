# NewsFlow

Guidance for AI coding agents working in this repository.

## Overview

NewsFlow is an RSS reader web app: one client-rendered page that shows articles from a hardcoded list of news feeds, with source tabs, search, bookmarks and PWA support. There is no database, no auth and no user accounts.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui and next-themes. The package manager is Bun.

## Commands

| Task | Command | Notes |
| --- | --- | --- |
| Install | `bun install` | After a fresh clone or when dependencies change. Rewrites the tracked `bun.lockb`, so commit that with the dependency change. |
| Dev server | `bun run dev` | http://localhost:3000. Output is also written to `dev.log`. |
| Type check | `bunx tsc --noEmit` | Required. The build skips type checking (`typescript.ignoreBuildErrors` in `next.config.ts`). |
| Build | `bun run build` | Produces a standalone server in `.next/standalone/`. |
| Serve the build | `bun run start` | Runs `.next/standalone/server.js` with Bun. |
| Lint | `bun run lint` | Flat config in `eslint.config.mjs`. It passes with one known warning (`<img>` in `ArticleCard.tsx`). ESLint is pinned to 9 because `eslint-plugin-react` does not run on 10. Keep `eslint` below 10 when updating dependencies. |

There is no test suite. A change is verified by a clean lint, a clean type check, a passing build and checking the behavior in a browser. To inspect one feed without the UI, run `curl 'localhost:3000/api/rss?source=<sourceId>'`.

## Architecture

- `src/app/page.tsx` is a `'use client'` component that owns all app state with plain hooks. There is no state library.
- On load the page shows articles cached in localStorage, then calls `GET /api/rss?source=<id>` for every feed (in batches of six, rendered as they arrive), then `POST /api/og-image` to fill in missing images.
- `src/components/SourceCarousel.tsx` shows one source per horizontal slide and keeps the active source in sync with the tabs and the `?source=` URL parameter.
- `src/app/api/` is server-only. `rss/route.ts` fetches feeds behind a 5-minute in-memory cache. `og-image/route.ts` scrapes `og:image` tags from article pages. It is reachable by anyone, so it only fetches URLs that pass `isAllowedArticleUrl` in `src/lib/og-image.ts`: article domains derived from the feed URLs plus each source's `linkDomains`. Never make it fetch an arbitrary URL.
- `src/lib/sources.ts` holds `NEWS_SOURCES`, the single list of feeds. Source ids appear in `?source=` URLs and in localStorage, so treat them as stable and never rename one. Set `linkDomains` when a feed serves articles from a different domain than its feed URL, for example `bbc.co.uk` for a feed on `feeds.bbci.co.uk`.
- `src/lib/rss.ts` parses feed XML with regex, with no parser dependency, applies per-source image URL fixes, and drops deal and coupon posts: items whose last category label is `Deals` or `Coupons` (Wired tags its roundups `Gear / Deals`) or whose title matches a promo pattern. It matches titles only, because matching descriptions also dropped news stories that merely mentioned deals.
- `src/lib/constants.ts` holds tunables (`RSS_CONSTANTS`), `API_URL` and the localStorage key names. Shared types live in `src/types/article.ts`.
- `public/sw.js` is the service worker. It must stay network-only for `/api/`, because caching API responses there previously fought the localStorage cache and made the page flicker. Bump `CACHE_NAME` whenever its caching behavior changes.

## Deployment

Production is https://newsflow-rss-reader.vercel.app, deployed by Vercel from `main` on every push. `main` is the only branch, so every push goes live.

The same push runs `.github/workflows/deploy.yml`, which deletes `src/app/api` and builds a static export for GitHub Pages with `GITHUB_PAGES=true`. That site only redirects to Vercel. Three rules follow:

- Client code must never import from `src/app/api`.
- The workflow's `rm -rf src/app/api` is for the CI checkout only. Never run it locally.
- The `/NewsFlow` base path is hardcoded in both `next.config.ts` and `src/app/layout.tsx`. Change them together.

## Conventions

- Imports use the `@/` alias for `src/`.
- Styling is Tailwind utility classes over theme tokens such as `bg-background` and `text-muted-foreground`, all defined in `src/app/globals.css`, which loads `tailwind.config.ts` through `@config` for the `tailwindcss-animate` plugin behind the `animate-in` and `animate-out` classes. If `animate-*` classes stop producing CSS, check that `@config` line first.
- Tailwind's `group-hover:` applies to any hovered `.group` ancestor, not the nearest one, so a plain `group` class on a wrapper around components that use `group` themselves makes all of them react to one hover. Use a named group for the wrapper instead, as `SourceCarousel.tsx` does with `group/carousel`.
- shadcn/ui primitives live in `src/components/ui/` and are configured in `components.json`.
- Avoid adding dependencies.
- Commit messages follow `type(scope): lowercase description`, for example `feat(sources): add Axios news source`.
- The repository is public, so never commit secrets or personal notes. `temp/`, `.claude/` and the personal `.deployment-reference.md` are already gitignored.

## Documentation

`README.md` has a file tree and a source list that go stale when files or feeds are added. Treat `src/` as the source of truth.

Update this file and `README.md` whenever one of the commands, architectural facts or conventions above changes.
