# Jaipur historical import verification

## Ordering

- **Scores file** (`jaipur_scores.rtf`): **oldest at top** (user-confirmed).
- **Dates file** (`dates4_filtered.txt`): **newest at top** (observed: first `4 Oct, 18:01`, last `29 Aug, 20:19`). One timestamp **per round**, not per game.
- **Pairing**: reverse dates → oldest-first. Game *n* consumes its actual round count as a contiguous segment. `playedAt` = first date of that segment.
- **Layout**: `plus-chain`.

## Counts & flags

- Scored games: **4**
- Dates: **17**
- Scored rounds (segment sizes): **12**
- Pairing reconciles: **no**
- **DRIFT** of **5** (dates − rounds). Games are dated from the oldest timestamps by round count; leftover timestamps are unassigned.

- ⚠ Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list, then segments by round count.
- ⚠ Dates file has no years; inferred calendar year 2026 (oldest-first rollover still applies).
- ⚠ Capping plus-chain games at 3 rounds (extra addends flagged, not stored). Date segments use 3 timestamps per game.
- ⚠ Game 2 extra addend(s) beyond Round 3: 77.
- ⚠ Game 2 extra addend(s) beyond Round 3: 80.
- ⚠ Game 2 Jenna total mismatch: computed 206 vs file 283.
- ⚠ Game 2 Calvin total mismatch: computed 225 vs file 305.
- ⚠ Game 3 extra addend(s) beyond Round 3: 85.
- ⚠ Game 3 extra addend(s) beyond Round 3: 71.
- ⚠ Game 3 Jenna total mismatch: computed 242 vs file 327.
- ⚠ Game 3 Calvin total mismatch: computed 214 vs file 285.
- ⚠ Game 4 extra addend(s) beyond Round 3: 85.
- ⚠ Game 4 extra addend(s) beyond Round 3: 66.
- ⚠ Game 4 Jenna total mismatch: computed 225 vs file 310.
- ⚠ Game 4 Calvin total mismatch: computed 245 vs file 311.
- ⚠ DATE/ROUND DRIFT: 17 dates vs 12 scored rounds (4 games). Difference 5.
- ⚠ 5 leftover dates after assigning every game's rounds (oldest-first cursor at 12). Unassigned (newest) timestamps listed below.

## Component mapping

- Plus-chain line → **Round 1–3**. Extra addends are flagged and not stored. The `=` total is ignored.
- Incomplete trailing `+` (missing later rounds) is kept and flagged; missing rounds are omitted (not stored as 0).

## Game → date segments

| # | Rounds | Date index | Start | End | Spans days | Notes |
|---:|---:|---:|---|---|---|---|
| 1 | 3 | 0 | 29 Aug, 20:19 | 29 Aug, 20:37 |  |  |
| 2 | 3 | 3 | 29 Aug, 20:46 | 8 Sept, 21:13 | yes |  |
| 3 | 3 | 6 | 11 Sept, 22:19 | 11 Sept, 22:37 |  |  |
| 4 | 3 | 9 | 11 Sept, 22:45 | 12 Sept, 12:02 | yes |  |

## Leftover dates (5, unassigned)

- 12 Sept, 12:16
- 12 Sept, 12:26
- 4 Oct, 17:46
- 4 Oct, 17:54
- 4 Oct, 18:01

## Scores table

| # | playedAt (segment start) | Jenna rounds | Jenna Σ / file | Calvin rounds | Calvin Σ / file | Notes |
|---:|---|---|---|---|---|---|
| 1 | 29 Aug, 20:19 | 78 · 83 · 75 · — | 236 = 236 | 69 · 83 · 69 · — | 221 = 221 |  |
| 2 | 29 Aug, 20:46 | 80 · 66 · 60 · 77 | 206 ≠ 283 | 72 · 79 · 74 · 80 | 225 ≠ 305 | spans days; extra addend(s) |
| 3 | 11 Sept, 22:19 | 68 · 87 · 87 · 85 | 242 ≠ 327 | 72 · 63 · 79 · 71 | 214 ≠ 285 | extra addend(s) |
| 4 | 11 Sept, 22:45 | 67 · 73 · 85 · 85 | 225 ≠ 310 | 83 · 77 · 85 · 66 | 245 ≠ 311 | spans days; extra addend(s) |

## Incomplete / odd rounds

| Game # | Player | Round | Raw | Mapping |
|---:|---|---:|---:|---|
| 2 | Jenna | extra | 77 | not stored (cap 3) |
| 2 | Calvin | extra | 80 | not stored (cap 3) |
| 3 | Jenna | extra | 85 | not stored (cap 3) |
| 3 | Calvin | extra | 71 | not stored (cap 3) |
| 4 | Jenna | extra | 85 | not stored (cap 3) |
| 4 | Calvin | extra | 66 | not stored (cap 3) |

## Import readiness

Not a clean reconcile: **17 dates vs 12 rounds**. All 4 games are dated from the oldest 12 timestamps; **5 newest dates are leftover**. Confirm whether those leftover timestamps are extra games not in this RTF (safe to ignore) or extra round stamps that should be absorbed into some games before import.

Generated JSON: `scripts/historical/jaipur.json`.
