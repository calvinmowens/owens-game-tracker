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

## Connect Convex (sync / production data)

Do these on your machine (you must be logged into Convex):

```bash
# From the repo root (after npm install):
npx convex dev
```

1. Log in / create or select a Convex project when prompted (e.g. `owens-game-tracker`).
2. Convex may refresh `convex/_generated/*` (committed CLI output for Vercel/typecheck) and writes `.env.local` with:

   ```bash
   VITE_CONVEX_URL=https://your-deployment.convex.cloud
   ```

3. Keep `npx convex dev` running in that terminal, then in another terminal:

   ```bash
   npx convex run seed:seedAll
   npm run dev
   ```

4. Restart or refresh the Vite app so it picks up `VITE_CONVEX_URL`.  
   `src/main.tsx` already wraps the app in `ConvexProvider` + `ConvexDataProvider` when that env var is set.

### Env vars

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_CONVEX_URL` | `.env.local` (dev) and Vercel (prod) | Convex deployment URL |

Never commit `.env.local`.

## Useful scripts

```bash
npm run build      # typecheck + production build
npm test           # scoring + catalog unit tests
npm run preview    # serve dist/
```

## Deploy to Vercel

1. Import `calvinmowens/owens-game-tracker` in Vercel (framework: Vite, output `dist`).
2. Set `VITE_CONVEX_URL` to your **production** Convex URL.
3. Deploy the frontend, then publish the backend:

   ```bash
   npx convex deploy
   ```

## App map

- **Log** (`/`) — game list with official box art → enter scores (blue submit).
- **Manage games** (`/games`) — add/edit components, player photos.
- **Analytics** — date/game filters, wins, averages, trends, head-to-head.
- **History** — edit / confirm-delete past scores.

Starter games (A–Z): 7 Wonders Duel, Carcassonne, Catan, Desperate Oasis, Doomlings, Fruit Boss, Hand & Foot, Lost Cities, Ticket to Ride.

Art: pixelated official covers by default; set `USE_PIXELATED_ART = false` in `src/data/artConfig.ts` for clean crops. See [`docs/art-credits.md`](./docs/art-credits.md).

## Architecture walkthrough

Read [`docs/how-it-works.md`](./docs/how-it-works.md).
