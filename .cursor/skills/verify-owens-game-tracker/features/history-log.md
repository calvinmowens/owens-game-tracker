# History log

Log lists completed plays (newest first), with date, per-player totals, winner styling, filters, edit, and delete. Drafts do not belong here; they live on In progress.

## Sub-features

- `log-empty` shows `No completed scores yet. Start a game from the Games tab.` when there are no completed rows.
- `log-list` shows game name, ET play date, totals, winner.
- `log-filters` Date range + Game; empty filter state `No scores match these filters.`
- `log-edit` opens `/history/:scoreId/edit` via `aria-label="Edit"`.
- `log-delete` asks `Delete?` `Yes` / `No` on the card (not ConfirmDialog).
- `log-load-more` appears after 40 visible rows.

## How to get to it (user POV)

- Choose the `Log` tab (menu icon) in the bottom nav.
- After Submit score, the app navigates here automatically.

## Driving it with Playwright

Preconditions:

- Doctor passed.
- For list/edit/delete: at least one completed score (run score-a-game first in this profile, or fail — do not insert rows via localStorage).

- **Empty.** Fresh profile, choose Log. Run `page.getByRole("heading", { name: "Log", level: 1 })`. Lede includes `No completed scores yet.`
- **After submit.** Complete Jaipur (see score-a-game). Log shows a card with `Jaipur` and totals `134` / `74`. Screenshot `06-log-completed.png`.
- **Filters.** `getByLabel("Date range")` options include `All time`, `Last 7 days`, `Last 30 days`, `Last 90 days`, `Last 6 months`, `Last year`. `getByLabel("Game")` includes `All games` and `Jaipur`. Set Game to a title with no plays → `No scores match these filters.`
- **Edit.** Choose `aria-label="Edit"`. `h1` is `Edit Jaipur`. Submit control is `Save changes` (not Submit score). Back link is `Log`.
- **Delete.** On the card, choose `Delete`. Inline `Delete?` `Yes` / `No`. Yes removes the card; Log empty lede returns if it was the only play. `localStorage` scores length decreases.
- **Proof.** Screenshot of the populated card plus store dump showing the completed row absent after delete (if delete ran).

## Gotchas

- Drafts are excluded (`includeDrafts: false`). A play that was never submitted will not appear; look at In progress.
- Completed-row delete is inline Yes/No, **not** the `Delete in-progress {game}?` alertdialog.
- Dates use `formatHistoryDate` in America/New_York. Do not compare to UTC `YYYY-MM-DD` from the date input without converting.
- `Load more` only after 40 rows. Do not fail a small household log for a missing Load more button.
- Winner totals render as `{score} W` (e.g. `134 W`) in green on the card. When a tied total was decided by a tiebreaker, the card also shows `Tiebreaker: {component}`. `getByText("Jaipur")` also matches the hidden `<option>` in the Game filter — scope to `.history-card`.
