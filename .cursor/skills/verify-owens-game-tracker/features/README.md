# Owens Family Game Score Tracker verification map

This directory is the maintained source for verifying user-facing behavior. Read this index before driving, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch via `.cursor/skills/verify-owens-game-tracker/scripts/launch.sh` (demo mode, default `http://127.0.0.1:5173/`).
- Run `scripts/doctor.sh` and `node scripts/drive.mjs doctor --url …` until both pass.
- Use a **fresh Playwright Chrome profile** (the drive helper does this). Do not attach to the operator's everyday browser.
- Seed is automatic in demo mode: catalog games + Jenna and Calvin, **zero scores**.
- Never drive production `https://owens-game-tracker.vercel.app` for mutations.
- Never drive a Convex-connected instance unless `VERIFY_ALLOW_CONVEX=1` and the deployment is disposable.

## Driving conventions

- Start every recipe from the baseline unless its preconditions say otherwise.
- Prefer ARIA roles and accessible names listed in `SKILL.md`.
- Treat commands as literal.
- Restore fixture data after a mutation (delete the Jaipur proof play from Log, or start a new Playwright profile). Keep `artifacts/` .

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof: screenshot with app identity visible (eyebrow or `h1`) plus `proof.json`.
- Mutation proof: `localStorage` key `game-score-tracker:v5-player-colors` shows the new/updated `scores[]` row (`status: "in_progress"` or completed).
- Record the feature id and route with every artifact.
- An unreachable path is a failure. Do not report a skipped entry point as verified through a different path.
- Do not weaken a journey to make it pass (e.g. do not pre-seed a score so Submit is enabled).

## Feature entry contract

Each feature file: H1 + one paragraph, then exactly four H2s in this order — `Sub-features`, `How to get to it (user POV)`, `Driving it with Playwright`, `Gotchas`.

## Features

- [Games catalog](./games-catalog.md) — list seed games, start a new score, resume-draft modal.
- [Score a game](./score-a-game.md) — new/resume score entry, deferred draft, autosave, submit, delete.
- [History log](./history-log.md) — completed plays, filters, edit, delete.
- [Analytics](./analytics.md) — totals, head-to-head, trend; completed games only.
- [Settings](./settings.md) — add/edit/delete games and players, photos, colors.
