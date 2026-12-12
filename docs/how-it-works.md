# How Game Score Tracker works

This walkthrough is for Calvin: you’ve used Vite + Convex before, but this repo is meant to be readable end-to-end so you can see how a small full-stack web app fits together.

## Big picture

```
Browser (React UI)
    │  useQuery / useMutation  (or localStorage demo API)
    ▼
Convex cloud (schema + queries + mutations)
    │
Vercel hosts the static Vite build (HTML/JS/CSS)
```

- **Vite + React + TypeScript** = the frontend.
- **Convex** = the database and realtime backend (no separate Express server).
- **Vercel** = hosts the built frontend. Convex stays on Convex’s cloud.

Until you run `npx convex dev` and set `VITE_CONVEX_URL`, the app uses a **localStorage demo** with the same data shapes so you can click around immediately. When `VITE_CONVEX_URL` is present, `src/main.tsx` mounts `ConvexProvider` + `ConvexDataProvider` and the UI talks to live Convex queries/mutations.

## Project layout

```
convex/                 Backend: schema, queries, mutations, seed
  schema.ts             Tables: games, players, scores
  games.ts / players.ts / scores.ts
  seed.ts               Idempotent starter data
  _generated/           Created/updated by `npx convex dev`
src/
  main.tsx              React root + providers + router
  App.tsx               Routes + bottom tab shell
  screens/              One file per screen
  components/           Shared UI (nav, art, avatars)
  data/                 Shared types, seed games, local demo store
  lib/scoring.ts        Pure total/winner math (unit tested)
  lib/analytics.ts      Filters + head-to-head helpers
docs/how-it-works.md    This file
```

## Vite: build and serve

1. **Dev:** `npm run dev` starts Vite’s dev server. It serves `index.html`, transforms TypeScript/JSX on the fly, and hot-reloads when you save.
2. **Build:** `npm run build` runs `tsc -b` (typecheck) then `vite build`, which emits static files into `dist/`.
3. **Preview:** `npm run preview` serves `dist/` locally — close to what Vercel serves.

Entry chain: `index.html` → `src/main.tsx` → `App.tsx`.

## React components and routing

Routing uses **React Router** (`BrowserRouter` in `main.tsx`).

| Path | Screen | Tab |
|------|--------|-----|
| `/` | Log (game list) | Log |
| `/log/:gameId` | New score form | (from Log) |
| `/analytics` | Compare players | Analytics |
| `/history` | Past scores | History |
| `/history/:scoreId/edit` | Edit a score | (from History) |
| `/games` | Add/edit games + player photos | (from Log) |

`BottomNav` is fixed at the bottom (Log · Analytics · History). Nested flows hide behind those tabs so the mobile chrome stays simple.

Screens call `useData()` for games/players/scores. That hook is the only place UI cares about “where data lives.”

## Convex schema

Defined in `convex/schema.ts`:

- **`games`** — name, optional art, ordered `components` (score lines), min/max players, `winnerRule` (`highest` | `lowest`).
- **`players`** — name, optional photo URL / Convex storage id. Seed Calvin & Jenna.
- **`scores`** — one play: `gameId`, `playedAt`, `entries[]` (per player: component map + total), `winnerIds[]`.

Totals are **sum of components**. Winners are computed when saving (not left as a client-only guess).

## Queries, mutations, and subscriptions

Convex files export **queries** (read) and **mutations** (write):

```ts
// example shape
export const list = query({ args: {}, handler: async (ctx) => { ... } });
export const create = mutation({ args: { ... }, handler: async (ctx, args) => { ... } });
```

On the client (once Convex is linked):

```tsx
const games = useQuery(api.games.list);          // live subscription
await createScore({ gameId, playedAt, entries }); // mutation
```

`useQuery` keeps a websocket subscription open. When another device (or the dashboard) changes data, the UI updates without a manual refresh. That’s the main reason to use Convex instead of a one-shot REST fetch.

**Seed:** after linking, run `npx convex run seed:seedAll` once. It’s idempotent (skips if players/games already exist).

**Photos:** `players.generateUploadUrl` + `setPhotoFromStorage` use Convex file storage. In demo mode, photos become data URLs in localStorage instead.

## Local demo vs Convex

| Mode | When | Storage |
|------|------|---------|
| Local | No `VITE_CONVEX_URL` | `localStorage` via `src/data/localStore.ts` |
| Convex | URL set | Convex tables via `ConvexDataProvider` |

`main.tsx` already branches on `VITE_CONVEX_URL`. After `npx convex dev` + `npx convex run seed:seedAll`, refresh the app — no manual provider edits required.

Keeping the pure math in `src/lib/scoring.ts` means Convex mutations and the local store share one definition of “total” and “winner.”

Official box art: see `docs/art-credits.md`. Toggle pixelation with `USE_PIXELATED_ART` in `src/data/artConfig.ts`.

## Scoring data flow

1. User taps a game on **Log** → `/log/:gameId`.
2. Select players (default Calvin + Jenna; add more up to `maxPlayers`).
3. Enter each scoring **component** (e.g. Hand & Foot Round 1–4).
4. UI shows **running totals** and current winner via `finalizeScore`.
5. **Submit** (blue button) → `createScore` → stores entries + totals + `winnerIds`.
6. **History** lists plays; edit recalculates; delete asks for confirm.
7. **Analytics** filters by date/game, then computes wins, win rate, averages, trends, head-to-head.

## Deployment: Vercel + Convex

They deploy separately:

1. **Convex** — `npx convex deploy` (or deploy from the Convex dashboard / CI). This publishes the backend functions and schema.
2. **Vercel** — import the Git repo, framework preset Vite, build `npm run build`, output `dist`. Set env `VITE_CONVEX_URL` to your **production** Convex URL.

Important: `VITE_*` vars are baked in at **build** time. If you change the Convex URL, rebuild on Vercel.

No server routes are required on Vercel for this app; it’s a static SPA talking to Convex.

## Tests

`src/lib/scoring.test.ts` covers totals, highest/lowest winners, and ties. Run `npm test`.

## What you still do by hand

Logging into Convex and Vercel can’t be done by the agent. Follow the exact steps in the root `README.md`.
