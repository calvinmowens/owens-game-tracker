# Settings

Settings manages the game catalog and household roster: add/edit/delete games, add/edit/delete players, set analytics colors, and upload a square-cropped photo.

## Sub-features

- `settings-open` shows `h1` Settings, the catalog list, and a Players section.
- `settings-add-game` opens `New game` via `aria-label="Add game"` and saves with `Save game`.
- `settings-edit-game` opens `Edit game` from a row `Edit` icon.
- `settings-delete-game` confirms `Delete {name}?` / `Related scores will be removed.`
- `settings-players` add/edit/delete Jenna/Calvin-style roster; `Save player`; photo `Change photo`.

## How to get to it (user POV)

- Choose the `Settings` tab (gear) in the bottom nav.
- There is no separate “Manage games” route name in the UI; the path is `/games`.

## Driving it with Playwright

Preconditions:

- Doctor passed.
- Fresh demo catalog. Do **not** delete Jaipur, 7 Wonders Duel, or other seed titles needed by other features in a shared profile. Use a throwaway game name for add/delete.

- **Open.** Nav `Settings`. `h1` Settings. Back link `Games`. Seed rows visible (Jaipur, …). `h2` Players. Jenna and Calvin listed with a hex color.
- **Add game.** Choose `Add game`. Heading `New game`. Fill `Name` with `Verify Boxcar`, `Scoring components` first field `Final score` (placeholder `Component 1`), `Min players` / `Max players` leave 2 / 4. Choose `Save game`. Form closes. Games catalog (tab Games) shows `Verify Boxcar`.
- **Edit.** On Settings, row `Verify Boxcar`, choose `Edit`. Heading `Edit game`. Change Name to `Verify Boxcar 2`. `Save game`. List shows the new name.
- **Delete game.** Choose that row's `Delete`. Alertdialog `Delete Verify Boxcar 2?`. Confirm `Delete` (danger). Row gone. Games tab no longer lists it.
- **Cancel delete.** Open the dialog, choose `Cancel` or `Dismiss`. Row remains.
- **Add player.** Choose `Add player`. Heading `New player`. Name `Quinn`. `Save player`. Quinn appears in the Players list and as a chip on a new score form.
- **Delete player.** Quinn's `Delete` → `Delete Quinn?` / `They will be removed from the roster.` Confirm. Quinn gone.
- **Proof.** Screenshots of New game form, list containing Verify Boxcar, alertdialog, and Players list. `localStorage` `games` / `players` arrays match the visible names.

## Gotchas

- Validation: `Add a name and at least one scoring component.` if you save an empty form. That is a real failure if the journey expected a save.
- Seed titles are shared with every other feature. Deleting `Jaipur` to "prove delete" breaks score-a-game on the same profile. Use a uniquely named fixture game and remove it in fixture cleanup, not evidence cleanup.
- Player photo uses a hidden `input type="file"`. Driving it needs `setInputFiles` on that input after clicking `Change photo`, plus image crop. Skip photo binary upload unless the change under test is photos; still report skip as unmet if the map required it.
- Two `Edit` / `Delete` icon buttons exist per game row and per player row. Scope to the `manage-row` that contains the game/player name.
- Settings delete of a **game** also removes related scores. That is destructive. Do not run it against Convex/prod.
