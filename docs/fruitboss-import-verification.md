# Fruit Boss historical import verification

## Ordering

- **Scores file** (`fruitboss_scores.rtf`): **oldest at top** (user-confirmed).
- **Dates file** (`dates3_filtered.txt`): **newest at top** (observed: first `24 Nov, 15:53`, last `24 Dec 2025, 15:49`). One timestamp **per round**, not per game.
- **Pairing**: reverse dates → oldest-first. Game *n* consumes its actual round count as a contiguous segment. `playedAt` = first date of that segment.
- **Layout**: `fruit-boss`.

## Counts & flags

- Scored games: **12**
- Dates: **50**
- Scored rounds (segment sizes): **46**
- Pairing reconciles: **no**
- **DRIFT** of **4** (dates − rounds). Games are dated from the oldest timestamps by round count; leftover timestamps are unassigned.

- ⚠ Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list, then segments by round count.
- ⚠ Game 12 is incomplete (Jenna 2 rounds, Calvin 2; expected 4).
- ⚠ DATE/ROUND DRIFT: 50 dates vs 46 scored rounds (12 games). Difference 4.
- ⚠ 4 leftover dates after assigning every game's rounds (oldest-first cursor at 46). Unassigned (newest) timestamps listed below.

## Component mapping

- Typical line `61 + 89 + 59 + 76 = 285` → **Round 1–4** = the four addends. The `=` total is ignored; app sums the rounds.
- Incomplete trailing `+` (missing later rounds) is kept and flagged; missing rounds are omitted (not stored as 0).

## Game → date segments

| # | Rounds | Date index | Start | End | Spans days | Notes |
|---:|---:|---:|---|---|---|---|
| 1 | 4 | 0 | 24 Dec 2025, 15:49 | 25 Dec 2025, 16:30 | yes |  |
| 2 | 4 | 4 | 25 Dec 2025, 16:43 | 27 Dec 2025, 18:54 | yes |  |
| 3 | 4 | 8 | 27 Dec 2025, 19:43 | 30 Dec 2025, 11:10 | yes |  |
| 4 | 4 | 12 | 30 Dec 2025, 11:21 | 5 Jan, 19:44 | yes |  |
| 5 | 4 | 16 | 10 Jan, 14:42 | 31 Jan, 16:46 | yes |  |
| 6 | 4 | 20 | 31 Jan, 16:59 | 14 Feb, 16:29 | yes |  |
| 7 | 4 | 24 | 14 Feb, 16:41 | 6 Mar, 15:56 | yes |  |
| 8 | 4 | 28 | 6 Mar, 16:08 | 16 Mar, 20:59 | yes |  |
| 9 | 4 | 32 | 16 Mar, 21:11 | 19 Apr, 16:30 | yes |  |
| 10 | 4 | 36 | 19 Apr, 16:39 | 27 Jun, 18:43 | yes |  |
| 11 | 4 | 40 | 11 Jul, 20:21 | 6 Nov, 22:06 | yes |  |
| 12 | 2 | 44 | 7 Nov, 11:10 | 7 Nov, 11:25 |  |  |

## Leftover dates (4, unassigned)

- 7 Nov, 11:50
- 24 Nov, 15:30
- 24 Nov, 15:43
- 24 Nov, 15:53

## Scores table

| # | playedAt (segment start) | Jenna R1–R4 | Jenna Σ / file | Calvin R1–R4 | Calvin Σ / file | Notes |
|---:|---|---|---|---|---|---|
| 1 | 24 Dec 2025, 15:49 | 61 · 89 · 59 · 76 | 285 = 285 | 48 · 71 · 42 · 28 | 189 = 189 | spans days |
| 2 | 25 Dec 2025, 16:43 | 37 · 55 · 74 · 76 | 242 = 242 | 58 · 82 · 48 · 90 | 278 = 278 | spans days |
| 3 | 27 Dec 2025, 19:43 | 88 · 75 · 65 · 71 | 299 = 299 | 51 · 64 · 34 · 63 | 212 = 212 | spans days |
| 4 | 30 Dec 2025, 11:21 | 68 · 42 · 37 · 57 | 204 = 204 | 61 · 80 · 78 · 72 | 291 = 291 | spans days |
| 5 | 10 Jan, 14:42 | 60 · 83 · 90 · 57 | 290 = 290 | 32 · 76 · 62 · 80 | 250 = 250 | spans days |
| 6 | 31 Jan, 16:59 | 76 · 79 · 41 · 59 | 255 = 255 | 52 · 53 · 100 · 68 | 273 = 273 | spans days |
| 7 | 14 Feb, 16:41 | 79 · 75 · 58 · 85 | 297 = 297 | 36 · 64 · 53 · 64 | 217 = 217 | spans days |
| 8 | 6 Mar, 16:08 | 83 · 95 · 44 · 56 | 278 = 278 | 58 · 76 · 67 · 92 | 293 = 293 | spans days |
| 9 | 16 Mar, 21:11 | 81 · 86 · 66 · 49 | 282 = 282 | 71 · 52 · 41 · 89 | 253 = 253 | spans days |
| 10 | 19 Apr, 16:39 | 97 · 35 · 64 · 100 | 296 = 296 | 60 · 64 · 65 · 67 | 256 = 256 | spans days |
| 11 | 11 Jul, 20:21 | 80 · 42 · 68 · 65 | 255 = 255 | 60 · 93 · 54 · 60 | 267 = 267 | spans days |
| 12 | 7 Nov, 11:10 | 61 · 82 · — · — | 143 | 95 · 71 · — · — | 166 | incomplete rounds |

## Incomplete / odd rounds

| Game # | Player | Round | Raw | Mapping |
|---:|---|---:|---:|---|
| 12 | both | 2/2 | plus-chain | expected 4 rounds each |

## Import readiness

Not a clean reconcile: **50 dates vs 46 rounds**. All 12 games are dated from the oldest 46 timestamps; **4 newest dates are leftover**. Confirm whether those leftover timestamps are extra games not in this RTF (safe to ignore) or extra round stamps that should be absorbed into some games before import.

Generated JSON: `scripts/historical/fruit-boss.json`.
