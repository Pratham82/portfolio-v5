# Agent Notes for portfolio-v5

## Tech Stack

- Next.js 16 (App Router; there is no `pages/` directory)
- React 19 + TypeScript 6.0
- Tailwind CSS 4 (CSS-first config in `styles/globals.css`, class-based dark mode)
- Node 24.x (enforced in `.nvmrc` and `package.json` engines)

## Project Structure

- **`app/`**: Routes. `layout.tsx` is the root shell (fonts, theme, header, analytics). `app/(home)/layout.tsx` wraps every home tab (hero + tab bar, `revalidate = 3600`): each tab is its own route (`/experience`, `/projects`, `/skills`, `/blogs`, `/now`, `/games`, `/books`, `/backlog`, `/uses`, `/links`, `/about`), and `/` and `/home` open Experience. Tab names, URLs and groups are defined once in `interface/home.interface.ts` (`HOME_TAB_GROUPS`, `HOME_TAB_HREF`, `getTabFromPath`). Each tab folder has a `page.tsx` and a `loading.tsx`. Detail pages (`blogs/[slug]`, `links/[slug]`) and `guides/` sit outside the group, so they have no hero.
- **`components/`**: React components. Import each file directly; there is no barrel, because `@/components` resolves to `components.json` before the directory index.
  - `components/ui/`: shadcn/ui primitives (`button`, `badge`, `card`, `separator`, `tabs`, `tooltip`) plus `hover-list` (Aceternity-style hover highlight) and `hero-washes`.
  - `components/SiteHeader.tsx`: the header on every page except `/guides`. It holds the theme toggle.
  - `components/sections/`: the Experience / Projects / Blogs / Uses / Games / Books / Backlog / Now views, rendered by the tab routes in `app/(home)/`.
  - `components/now/`: the Now widgets (`OnRepeat`, `CodingStats`, `Football`, `FavouriteFilms`, `Movies`), each wrapped in `Widget`.
  - `components/skeletons/TabSkeletons.tsx`: one loading skeleton per tab, used by each `app/(home)/<tab>/loading.tsx`. Each mirrors its tab's wrappers, row heights and grid columns so it takes the same space at every width (Skills and Uses render from the same static data). Update the matching skeleton when a tab's layout changes.
  - `components/home/HomeShell.tsx`: the hero, tab bar and mobile menu, rendered by `app/(home)/layout.tsx` so it stays mounted while tabs change. `src/hooks/useTabs.ts` reads the selected tab from the URL; tabs are `<Link scroll={false}>`s.
- **`src/`**: Hooks, GraphQL queries (`src/graphql/queries/*.graphql`), utilities, static data.
- **`lib/`**: Server-side data access, plus `lib/utils.ts` (`cn()`). `cn()` is pure, so client components can import it.
  - `lib/sanity/client.ts`: `sanityQuery()` runs a `.graphql` document against Sanity with `fetch`.
  - `lib/sanity/queries.ts`: typed loaders (`getHomePage`, `getExperiencePage`, `getProjects`, `getResumeLink`, `getAuthorByUsername`).
  - `lib/mdx.ts`: `renderMdx()` compiles local MDX with the site's rehype plugins.
  - `lib/resume.ts`: fetches the resume PDF (the Sanity resume link) and parses its Experience section into jobs and bullets.
  - `lib/now.ts`: `getNowContent()` (renders the Sanity `nowPage` body as MDX) and `getNowData()`, which calls `lib/spotify.ts` (`getTopItems`, plus the shared `getAccessToken` used by `/api/now-playing`), `lib/wakatime.ts`, `lib/football.ts` (FotMob), `lib/letterboxd.ts` (Recently watched, RSS) and `lib/favouriteFilms.ts` (top 4 from Sanity, posters from TMDB).
  - `lib/psn.ts`: `getGamesData()` loads the PlayStation trophy summary, played and owned games, and trophy progress (`psn-api`).
  - `lib/backlog.ts`: `getBacklog()` loads the `backlogItem` documents (music, movies, anime) from Sanity and groups each section by the lists an item is on. Covers come from the item's uploaded image or its `coverUrl`.
  - `lib/books.ts`: `getBooks()` loads the `book` documents from Sanity for the 3D shelf on `/books` (`components/books/`, CSS 3D transforms only). Spine colours, thickness (`pages`) and height come from Sanity; a book without a cover image gets a plain one in its spine colours.
  - `lib/blogPosts.ts`: local blog parser. `lib/links.ts`: loads `link` documents from Sanity (body rendered as MDX).
- **`content/blogs/`**: local `.md` / `.mdx` parsed with `gray-matter`. Now and Links live in Sanity, so editing them needs no deploy.
- **`interface/`**: TypeScript interfaces.
- **`e2e/`**: Playwright tests and screenshot baselines.

## Design System

- **Colors:** use the semantic tokens defined in `styles/globals.css` (`bg-background`, `bg-card`, `text-muted-foreground`, `border-border`, `bg-accent`, and so on), not raw palette classes like `gray-*` or `slate-*`. The `/guides/ai-guide` page is the one exception; it keeps its own hardcoded dark theme. The only hues are `win` / `loss` (`bg-win/15 text-win`) for match results, plus `rank-mid` / `rank-low` for the green → yellow → amber → red standings bands, all on the Now page's football widget. The bookcase on `/books` uses `shelf` / `shelf-edge`, and each book's own colours from Sanity.
- **Theme:** dark is the default (`defaultTheme="dark"` in `app/providers.tsx`). It is a neutral gray-dark, not pure black. Read `resolvedTheme` from `useTheme()`, never `theme`, because `theme` can be `"system"`.
- **Fonts:** Geist Sans for text (`font-sans`) and Geist Mono for accents like dates, tags and labels (`font-mono`). Both load through the `geist` package in `app/layout.tsx`.
- **Code blocks** stay dark in both themes (the `--code` token), because night-owl assumes a dark background.
- **Adding shadcn components:** run `npx shadcn@latest add <name>`, then `npx eslint --fix components/ui`, which converts the output to arrow functions and double quotes. Check that the CLI imported `cn` from `@/lib/utils`: it has rewritten the import to a `cn` npm package before.
- **Test hooks:** the selected home tab link has `aria-current="page"`; the selected group and project filter have `aria-pressed`. Tab content is inside `data-testid="home-tab-content"`. The e2e tests assert on these. `e2e/fixtures.ts` serves the GitHub calendar fixed data, so import `test` / `expect` from there.

## Server vs Client Components

- Pages in `app/` are Server Components. They fetch data and pass it to components as props.
- Anything with state, effects, `motion`, or browser APIs needs `"use client"`. The build fails if a Server Component uses hooks.
- Phosphor icons need context. In Server Components, import from `@phosphor-icons/react/ssr`.
- In client components, import server-only modules (`lib/blogPosts`, `lib/links`, `lib/sanity/*`, `lib/psn`) with `import type` only, because they use `fs` or secrets.

## Data Sources

1. **Sanity CMS**: GraphQL endpoint (`NEXT_PUBLIC_PORTFOLIO_GRAPHQL_ENDPOINT`), queried **only on the server** through `lib/sanity`. Pages use ISR (`export const revalidate = 3600`, which must be a literal and should match `SANITY_REVALIDATE`). Every fetch carries the `sanity` cache tag. A Sanity webhook POSTs to `app/api/revalidate/route.ts`, which checks the signature (`SANITY_REVALIDATE_SECRET`) and expires that tag, so published edits show up on the next visit; the hourly ISR is the fallback. The build fails if Sanity is unreachable or the endpoint is missing. The browser never calls Sanity, and an e2e test enforces this. In `next dev`, `sanityQuery` skips the fetch cache (`revalidate: 0`), because the webhook can't reach `localhost`. Schema changes live in the `portfolio-api` repo; after one, run `npm run deploy-graphql` there, or queries for new fields fail.
2. **MDX**: blogs are local files; link bodies and the Now text come from Sanity. All are rendered on the server with `next-mdx-remote/rsc` (`lib/mdx.ts`). `/blogs/[slug]` uses `dynamicParams = false`; `/links/[slug]` uses `dynamicParams = true`, so links published after a deploy render on first visit.
3. **Resume PDF**: `getExperiencePage()` takes roles, dates, locations and bullets from the resume that the Sanity resume link points to (`resume.resumeLink` on the Experience singleton; a public Google Drive file works). Sanity still supplies the company logos, matched by company name. The PDF is re-downloaded at most once a day (`RESUME_REVALIDATE`), and on every build. If the resume can't be fetched or parsed, it logs and falls back to the Sanity work experience. The parser expects job headers like `Company · Title Month YYYY – Month YYYY (Location)` and bullets starting with `·`.
4. **Spotify**: the `app/api/now-playing/route.ts` route handler. Needs the server-only `SPOTIFY_*` env vars (it falls back to the old `NEXT_PUBLIC_SPOTIFY_*` names until Vercel is updated).
5. **PlayStation**: `lib/psn.ts`, called **only on the server** from `/games` (ISR, 1h) with the unofficial `psn-api` package. Needs `PSN_NPSSO` (see `docs/psn.md`); it expires when the browser's `npsso` cookie does (about 2 months). The `psn-token-reminder` workflow opens an issue assigned to the owner the day before the date in the `PSN_NPSSO_EXPIRES_ON` repo variable. If it's missing, expired, or PSN fails, the loader logs and returns `null`, and the Games section shows only the curated favourites (`src/data/games.json`). The build never fails on PSN. Playwright sets `PSN_NPSSO=""` so screenshots use that fallback, and an e2e test asserts the browser never calls PSN.
6. **Now page widgets**: `lib/now.ts`, server-only with ISR (1h) on `/now`. Spotify top items (needs `user-top-read` on the refresh token), WakaTime (`WAKATIME_API_KEY`), FotMob (unofficial, no key), Letterboxd RSS (no key) for Recently watched, and Favourite films: the top 4 picked in Sanity (`nowPage.favouriteFilms`) with posters from TMDB (`TMDB_API_KEY`; `lib/favouriteFilms.ts`). Letterboxd's API isn't open to personal projects. Each loader logs and returns `null` on failure, and the widget is hidden. Playwright sets `NOW_LIVE_WIDGETS=off` to skip them all. See `docs/now.md`.

## Developer Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run lint` / `npm run lint:fix` | ESLint check / auto-fix (flat config in `eslint.config.mjs`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:e2e` | Playwright: builds and starts the app on port 3100, then runs `e2e/` |
| `npm test` | typecheck + e2e |

## Verification Gate

Before committing a change, run `npm run lint && npm run typecheck && npm run test:e2e`.

- Screenshot baselines live in `e2e/routes.spec.ts-snapshots/` and are **macOS-specific**. CI runs `--ignore-snapshots`, so visual checks are local only.
- If a visual change is intentional, review the diff images in `test-results/`, then run `npx playwright test --update-snapshots=all`.

## Lint & Style Rules

- **ESLint 9** flat config. It stays on 9 because `eslint-plugin-import` and `eslint-plugin-react` don't support ESLint 10 yet. Key rules:
  - Named components must be arrow functions (`react/function-component-definition`).
  - Double quotes; Prettier integrated (`endOfLine: auto`, `singleQuote: false`).
  - Import order: builtins → `next/**` → third-party → `@/**` → relative.
  - `@next/next` core-web-vitals rules and `react-hooks` rules are enabled.
- **Prettier** config in `.prettierrc` (80 print width, trailing commas). No Prettier plugins.
- **TypeScript** stays on 6.0 because typescript-eslint supports `<6.1`. Revisit TS 7 when it does.
- Husky 9 pre-commit hook runs `npm run lint && npm run typecheck`.

## Build & Config Quirks

- `next.config.js` configures **Turbopack** loaders for `*.graphql` / `*.gql` files (`graphql-tag/loader`).
- **Path alias**: `@/*` → `./*`.
- `next-env.d.ts` is regenerated by `next dev` / `next build` (the dev and build variants differ). Don't commit changes to it.
- If `tsc` reports missing modules under `.next/types` after routes move, delete `.next/`. It's a stale build cache.
- Remote images allowed from `cdn.sanity.io`, `ghchart.rshah.org`, `i.scdn.co`, `cdn.simpleicons.org` (the Uses page icons), `image.api.playstation.com` and `psnobj.prod.dl.playstation.net` (game covers and trophy icons), `a.ltrbxd.com` and `image.tmdb.org` (film posters), `images.fotmob.com` (club crests).

## CI

- `.github/workflows/ci.yml`: Node from `.nvmrc`, `npm ci`, lint, typecheck, Playwright (`--ignore-snapshots`).
- Needs the `NEXT_PUBLIC_PORTFOLIO_GRAPHQL_ENDPOINT` repository secret, because the build fetches from Sanity.
- Runs on `push` / `pull_request` to `main`, `master`, and `dev`.

## Env Variables

Stored in `.env` / `.env.local` (see `.env.example`):

- `NEXT_PUBLIC_PORTFOLIO_GRAPHQL_ENDPOINT`
- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REFRESH_TOKEN`
- `SANITY_REVALIDATE_SECRET` (the secret set on the Sanity webhook)
- `PSN_NPSSO` (PlayStation session token; see `docs/psn.md`)
- `WAKATIME_API_KEY` (Now page coding stats; see `docs/now.md`)
- `TMDB_API_KEY` (posters for the Now page favourite films; optional; see `docs/now.md`)

## Content Conventions

- Blog frontmatter uses `gray-matter`. Common fields: `title`, `date`, `description`, `tags`, `author`. Links, the Now text and favourite films are edited in Sanity Studio (`docs/writing-content.md`).
- Lists are sorted newest first. Items with the same date are ordered by slug, descending.
- **Blog MDX images**: `app/blogs/[slug]/page.tsx` remaps `src`s that don't start with `/` to `/content/${src}`. Use paths starting with `/content/`. Absolute `https://` URLs are currently broken by this remap.
- Code blocks use `rehype-highlight` with the `night-owl` theme. `CodeCopyEnhancer` adds the Copy buttons.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
