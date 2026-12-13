# Hand & Foot historical import verification

## Ordering

- **Scores file** (`handandfoot1_scores.rtf`): **oldest at top** (user-confirmed).
- **Dates file** (`dates_filtered.txt`): **newest at top** (observed: first `10 Nov, 21:46`, last `5 Dec 2025, 16:12`). One timestamp **per round**, not per game.
- **Pairing**: reverse dates → oldest-first. Game *n* consumes its actual round count as a contiguous segment. `playedAt` = first date of that segment.

## Counts & flags

- Scored games: **7**
- Dates: **27**
- Scored rounds (segment sizes): **25**
- Pairing reconciles: **no**
- **DRIFT** of **2** (dates − rounds). Each of the 7 games still received a 4-date segment from the oldest dates; leftover timestamps are unassigned.

- ⚠ Dates file is newest-first (top = most recent). Scores file is oldest-first (top = oldest). Pairing reverses the dates list, then segments by round count.
- ⚠ Game 4 Jenna total mismatch: computed 8465 vs file 9465.
- ⚠ DATE/ROUND DRIFT: 27 dates vs 25 scored rounds (7 games). Difference 2.
- ⚠ 2 leftover dates after assigning every game's rounds (oldest-first cursor at 25). Unassigned (newest) timestamps listed below.

## Component mapping

- Typical line `900 + 500 | 1,400` → **Books & Bonus Points = 900**, **Card Points = 500** (pipe total ignored; app recalculates).
- Single number (※) with no `+`: **Books & Bonus Points = 0**, **Card Points = that number** (including negatives). Confirmed by user.
- Line 5 / final total per player is ignored.

## Game → date segments

| # | Rounds | Date index | Start | End | Spans days | Notes |
|---:|---:|---:|---|---|---|---|
| 1 | 4 | 0 | 5 Dec 2025, 16:12 | 6 Dec 2025, 16:52 | yes |  |
| 2 | 4 | 4 | 6 Dec 2025, 17:15 | 11 Dec 2025, 23:45 | yes |  |
| 3 | 4 | 8 | 8 Jan, 19:00 | 19 Apr, 15:53 | yes |  |
| 4 | 4 | 12 | 19 Apr, 16:12 | 27 Jun, 17:44 | yes |  |
| 5 | 4 | 16 | 27 Jun, 17:51 | 12 Sept, 17:33 | yes |  |
| 6 | 4 | 20 | 12 Sept, 17:58 | 13 Oct, 11:37 | yes |  |
| 7 | 1 | 24 | 10 Nov, 21:21 | 10 Nov, 21:21 |  |  |

## Leftover dates (2, unassigned)

- 10 Nov, 21:35
- 10 Nov, 21:46

## Scores table

| # | playedAt (segment start) | Jenna R1–R4 (books+cards) | Jenna Σ / file | Calvin R1–R4 | Calvin Σ / file | Notes |
|---:|---|---|---|---|---|---|
| 1 | 5 Dec 2025, 16:12 | 2400+550 · 1500+675 · 2700+840 · 3300+870 | 12835 = 12835 | 1100+455 · 1800+585 · 3000+910 · 3000+890 | 11740 = 11740 | spans days |
| 2 | 6 Dec 2025, 17:15 | 2200+655 · 1500+650 · 2300+730 · 1500+710 | 10245 = 10245 | 600+635 · 800+400 · 2000+585 · 1600+620 | 7240 = 7240 | ; spans days |
| 3 | 8 Jan, 19:00 | 2600+655 · 900+555 · 1100+550 · 1400+710 | 8470 = 8470 | 2600+960 · 600+315 · 1300+595 · 1700+545 | 8615 = 8615 | ; spans days |
| 4 | 19 Apr, 16:12 | 1500+495 · 2100+610 · 1200+525 · 1500+535 | 8465 ≠ 9465 | 1100+475 · 1400+550 · 500+420 · 900+610 | 5955 = 5955 | ; spans days |
| 5 | 27 Jun, 17:51 | 1400+475 · 2200+695 · 2700+835 · 1200+625 | 10130 = 10130 | 160※ · 2200+720 · 2200+480 · 800+510 | 7070 = 7070 | ; has ※ singles; spans days |
| 6 | 12 Sept, 17:58 | 1800+840 · 1800+455 · 1200+555 · 1900+710 | 9260 = 9260 | 2000+620 · 1300+530 · 1000+530 · 1600+560 | 8140 = 8140 | ; spans days |
| 7 | 10 Nov, 21:21 | 1100+490 · — · — · — | 1590 | 1200+540 · — · — · — | 1740 |  |

## Single-number rounds (※) — Card Points only

| Game # | Player | Round | Raw | Mapping |
|---:|---|---:|---:|---|
| 5 | Calvin | 1 | 160 | Books 0, Card Points 160 |

## Import readiness

Not a clean reconcile: **27 dates vs 25 rounds**. The 83 games are dated from the oldest 25 timestamps; **2 newest dates are leftover**. Confirm whether those leftover timestamps are extra games not in this RTF (safe to ignore) or extra round stamps that should be absorbed into some games before import.

Generated JSON: `scripts/historical/hand-and-foot-2.json`.
