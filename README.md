# Game Score Tracker

Mobile-first web app for Calvin and Jenna to log board/card game scores, compare head-to-head stats, and browse history.

**Stack:** Vite + React + TypeScript frontend, Convex backend, Vercel hosting.

> Until Convex is linked, the UI runs in **demo mode** (localStorage) with seeded games and players so you can try every screen immediately.

## Quick start (local demo)

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Useful scripts:

```bash
npm run build      # typecheck + production build
npm test           # scoring unit tests
npm run preview    # serve dist/
```

## Connect Convex (required for sync / production)

You must do these in a browser/terminal where you can log in:

1. Create a free account at [https://convex.dev](https://convex.dev) if you don’t have one.
2. From this repo root:

   ```bash
   npx convex dev
   ```

3. Follow the prompts to log in and create/link a project. Convex will:
   - Generate `convex/_generated/*`
   - Write `.env.local` with something like:

     ```bash
     VITE_CONVEX_URL=https://your-deployment.convex.cloud
     ```

4. Seed Calvin, Jenna, and the starter games:

   ```bash
   npx convex run seed:seedAll
   ```

5. Wire the client to Convex (replace the local provider):

   In `src/main.tsx`, use:

   ```tsx
   import { ConvexProvider, ConvexReactClient } from "convex/react";

   const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

   // Wrap <App /> with:
   // <ConvexProvider client={convex}>...</ConvexProvider>
   ```

   Then point screens at Convex hooks (`useQuery(api.games.list)`, etc.) — the backend functions already live under `convex/`. Keep `LocalDataProvider` only if you still want an offline fallback.

6. Restart `npm run dev` so Vite picks up `VITE_CONVEX_URL`.

### Env vars

| Variable | Where | Purpose |
|----------|-------|---------|
| `VITE_CONVEX_URL` | `.env.local` (dev) and Vercel project env (prod) | Convex deployment URL for the React client |

Never commit `.env.local`.

## Deploy to Vercel

Manual steps (requires your Vercel login):

1. Push this repo to GitHub/Origin (already true for this draft remote).
2. Go to [https://vercel.com](https://vercel.com) → **Add New Project** → import this repository.
3. Framework preset: **Vite**. Build command: `npm run build`. Output: `dist`.
4. Add environment variable:
   - `VITE_CONVEX_URL` = your **production** Convex URL (from `npx convex deploy` / dashboard).
5. Deploy.
6. In a separate terminal, deploy the backend if you haven’t:

   ```bash
   npx convex deploy
   ```

7. Open the Vercel URL on your phone. Optional: add to Home Screen for an app-like feel.

## App map

- **Log** (`/`) — game list → tap to enter scores (blue submit).
- **Manage games** (`/games`) — add/edit components, player photos.
- **Analytics** — date/game filters, wins, averages, trends, head-to-head.
- **History** — edit / confirm-delete past scores.

Starter games (A–Z): 7 Wonders Duel, Carcassonne, Catan, Desperate Oasis, Doomlings, Fruit Boss, Hand & Foot, Lost Cities, Ticket to Ride — each with matching pixel-art under `public/games/`.

## Learn the architecture

Read [`docs/how-it-works.md`](./docs/how-it-works.md) for a guided tour of Vite, React routing, the Convex schema, subscriptions, scoring flow, and deployment.
