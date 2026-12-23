# Score a game

Score a game is the core household flow: pick a catalog title, enter per-player component scores, autosave an in-progress draft after the first meaningful input, submit a completed play to Log, or delete the draft.

## Sub-features

- `score-open` opens `/log/:gameId` with Jenna and Calvin selected and Submit disabled.
- `score-deferred-draft` does **not** write a score row if the user leaves without a score field, instant victory, or date change.
- `score-first-input` creates the in-progress draft and shows `Saved` / `Saving...`.
- `score-components` updates each player `Total: N` from labeled fields (Jaipur `Round 1`–`Round 4`).
- `score-submit` marks the draft completed and navigates to Log.
- `score-resume-tab` resumes from In progress (`h1` `Resume {game}`).
- `score-delete-draft` confirms with `Delete in-progress {game}?` and returns to Games or In progress.

## How to get to it (user POV)

- Games tab → tap a title (or Resume game / Start new game anyway).
- In progress tab → tap a draft row.
- Log tab → Edit on a completed play (`h1` `Edit {game}`, submit `Save changes`).

## Driving it with Playwright

Preconditions:

- Doctor live check passed.
- Fresh profile (zero scores) unless resuming.
- Drive **Jaipur** (four round fields, two players, no instant-victory checkboxes).

- **Open new score.** From Games, choose Jaipur. `h1` is `Jaipur`. Back link `Games`. `getByRole("button", { name: "Submit score" })` is **disabled**.
- **Players.** Chips `Jenna` and `Calvin` are selected (`chip is-on`). Legend `Players`.
- **No phantom draft.** Open Jaipur, immediately choose Games. In progress still reads `No games in progress.` `localStorage` `scores` length stays 0.
- **Enter Round 1.** Scope `section.score-block` by `getByRole("button", { name: /Jenna, Total:/ })`. Type into `getByRole("textbox", { name: "Round 1 Make negative" })` with `pressSequentially("87")` (do not use `fill()`). Same for Calvin `41`. Jenna toggle becomes `Jenna, Total: 87`. Status line `Saved` appears. Submit **enables**. `scores.length` is 1 with `status: "in_progress"`.
- **In progress.** Choose nav `In progress`. A Jaipur row is listed. Screenshot `04-in-progress-draft.png`.
- **Resume and finish.** Tap the Jaipur row. `h1` is `Resume Jaipur`. Fill Round 2–4 so totals are Jenna **134** and Calvin **74**.
- **Submit.** Choose `Submit score`. URL is `/history`. `h1` Log. Card shows Jaipur, totals 134 / 74, Jenna as winner. `scores[].status` is not `in_progress`.
- **Analytics side effect.** Choose Analytics. Region `Total games played` value is `1`.
- **Delete path (separate profile or after a new draft).** On the score form, choose `Delete`. Alertdialog title `Delete in-progress Jaipur?`, description `This draft will be removed from In progress. This cannot be undone.` Confirm `Delete`. New-score delete returns to Games; resume-screen delete returns to In progress. Draft gone from In progress.
- **Proof.** Write `artifacts/<run>/proof.json` plus screenshots for catalog, empty form, draft after Round 1, In progress, completed rounds, Log, Analytics. Cleanup must leave these files.

## Gotchas

- Submit stays disabled until `meaningfulInput`. Do not call `setScoreStatus` yourself to skip that.
- Empty fields are `0` in totals; placeholder `0` is not a stored digit until the user types.
- Component textboxes are named `{Round 1} Make negative`, not `Round 1`. The +/- control is inside the label.
- Playwright `locator.fill` can set the input without React `onChange`; type with `pressSequentially` after click.
- The floating Main nav covers lower fields (Calvin Round 1–2 at 390×844). `scrollIntoViewIfNeeded` before typing.
- Hand & Foot groups rounds under headings; Jaipur does not. Do not copy Hand & Foot selectors onto Jaipur.
- 7 Wonders Duel adds `Military victory` / `Science victory` checkboxes — those also create a draft. Instant victory is a different winner path; do not use it to fake a numeric total proof.
- Autosave is per cell; wait for `Saved`, not a fixed sleep.
- In progress **Delete draft** icon skips the alertdialog (immediate delete). Score-screen Delete does not.
- Two devices on Convex is out of scope for demo-mode proof. Presence text `· N other player(s) active` will not appear in local mode.
- Play date is America/New_York “today”. Do not assert a UTC date string.
