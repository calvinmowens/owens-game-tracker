# Jaipur historical import verification

## Ordering

- **Scores file** (`jaipur_scores.rtf`): **oldest at top** (user-confirmed).
- **Dates file** (`dates4_filtered.txt`): **newest at top** (observed: first `4 Oct, 18:01`, last `29 Aug, 20:19`). One timestamp **per round**, not per game.
- **Pairing**: reverse dates → oldest-first. Game *n* consumes its actual round count as a contiguous segment. `playedAt` = first date of that segment.
- **Layout**: `plus-chain`.

## Counts & flags

- Scored games: **4**
- Dates: **17**
- Scored rounds (segment sizes): **15**
- Pairing reconciles: **no**
- **DRIFT** of **2** (dates − rounds). Games are dated from the oldest timestamps by round count; leftover timestamps are unassigned.

- ⚠ Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list, then segments by round count.
- ⚠ Dates file has no years; inferred calendar year 2026 (oldest-first rollover still applies).
- ⚠ Capping plus-chain games at 4 rounds (extra addends flagged, not stored). Date segments use 4 timestamps per game.
- ⚠ Game 1 is incomplete (Jenna 3 rounds, Calvin 3; expected 4).
- ⚠ DATE/ROUND DRIFT: 17 dates vs 15 scored rounds (4 games). Difference 2.
- ⚠ 2 leftover dates after assigning every game's rounds (oldest-first cursor at 15). Unassigned (newest) timestamps listed below.

## Component mapping

- Plus-chain line → **Round 1–4**. Extra addends are flagged and not stored. The `=` total is ignored.
- Incomplete trailing `+` (missing later rounds) is kept and flagged; missing rounds are omitted (not stored as 0).

## Game → date segments

| # | Rounds | Date index | Start | End | Spans days | Notes |
|---:|---:|---:|---|---|---|---|
| 1 | 3 | 0 | 29 Aug, 20:19 | 29 Aug, 20:37 |  |  |
| 2 | 4 | 3 | 29 Aug, 20:46 | 11 Sept, 22:19 | yes |  |
| 3 | 4 | 7 | 11 Sept, 22:26 | 11 Sept, 22:52 |  |  |
| 4 | 4 | 11 | 12 Sept, 12:02 | 4 Oct, 17:46 | yes |  |

## Leftover dates (2, unassigned)

- 4 Oct, 17:54
- 4 Oct, 18:01

## Scores table

| # | playedAt (segment start) | Jenna rounds | Jenna Σ / file | Calvin rounds | Calvin Σ / file | Notes |
|---:|---|---|---|---|---|---|
| 1 | 29 Aug, 20:19 | 78 · 83 · 75 · — | 236 = 236 | 69 · 83 · 69 · — | 221 = 221 | incomplete rounds |
| 2 | 29 Aug, 20:46 | 80 · 66 · 60 · 77 | 283 = 283 | 72 · 79 · 74 · 80 | 305 = 305 | spans days |
| 3 | 11 Sept, 22:26 | 68 · 87 · 87 · 85 | 327 = 327 | 72 · 63 · 79 · 71 | 285 = 285 |  |
| 4 | 12 Sept, 12:02 | 67 · 73 · 85 · 85 | 310 = 310 | 83 · 77 · 85 · 66 | 311 = 311 | spans days |

## Incomplete / odd rounds

| Game # | Player | Round | Raw | Mapping |
|---:|---|---:|---:|---|
| 1 | both | 3/3 | plus-chain | expected 4 rounds each |

## Import readiness

Not a clean reconcile: **17 dates vs 15 rounds**. All 4 games are dated from the oldest 15 timestamps; **2 newest dates are leftover**. Confirm whether those leftover timestamps are extra games not in this RTF (safe to ignore) or extra round stamps that should be absorbed into some games before import.

Generated JSON: `scripts/historical/jaipur.json`.
