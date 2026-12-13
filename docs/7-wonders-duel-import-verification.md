# 7 Wonders Duel historical import verification

## Source

- 12 photographed paper score cards, transcribed (every column checked against the printed total).
- **No dates file.** `playedAt` is the date printed on the card at **19:00**. A second game on the same day is **19:30** so History order matches play order.
- Component mapping is **by meaning**, not seed-array order: card row 5 is wonders, row 6 is progress tokens (seed lists progress tokens before wonders).

## Counts & flags

- Games: **12**
- Date pairing: **card dates** (reconciles)

- ⚠ Game 8: Calvin Military victory (instant) despite fewer points.

## Scores

| # | Date | Jenna Σ | Calvin Σ | Green box | Imported winner | Notes |
|---:|---|---:|---:|---|---|---|
| 1 | 2026-11-29 19:00 | 85 | 43 | Jenna | Jenna (points) |  |
| 2 | 2026-11-30 19:00 | 55 | 68 | Calvin | Calvin (points) |  |
| 3 | 2026-11-30 19:30 | 74 | 58 | Jenna | Jenna (points) | second card dated 11/30, played after game 2 |
| 4 | 2026-12-04 19:00 | 72 | 44 | Jenna | Jenna (points) |  |
| 5 | 2026-12-05 19:00 | 78 | 64 | Jenna | Jenna (points) |  |
| 6 | 2026-12-06 19:00 | 79 | 59 | Jenna | Jenna (points) |  |
| 7 | 2026-12-08 19:00 | 71 | 86 | Calvin | Calvin (points) |  |
| 8 | 2026-12-10 19:00 | 82 | 51 | Jenna | Calvin (military instant) | Handwritten note on card: 'C wins second to last card with military' (Calvin won by military supremacy despite fewer points) Imported as Calvin Military victory (instant). |
| 9 | 2026-12-10 19:30 | 68 | 65 | Jenna | Jenna (points) | second card dated 12/10, played after game 8; photo was rotated |
| 10 | 2026-12-11 19:00 | 60 | 74 | Calvin | Calvin (points) | photo was rotated |
| 11 | 2026-12-12 19:00 | 71 | 77 | Calvin | Calvin (points) |  |
| 12 | 2026-12-12 19:30 | 65 | 73 | Calvin | Calvin (points) | second card dated 12/12, played after game 11 |

## Import readiness

All 12 computed totals match the cards. Game 8 is stored as Calvin **Military victory**. Ready to import (`pairingReconciles: true`).

Generated JSON: `scripts/historical/7-wonders-duel.json`.
