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
  lib/                  Pure helpers + `*.test.ts` unit tests
    scoreStandardize.ts Per-game z-scores for the Score trend chart
    componentStats.ts   Avg / high per scoring line when one game is filtered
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
| `/` | Game catalog (start a new score) | Games |
| `/in-progress` | In-progress drafts | In progress |
| `/log/:gameId` | New score form | (from Games) |
| `/history` | Completed scores | Log |
| `/history/:scoreId/edit` | Edit / resume a score | (from Log or In progress) |
| `/analytics` | Compare players | Analytics |
| `/games` | Manage games + player photos (delete confirms in a modal) | Settings |

`BottomNav` is a floating frosted tab bar (Games · In progress · Analytics · Log · Settings) with icon + sentence-case label, active capsule highlight, and extra bottom padding plus `env(safe-area-inset-bottom)` so descenders on labels (e.g. “Analytics”, “Settings”) are not clipped above the iOS home indicator. Nested flows keep the same chrome.

Screens call `useData()` for games/players/scores. That hook is the only place UI cares about “where data lives.”

## Convex schema

Defined in `convex/schema.ts`:

- **`games`** — name, optional art, ordered `components` (score lines), min/max players, `winnerRule` (`highest` | `lowest`), optional `tiebreakerComponent` (one component name).
- **`players`** — name, optional photo URL / Convex storage id. Seed Calvin & Jenna.
- **`scores`** — one play: `gameId`, `playedAt`, optional hidden `startedAt` (epoch ms), `entries[]` (per player: component map + total), `winnerIds[]`.
- **`scorePresence`** — who is on a score screen right now (`scoreId` + anonymous `sessionId` + `lastSeenAt`). Heartbeats only; never patches the score document.

Totals are **sum of components**. Winners are computed when saving (not left as a client-only guess).

### Play dates and `startedAt`

- New games use **today’s calendar date in `America/New_York` (ET)** for the date field — not UTC and not the device’s local zone.
- At create time the server/client also stores **`startedAt`** = `Date.now()` (hidden; not shown on the score screen).
- Log / History sort by **datetime**: ET calendar date descending, then `startedAt` (falling back to `playedAt` for legacy rows without `startedAt`) so the most recent game stays on top.
- If the user moves a play to an **earlier** date, `startedAt` resets to **midnight ET** of that date. Same/later date edits leave `startedAt` alone.
- Pure helpers live in `src/lib/dates.ts` (unit-tested for ET today, DST edges, midnight ET, and sort order).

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

Keeping the pure math in `src/lib/scoring.ts` (totals + winners) and mirroring winner logic in `convex/winners.ts` keeps the client preview and Convex saves aligned. When **totals tie**, an optional per-game **`tiebreakerComponent`** picks the winner using the same `winnerRule` (higher blue VP wins on a highest game; lower last-round score on a lowest game). If the tiebreaker line ties too, **both players stay winners** (shared win on the score screen; analytics treats ties like today — no sole-win streak credit). Seed **7 Wonders Duel** uses **Blue cards**; other games default to no tiebreaker until you set one under **Settings → Manage games**.

**Stored winners:** `scores.list` / `scores.get` **recompute `winnerIds` on read** from entries plus the game’s current tiebreaker (so Log/Analytics fix immediately after deploy). Submitting a draft (`setStatus` → `completed`) also refreshes `winnerIds`. To persist fixes for offline consumers, run once: `npx convex run scores:recomputeStoredWinners` (and `seed:seedAll` if prod 7WD is missing `tiebreakerComponent`).

**Game icons:** default is custom glyph PNGs (`GAME_ICON_STYLE = 'glyph'` in `src/data/artConfig.ts`) under `public/games/icons/` — white glyphs on solid color squares, with accents sampled from those backgrounds. UUID originals stay in `public/games/icons/source/`. Lookup uses the catalog title (`canonicalGameName`); legacy Convex name `Oasis` maps to `Desperate Oasis` so the palm glyph still loads before/without a re-seed rename. Custom games without a glyph fall back to initials. Flip the same flag to `'initials'` or `'cover'` for the older looks; cover pixelation is `USE_PIXELATED_ART`. Mapping and credits: `docs/art-credits.md` and `public/games/icons/README.md`. `seed:seedAll` renames `Oasis` → `Desperate Oasis` when the new title is not already present.

## Scoring data flow

1. User taps a game on **Games**. If that title already has an **in-progress draft**, a bottom sheet asks to **Resume** (opens `/history/:scoreId/edit`) or **Start new game anyway** (continues to `/log/:gameId`). Otherwise navigation goes straight to `/log/:gameId`.
2. Select players (default Jenna + Calvin; add more up to `maxPlayers`).
3. Enter each scoring **component** (e.g. Hand & Foot Round 1–4). Each player card is an **accordion**: tap the header to collapse or expand inputs while **`Total: X`** stays visible in the header (all cards start expanded; a right chevron means collapsed, down means open).
4. UI shows **running totals** and current winner via `finalizeScore`.
5. **New game** stays in local/ephemeral state until you change a score-related field (type in a component, toggle instant victory, or change the play date from today’s ET default). That first meaningful input creates the **in-progress draft** (`startedAt` = then; play date = ET rules as today). After that, each score box saves with its own Convex mutation (`setComponentScore`). Leaving before any such input does not create a row (no **In progress** card, no resume prompt). Submit marks the draft completed (`setStatus`). Drafts appear under **In progress**; completed plays under **Log**.
6. **Log** lists completed plays; edit recalculates; delete asks for confirm.
7. **Analytics** filters by date/game (completed plays only), then computes wins, win rate, streaks, head-to-head, and a **Score trend** of per-game z-scores (each total vs that game’s own mean and population SD over all players in the filter; 0 = typical). Filtering to one game still plots z-scores so the axis stays “standard deviations from game average”. The chart shows faint dots for each play and a thicker rolling-average line (last 8 of that player’s games in the filter); slide or tap to pick a game for date, raw score, and z-score in a readout under the chart (nearest play at that x). Values beyond ±3 SD are pinned to the edge. A **Score by component** card (average and high per scoring line plus game total) appears only when a single game is selected.

## Multiple devices

Calvin and Jenna can open the **same in-progress draft** on two phones (start on one device, resume from In progress on the other) and type into different score boxes at the same time.

**What already helped:** Convex `useQuery` is live, so once a write lands, every open screen can see it within about a second—no refresh.

**What we changed so they don’t wipe each other:**

- Each box is saved with a **targeted mutation** that re-reads the score document and updates only that player’s that component (then recomputes totals/winners). The client no longer sends a full “replace every score” snapshot on every keystroke.
- The field you’re typing in keeps your local draft; other fields follow the live server values. Same box on both phones: last write wins, without flicker from a stale full-document save.
- Each player card shows a live **`Total: X`** (colon, no “winning” suffix). The current leader’s total stays green via `tag-win`. If the other phone submits or deletes the draft, this phone shows a short notice or “Score not found.”
- Optional: a cell briefly highlights when the other phone changed it.

### Save indicator and presence

- The score screen header shows **`Saved`** or **`Saving...`** after a draft exists, from real in-flight cell/other mutations (debounced so it does not flicker). Before the first save on a new game, the status line is hidden. There is no “Save and exit” control — drafts autosave once started; use the back link or Submit.
- When one or more **other** devices are on the same score screen, the status appends **` · 1 other player active`** / **` · N other players active`**.
- Presence uses the **`scorePresence`** table: anonymous per-device session id, heartbeat about every 12s, active if last seen &lt; ~30s, leave on unmount, stale rows pruned on heartbeat. Heartbeats **do not** touch the score document, so score list/detail queries do not refire.

**Manual check:** open the same draft in two browser windows (or phone + laptop), type different components, confirm both stick, both UIs update without refresh, and the status shows the other player as active.

**Deploy note (order matters):** Convex schema/functions must reach **production before** (or with) the frontend that calls them. Prefer `npx convex deploy --prod` from the PR branch once CI is green, then merge so Vercel never ships UI that hits missing `presence.*` / `startedAt` args. Schema adds are optional fields + a new table — backward compatible with existing score rows.

## Deployment: Vercel + Convex

They deploy separately:

1. **Convex** — `npx convex deploy` (or deploy from the Convex dashboard / CI). This publishes the backend functions and schema.
2. **Vercel** — import the Git repo, framework preset Vite, build `npm run build`, output `dist`. Set env `VITE_CONVEX_URL` to your **production** Convex URL.

Important: `VITE_*` vars are baked in at **build** time. If you change the Convex URL, rebuild on Vercel.

No server routes are required on Vercel for this app; it’s a static SPA talking to Convex.

## Tests

These are **unit tests**: tiny automatic checks that run on your computer in a few seconds. They do **not** open the website, talk to Convex, or use the internet. Think of them as a calculator double-check for the app’s rules — so a layout tweak doesn’t accidentally change who won, or import the same old game twice.

### How to run them

```bash
npm test
```

That is the command to run **before deploying** (Vercel or Convex). It should finish in a few seconds and print that every test passed.

While you are editing, `npm run test:watch` re-runs the checks each time you save.

GitHub also runs `npm test` on every push (see `.github/workflows/test.yml`) so a broken rule is caught before it ships.

### What each group protects

| Group | What it watches for |
|------|---------------------|
| **Score totals** | Each scoring line (and each round) adds up to the game total. |
| **Winners and ties** | Highest or lowest total wins (`winnerRule`; Five Crowns is `lowest`); optional `tiebreakerComponent` breaks total ties using the same rule; if that line ties too, both players win; instant victories (like 7 Wonders Duel) beat points. Score-trend z-scores stay raw total vs the game mean (not flipped for lowest-wins). |
| **Win streaks** | Current streak and high streak, including when you filter to one game or a date range. |
| **Analytics** | Picking a game or a date range changes which plays count toward wins, win rate, and head-to-head. |
| **Score trend (z-scores)** | Each game’s player totals get a mean and population SD; a point is `(score − mean) / SD`. Fewer than two plays of a game, or zero SD, maps to 0. Mixing Catan with Hand & Foot should not blow the axis. A rolling average of the last 8 of a player’s games (skipping games they sat out) is the trend line. Readout picks the nearest x-axis slot (`nearestTrendRowAtX`) on hover, tap, or touch drag/release. |
| **Score by component** | When Analytics is filtered to one game, average and high per scoring line (and game total) for the two compared players. Missing lines count as 0. |
| **Multi-device score cells** | Live merge keeps the focused input local; pending writes avoid flicker; remote cell changes can highlight. |
| **Deferred new-game draft** | Opening `/log/:gameId` does not insert until score-related input; resume modal only sees saved drafts. |
| **Player colors** | Chart colors (`resolvePlayerColor`) and making a neon swatch dark enough to read as text (`readableInkColor`). |
| **Dates** | How play dates show up in Log and on In progress cards; ET today / midnight / DST; sort by date then `startedAt`. |
| **Save status copy** | Singular/plural for “other player(s) active”. |
| **Historical import** | Old score sheets: unique `importKey` so a rerun does not duplicate a game; dates paired to rounds; RTF/text lines parsed with small sample sheets. JSON files in `scripts/historical` must have dates, scores for every player, unique keys, and totals that add up. |
| **Game catalog** | Every seeded game has a unique name, at least one scoring line, and no duplicated scoring-line names. Tests **read those line names from the seed** instead of hard-coding them, so renaming a component does not force a test rewrite. `seed:seedAll` patches component lists by game name (scores stay); legacy keys remap via `normalizeComponentScores` (Desperate Oasis → Round 1; Doomlings `Final score` → `Trait score`; Catan `Victory points` → `Cities`). Score fields accept negatives (Doomlings **Negative opponent effects**); totals are a plain sum. |

### How to add a new test

1. Open the `*.test.ts` file next to the code (for example `src/lib/scoring.test.ts`), or add a new file named `something.test.ts` under `src/`.
2. Copy an existing `it("does a thing", () => { … })` block and change the names and numbers.
3. Run `npm test`. If something fails, either the code or the test is wrong — fix it and run `npm test` again.
4. Run `npm test` once more before you deploy.

You do not need to click through the app for this safety net. `npm test` is enough.

## What you still do by hand

Logging into Convex and Vercel can’t be done by the agent. Follow the exact steps in the root `README.md`.
