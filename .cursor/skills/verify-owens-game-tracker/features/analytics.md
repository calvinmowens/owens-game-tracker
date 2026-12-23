# Analytics

Analytics compares two players over completed games: total played, wins / win rate / streaks, wins over time, head to head, score trend (z-scores), and per-component stats when a single game is filtered. Drafts are excluded.

## Sub-features

- `analytics-empty` shows Total games played `0` with no completed scores (filters still render).
- `analytics-total` counts completed games in the current Date range + Game filters.
- `analytics-players` defaults Player A = Jenna, Player B = Calvin.
- `analytics-h2h` Head to head section after at least one completed play.
- `analytics-trend` Score trend region; present even when empty.
- `analytics-components` Score by component appears **only** when Game is a single title.

## How to get to it (user POV)

- Choose the `Analytics` tab (chart icon) in the bottom nav.

## Driving it with Playwright

Preconditions:

- Doctor passed.
- Empty vs populated: use a fresh profile, then after score-a-game submit (do not seed scores out of band).

- **Open.** `page.getByRole("link", { name: "Analytics" }).click()`. `h1` Analytics. Eyebrow app name.
- **Filters.** Same Date range / Game controls as Log, plus `Player A` and `Player B` selects listing Jenna and Calvin.
- **Empty total.** Region `aria-label="Total games played"` value `0`. Subcopy `Completed games in the current filters`. Stat cards still show Wins `0`.
- **After one Jaipur (Jenna 134, Calvin 74).** Total games played `1`. Jenna Wins `1`, win rate `100%`. Calvin Wins `0`. Head to head copy includes `1 games` and `Jenna 1 – 0 Calvin` (wording from the screen). Screenshot `07-analytics-after-submit.png`.
- **Single-game filter.** Set Game to Jaipur. `h2` `Score by component` appears with Round 1–4 rows. Set Game back to `All games` — that `h2` disappears.
- **Proof.** Screenshot of the hero + both stat cards with app identity visible. Record the hero number in `proof.json`.

## Gotchas

- Drafts never increment Total games played. If you entered scores but did not Submit, Analytics stays at 0 — that is correct, not a skip.
- Score trend uses z-scores, not raw totals. Do not assert axis ticks equal 134.
- `Score by component` missing on All games is required behavior. Do not fail the All-games view for that.
- Player A/B ids are Convex/local ids, not names, in the DOM value. Select by visible option text `Jenna` / `Calvin`.
- Charts are Recharts SVG. Prefer the numeric hero and `dt`/`dd` stat grid over pixel-peeping lines.
