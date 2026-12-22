---
name: verify-owens-game-tracker
description: Drive Owens Family Game Score Tracker (Vite + React web UI) the way a user does — launch demo mode, exercise Games/score/Log/Analytics/Settings, capture evidence. Use when proving a UI change, reproducing a household scoring bug, or running a feature-map pass.
---

# Verify Owens Family Game Score Tracker

Agent-facing control skill. Read cold, mid-task. Do not interview a human; follow this file and `features/`.

**App:** Owens Family Game Score Tracker (`calvinmowens/owens-game-tracker`). Mobile-first web UI for Calvin and Jenna to pick a catalog game, enter component scores, autosave drafts, submit completed plays, and compare stats.

**Surface (primary):** browser UI at the Vite origin. Bottom nav: Games · In progress · Analytics · Log · Settings.

**Not a surface:** there is no product CLI. Convex HTTP is the backend when `VITE_CONVEX_URL` is set — do not treat dashboard/API calls as user-path proof. Historical import scripts under `scripts/historical/` are operator tools, not the app a user touches.

**Prod (do not mutate for proof):** https://owens-game-tracker.vercel.app — shared household Convex data.

## Isolate

Verification **must** run in **demo mode** (no Convex URL, no password): state lives in `localStorage` key `game-score-tracker:v5-player-colors` and is **per browser origin + profile**.

| Setup | Isolated? | Rule |
| --- | --- | --- |
| `scripts/launch.sh` + this skill's Playwright profile | yes | Default. Each drive uses a fresh Chrome user-data dir. |
| Second Vite on another port (`VERIFY_PORT=5174`) | yes | Different origin → different localStorage. Allowed. |
| Two drives against the **same** origin **and** the same Chrome profile | no | They share localStorage. Refuse. |
| Local `npx convex dev` / `.env.local` with `VITE_CONVEX_URL` | no | Shared cloud DB. Refuse to double-drive. Do not mutate unless the operator set `VERIFY_ALLOW_CONVEX=1` **and** named a disposable deployment. |
| Production Vercel | no | Refuse mutation proofs. Read-only screenshots only if explicitly asked. |

If `scripts/launch.sh` says the port is taken, **stop**. Do not attach to someone else's Vite. Pick `VERIFY_PORT` or run `scripts/cleanup.sh` only if **this run** started that instance (`./.run/instance.json`).

## Launch

From repo root (`owens-game-tracker`):

```bash
# once per checkout
npm install

# start demo-mode Vite (forces VITE_CONVEX_URL= and VITE_APP_PASSWORD=)
.cursor/skills/verify-owens-game-tracker/scripts/launch.sh
```

Override port: `VERIFY_PORT=5174 .cursor/skills/verify-owens-game-tracker/scripts/launch.sh`

**Exact process:** `setsid npm run dev -- --host 127.0.0.1 --port 5173 --strictPort` with empty Convex URL and empty password so Vite does not pick up `.env.local`.

**Ready signal (launch.sh waits for both):**

1. Dev log contains `Local:` plus an `http://` URL.
2. `GET http://127.0.0.1:5173/` returns 200 and the HTML includes `Owens Family Game Score Tracker`.

**Usable empty-data state (not just HTTP):** a fresh Playwright profile against that origin auto-seeds demo data on first paint:

- Banner: `Demo mode (localStorage). Connect Convex to sync across devices — see README.`
- `h1` Games, eyebrow `Owens Family Game Score Tracker`
- Seed catalog buttons (Jaipur, 7 Wonders Duel, Hand & Foot, …) with avg time + player count, e.g. Jaipur `~30m · 2 players`
- Seed players Jenna and Calvin
- Zero scores: Log reads `No completed scores yet. Start a game from the Games tab.`; In progress reads `No games in progress.`
- Password gate **absent** (no Unlock)

Confirm usable state with Doctor (live), not with curl alone. Curl only sees `index.html`; React has not run.

**Teardown:** `.cursor/skills/verify-owens-game-tracker/scripts/cleanup.sh` — kills the pid tree recorded in `.run/instance.json`. It does **not** delete `artifacts/`.

## Doctor

Read-only. Run whenever the instance looks off, and always before a drive.

```bash
.cursor/skills/verify-owens-game-tracker/scripts/doctor.sh
VERIFY_LIVE_DOCTOR=1 .cursor/skills/verify-owens-game-tracker/scripts/doctor.sh
# or:
node .cursor/skills/verify-owens-game-tracker/scripts/drive.mjs doctor --url http://127.0.0.1:5173/
```

Must report:

- Process in `.run/instance.json` still alive
- Listener on the recorded port is that pid or a descendant (otherwise **refuse** — shared instance)
- HTTP 200 + document title
- Live DOM: Games `h1`, demo banner, Main nav with five tabs, Jaipur row present, no Unlock, localStorage seed has games ≥ 1 and players ≥ 2

Auth: gate is off when `VITE_APP_PASSWORD` is empty. If Unlock is visible, this is not a verification instance — stop.

## Drive

No Playwright/Cypress in the **product** tree. Drive with this skill's Playwright helper (system Chrome, `channel: "chrome"`, viewport **390×844**) or an equivalent CDP session using the **same selectors**.

Install helper deps once:

```bash
npm install --prefix .cursor/skills/verify-owens-game-tracker/scripts
```

Mapped feature (implemented in the helper):

```bash
node .cursor/skills/verify-owens-game-tracker/scripts/drive.mjs \
  --feature score-a-game \
  --url http://127.0.0.1:5173/ \
  --out .cursor/skills/verify-owens-game-tracker/artifacts/score-a-game
```

Other map entries: follow `features/*.md` with Playwright/CDP. Do not swap in `localStorage.setItem` or Convex mutations as a substitute for the user path.

### Routes

| Path | Screen | Tab |
| --- | --- | --- |
| `/` | Games catalog | Games |
| `/in-progress` | Drafts | In progress |
| `/log/:gameId` | New score (ephemeral until first meaningful input) | from Games |
| `/analytics` | Compare Jenna vs Calvin | Analytics |
| `/history` | Completed plays | Log |
| `/history/:scoreId/edit` | Resume draft or edit completed | from In progress / Log |
| `/games` | Manage games + players | Settings |
| anything else | redirect to `/` | |

### Stable handles (from this repo — prefer these)

- **Main nav:** `getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Games" | "In progress" | "Analytics" | "Log" | "Settings" })`
- **App identity:** eyebrow and `document.title` = `Owens Family Game Score Tracker`
- **Games row:** `getByRole("button", { name: /Jaipur/ })` (accessible name includes glyph `alt` + title + `~30m · 2 players`)
- **Resume existing draft (Games tap):** dialog `Resume {game}?` — buttons `Resume game`, `Start new game anyway`, backdrop `aria-label="Dismiss"`
- **New score:** `h1` = game name; back link `Games`; legend `Players`; chips `Jenna` / `Calvin`; `getByLabel("Date played")`; `getByRole("button", { name: "Submit score" })` **disabled** until a score field, instant-victory toggle, or date change; after draft exists, `Saved` / `Saving...`
- **Player accordion:** `getByRole("button", { name: /Jenna, Total: \d+/ })` (`aria-expanded`). Scope component inputs to `section.score-block` filtered by that toggle. Component labels are the seed names (`Round 1` … `Round 4` on Jaipur; `Final score` on Carcassonne; 7 Wonders Duel also has checkboxes `Military victory` / `Science victory`)
- **Score fields:** textbox accessible name is `{component} Make negative` because the +/- button sits inside the same `<label>` (e.g. `Round 1 Make negative`). `placeholder="0"`, no spinners. Sign button `aria-label` `Make negative` / `Make positive`. Playwright `fill()` may not update React totals — `click` then `pressSequentially` like a user. Scroll fields out from under the floating bottom nav.
- **Delete draft (new/resume score):** button `Delete` → alertdialog title `Delete in-progress {game}?` → `Cancel` / `Delete`
- **In progress row:** button named with the game; icon `aria-label="Delete draft"` (no confirm on that tab)
- **Log:** `h1` Log; filters `Date range` (`All time`, `Last 7 days`, …) and `Game` (`All games`); cards `.history-card` (do not `getByText("Jaipur")` at page scope — that hits a hidden `<option>`); winner total `{n} W`; edit link `aria-label="Edit"`; delete `aria-label="Delete"` then inline `Delete?` `Yes` / `No`
- **Analytics:** region `Total games played`; `h2` Wins over time, Head to head, Score trend; selects `Player A` / `Player B`; Score by component only when one game is filtered
- **Settings:** `h1` Settings; `aria-label="Add game"`; per-row `Edit` / `Delete`; Players heading; `Add player`; photo `Change photo`; delete game alertdialog `Delete {name}?` with `Related scores will be removed.`
- **Password gate (prod only):** heading app name, placeholder `Password`, submit `Unlock`, error `Incorrect password.`

## Evidence

Standards:

1. Exercise the **real user path** (nav + labeled controls). No `localApi` / Convex client shortcuts.
2. Capture **action + resulting state**, not only the last screen.
3. Verify **side effects** in `localStorage` (`scores[].status` is `in_progress` then omitted/`completed`) alongside the UI.
4. Demo mode is the production boundary for verification. Do not mock React.

**Where it goes (survives cleanup):**

`.cursor/skills/verify-owens-game-tracker/artifacts/<run-id>/`

Required per run:

- `proof.json` — feature id, url, each step's action, route, store counts, screenshot paths
- One PNG per step (`01-…png` …) showing the app title/eyebrow or `h1` so the identity is visible
- Optional: dump of `localStorage` scores array (ids + totals + status), not the whole photo data-URLs

Cleanup must not touch this directory.

## Cleanup

```bash
.cursor/skills/verify-owens-game-tracker/scripts/cleanup.sh
```

Kills the pid tree in `.run/instance.json` (children first), removes instance state, leaves `artifacts/` in place. Never `pkill vite` / `pkill node`. If the port is still held by a process that is **not** in that tree, refuse and report the pid — do not kill strangers.

Playwright user-data dirs under `.run/chrome-*` are scratch; evidence is only `artifacts/`.

## Helpers

All executable. Run from repo root. `scripts/common.sh` is sourced, not invoked.

| Helper | Invocation |
| --- | --- |
| Launch | `.cursor/skills/verify-owens-game-tracker/scripts/launch.sh` |
| Doctor | `.cursor/skills/verify-owens-game-tracker/scripts/doctor.sh` |
| Live doctor | `node .cursor/skills/verify-owens-game-tracker/scripts/drive.mjs doctor --url http://127.0.0.1:5173/` |
| Drive score-a-game | `node .cursor/skills/verify-owens-game-tracker/scripts/drive.mjs --feature score-a-game --url http://127.0.0.1:5173/ --out .cursor/skills/verify-owens-game-tracker/artifacts/<run-id>` |
| Cleanup | `.cursor/skills/verify-owens-game-tracker/scripts/cleanup.sh` |

First helper install: `npm install --prefix .cursor/skills/verify-owens-game-tracker/scripts`. Playwright uses **system Google Chrome** (`channel: "chrome"`); do not download Chromium unless Chrome is missing.

## Feature map

Index: [`features/README.md`](features/README.md). Cover the entry the change touched. A proof that only opens `/` is incomplete when the map lists score submit, Log, or Analytics.

Upkeep: `/maintain-verification-skill` when the UI drifts.
