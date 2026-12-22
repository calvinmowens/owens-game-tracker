---
name: verify-live-score-cells
description: >-
  Formally check that concurrent per-cell live scoring cannot clobber a
  different player/component cell or drift winnerIds. Use when changing
  convex/scores.ts setComponentScore, setInstantVictory, or setPlayers;
  src/data/localStore.ts setScoreComponent / setScoreInstantVictory /
  setScorePlayers; ConvexDataProvider or DataProvider wrappers for those
  writes; NewScoreScreen, EditScoreScreen, or useLiveScoreCells cell
  writes; convex/winners.ts computeWinnerIds; src/lib/scoring.ts
  computeWinners; or formal/live-score-cells/.
---

# Verify live score cells

One in-progress `scores` row is edited from more than one device (or more than one field) at a time. Cell writes go through `setComponentScore`, not a whole-document `update`.

**Property:** A committed `setComponentScore` on one `(playerId, component)` is still the stored value of that cell after any later committed `setComponentScore` on a *different* cell, `setInstantVictory`, or `setPlayers` that keeps that player.

**Harm:** During a live game, a cell the other device (or the other field) just saved silently reverts to 0, and `winnerIds` may follow the clobbered totals.

If the check is TLA+, read every TLC result with pstack `/statechart`. It shows each invariant violation as its shortest path in plain words, and draws how the system moves when the check passes.

## Does this change touch verified code?

Yes if the diff includes any of:

| Path | Functions |
|------|-----------|
| `convex/scores.ts` | `setComponentScore`, `setInstantVictory`, `setPlayers` |
| `src/data/localStore.ts` | `setScoreComponent`, `setScoreInstantVictory`, `setScorePlayers` |
| `src/data/ConvexDataProvider.tsx` | `setScoreComponent` / `setScoreInstantVictory` / `setScorePlayers` wrappers |
| `src/data/DataProvider.tsx` | those same `DataApi` methods |
| `src/hooks/useLiveScoreCells.ts` | `setComponent` → `setScoreComponent` |
| `src/screens/NewScoreScreen.tsx`, `src/screens/EditScoreScreen.tsx` | live cell / roster / instant writes |
| `convex/winners.ts` `computeWinnerIds`, `src/lib/scoring.ts` `computeWinners` | stored `winnerIds` |
| `formal/live-score-cells/` | the spec or runner |

No: presence heartbeats, `setPlayedAt`, `setStatus`, `create` / `update` / `remove` of whole scores, historical `importKey`, UI chrome, analytics.

If it touches verified code, run the check before you hand off. Do not move the sync commit until the spec still describes the code.

## Run

From the repo root (Java 21+ on `PATH`; first run downloads pinned `tla2tools.jar` v1.8.0):

```bash
npm run verify:live-score-cells
```

That is the only command. It (1) checks the TypeScript still does latest-document read-modify-write of one cell, (2) model-checks the current-code spec, (3) model-checks the broken stale-snapshot spec and **requires** `CellMatchesLastWrite` to fail there, (4) runs the `localApi` correspondence tests.

Pinned tool: **TLC via `tla2tools.jar` v1.8.0** (sha1 `1c51072ec63f25eeb1fc23c2b069f960c8f5b225`). Why TLA+: this is event order on one Convex document, not a numeric/overflow property of a single function. There is no Convex-mutation verifier in-tree. Unit tests only apply sequential writes; they cannot see two client snapshots of `entries[]` land as `scores.update`.

## Bounds and assumptions

The spec `formal/live-score-cells/LiveScoreCells.tla` is one `scores` row, two players (`calvin`, `jenna`), two components (`C0`, `C1` standing for `game.components[0]` and `[1]`), `winnerRule = "highest"`.

Each of these mutations fires at most once, in any order:

- `SetCalvinC0` — `setComponentScore(calvin, C0, 5)`
- `SetJennaC1` — `setComponentScore(jenna, C1, 7)`
- `SetInstantVictoryCalvin` — `setInstantVictory(calvin, "Military")` (clears the other player)
- `SetPlayersDropJenna` — `setPlayers([calvin])` (remaining player keeps cells)

Convex OCC is modeled by making each mutation one atomic `Next` step that re-reads the latest row (`StaleClientSnapshot = FALSE`). Deadlock checking is off: states where every mutation has fired (or is disabled because a player left the roster) are valid ends.

Ghost variable `lastWrite` records the last `setComponentScore` per cell so the invariant can name “what was committed” without treating 0 as special.

## How to tell a real bug from a modeling error

A **real bug** is a sequence that can happen in this repo’s functions:

1. Two clients hold the same `scores` document (zeros).
2. Client A calls `setScoreComponent` for Calvin / `components[0]` = 5.
3. Client B calls `setScoreComponent` for Jenna / `components[1]` = 7 — or, in the broken variant, `updateScore` with B’s full `entries[]` cloned before A’s write.
4. After both return, Calvin’s cell is 0 (or Jenna’s is 0). Stored `winnerIds` match the clobbered row, not the cells people entered.

Replay that against `localApi` (see `formal/live-score-cells/correspondence.test.ts`) or by reading `setComponentScore`: it must `ctx.db.get` the row, `map` `score.entries`, leave other players’ entries unchanged, and spread `entry.componentScores` when writing `[args.component]: value`.

A **modeling error** is a step the code cannot take: a torn mutation (Convex retries the whole handler), a write that does not go through these mutations, `winnerRule: "lowest"`, more than two components in the sum, or treating `scores.update` as the live path when the screens call `setScoreComponent`. If TLC complains about a state whose action is not one of the four mutations above, fix the spec, not the property.

The current-code cfg must pass. The broken cfg (`StaleClientSnapshot = TRUE`, whole-document write from the Init snapshot) must violate `CellMatchesLastWrite`. If the broken run ever *passes*, the property can no longer fail — stop and fix the spec.

## What a failure looks like (code’s words)

Broken variant, shortest path:

1. `setComponentScore` (or `update` of a client `entries[]`) writes Calvin / C0 = 5 onto a zeros snapshot.
2. The same kind of write for Jenna / C1 = 7 onto a zeros snapshot replaces the document.
3. Calvin / C0 is 0. `lastWrite` still says 5. `CellMatchesLastWrite` fails.

## After an intended change

1. Change the spec so each action still matches one indivisible mutation in the new code (same names, same read-then-patch).
2. Keep `CellMatchesLastWrite` unless product intent changed (cite the test, comment, or commit that says live scoring may now clobber cells).
3. Run `npm run verify:live-score-cells`. Confirm the broken cfg still violates.
4. Update the coverage table and **then** move `sync commit` to the commit you just checked. Do not move it if the check is blocked or you only edited product code.

## Coverage

| Check | Code | Invariants |
|-------|------|------------|
| `LiveScoreCells.cfg` | `setComponentScore`, `setInstantVictory`, `setPlayers` as latest-document RMW | `CellMatchesLastWrite`, `WinnersMatch`, `InstantAtMostOne`, `TypeOK` |
| `LiveScoreCellsBroken.cfg` | `scores.update` of an Init `entries[]` snapshot | must violate `CellMatchesLastWrite` |
| source shape in `run.mjs` | `convex/scores.ts` `setComponentScore` / `setInstantVictory` / `setPlayers`; `localStore.setScoreComponent` | still `get` + one-cell patch, not `args.entries` |
| `correspondence.test.ts` | `localApi.setScoreComponent`, `setScorePlayers`, `setScoreInstantVictory`, `updateScore` | both cells survive on RMW; stale `updateScore` drops Calvin’s 5 |

**sync commit:** `0feffa822418708050803b53d94c1e3362b2cba0`

Move that hash only after this verification still describes the code at the new commit.

## Out of scope

- New-game deferred create (`ensurePersistedDraft` / `shouldPersistNewGameDraft`) before a row exists
- Debounce / in-flight `CellAutosaveController` retries
- Same-cell last-write-wins races (allowed)
- `winnerRule: "lowest"`, more than two components, more than two players
- `importKey` uniqueness, `setPlayedAt`, `setStatus`, presence, historical import
- Client hydrate wiping a focused field (`useLiveScoreCells` score-id switch)
