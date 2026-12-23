# Owens Game Tracker

Mobile-first web app for Calvin and Jenna to log board/card game scores, compare head-to-head stats, and browse history.

**Stack:** Vite + React + TypeScript frontend, Convex backend, Vercel hosting.

> Without `VITE_CONVEX_URL` the UI runs in **demo mode** (localStorage). Once Convex is linked, the app uses live Convex queries/mutations automatically.

## Clone and run (demo mode)

```bash
git clone https://github.com/calvinmowens/owens-game-tracker.git
cd owens-game-tracker
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Leave `VITE_APP_PASSWORD` unset so the password gate is skipped locally.

## Connect Convex (sync / production data)

```bash
# From the repo root (after npm install):
npx convex dev
```

1. Log in / create or select a Convex project when prompted (e.g. `owens-game-tracker`).
2. Convex may refresh `convex/_generated/*` and writes `.env.local` with `VITE_CONVEX_URL`.
3. Keep `npx convex dev` running, then in another terminal:

   ```bash
   npx convex run seed:seedAll
   npm run dev
   ```

### Env vars

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_CONVEX_URL` | `.env.local` (dev) and Vercel (prod) | Convex deployment URL (`https://….convex.cloud`) |
| `VITE_APP_PASSWORD` | optional `.env.local` / Vercel | Household unlock password (see below) |

Never commit `.env.local`.

### Password gate (light protection only)

If `VITE_APP_PASSWORD` is set, the app shows a couple photo + password form before the UI. Unlock is remembered in `localStorage`. Comparison uses SHA-256 in the browser.

**This is not real security.** Vite inlines `VITE_*` values into the client JS bundle, so the password string can be extracted. Anyone with the Convex deployment URL can still call the API. Use this only as a casual household gate.

## Useful scripts

```bash
npm run build      # typecheck + production build
npm test           # unit tests (run this before deploying)
npm run verify:live-score-cells  # concurrent live-cell scoring (TLA+ / TLC)
npm run preview    # serve dist/
```

## Deploy to Vercel

1. Import `calvinmowens/owens-game-tracker` in Vercel (framework: Vite, output `dist`).
2. Environment variables (Production), then **Redeploy** after any change:

   | Name | Value |
   |------|-------|
   | `VITE_CONVEX_URL` | `https://clean-curlew-421.convex.cloud` (production) |
   | `VITE_APP_PASSWORD` | your household password |
   | `CONVEX_DEPLOY_KEY` | Production deploy key from Convex Dashboard → Settings → Deploy Keys |

   `CONVEX_DEPLOY_KEY` makes `npm run build:vercel` (Vercel’s build command) run `npx convex deploy` so player `color`, photo storage, and schema stay in sync with the frontend.

3. Publish + seed the backend (also fine from your laptop if the deploy key isn’t on Vercel yet):

   ```bash
   npx convex deploy
   npx convex run seed:seedAll --prod
   ```

   `seed:seedAll` upserts games (accent colors, avg play times) and default Calvin/Jenna photos by name — it does **not** wipe scores, overwrite a player's chosen analytics `color`, or replace a custom uploaded photo (`photoStorageId`).

### If `npx convex deploy` fails on “extra field `importKey`”

Historical imports store an optional `importKey` on each `scores` row (see [`docs/historical-import.md`](./docs/historical-import.md)). Convex refuses to deploy when production documents contain a field that is not declared on the table schema.

**Fix:** deploy from `main` (or any branch whose `convex/schema.ts` declares `importKey`, `startedAt`, and `status` as optional on `scores`). After merge:

```bash
npm test
npx convex deploy --yes
```

That push is backward compatible — it only adds optional fields and indexes; existing score rows are unchanged. Vercel builds with `CONVEX_DEPLOY_KEY` run the same deploy via `npm run build:vercel`.

## App map

- **Log** — game list with glyph icons, avg play time, player count; in-progress drafts on top; settings cog → Manage games.
- **Score entry** — new games persist only after the first score-related input; then autosaves drafts with a Saved / Saving... indicator (+ other-players-active presence), Submit completes; Delete under Submit; empty score fields with `0` placeholder (plain text, no spinners); +/- for negatives; optional instant victories (7 Wonders Duel Military/Science). Play dates use America/New_York.
- **Analytics** — completed games only (drafts excluded).
- **History** — completed + in-progress with badges; edit/resume/delete.

Art: custom glyphs by default (`GAME_ICON_STYLE = 'glyph'` in `src/data/artConfig.ts`, assets in `public/games/icons/`). Cover PNGs remain under `public/games/` for the optional cover mode.

## Architecture walkthrough

Read [`docs/how-it-works.md`](./docs/how-it-works.md).
