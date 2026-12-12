# Convex backend

This folder is the server for Game Score Tracker.

1. Run `npx convex dev` from the repo root (log into Convex when prompted).
2. Codegen rewrites `_generated/` and writes `VITE_CONVEX_URL` into `.env.local`.
3. Seed data: `npx convex run seed:seedAll`

See `docs/how-it-works.md` for how queries, mutations, and subscriptions fit together.
