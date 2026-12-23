# Settings

Settings manages the game catalog and household roster: add/edit/delete games, upload a square-cropped game icon, add/edit/delete players, set analytics colors, and upload a square-cropped photo.

## Sub-features

- `settings-open` shows `h1` Settings, the catalog list, and a Players section.
- `settings-add-game` opens `New game` via `aria-label="Add game"` and saves with `Save game`.
- `settings-edit-game` opens `Edit game` from a row `Edit` icon.
- `settings-tiebreakers` on New/Edit game: fieldset `Tiebreakers (when totals tie)` can add existing scoring components, reorder them, and save the order.
- `settings-game-icon` on `New game` and `Edit game`: field `Icon` shows a preview and a `Choose image` button (`Change image` once the game has an uploaded icon). The pick is square-cropped and previewed, and saved only on `Save game`. The Settings row and Games catalog then show it in place of the seed glyph or initials.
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
- **Icon on new game.** In `New game` (before `Save game` above), the `Icon` preview shows initials. Choose `Choose image` and answer the file chooser (or `setInputFiles` on the `input[type=file]` inside the game form) with a PNG or JPEG fixture. Preview `img[alt="Verify Boxcar"]` in the form gets a `blob:` src and the button reads `Change image`. After `Save game`, the `manage-row` for Verify Boxcar and its Games catalog button both show an `img` whose src starts with `data:image/`.
- **Edit.** On Settings, row `Verify Boxcar`, choose `Edit`. Heading `Edit game` appears directly under that game's row, not at the top of Settings. Change Name to `Verify Boxcar 2`. `Save game`. List shows the new name.
- **Icon on edit.** Edit `Verify Boxcar 2`. The preview shows the saved icon and the button reads `Change image`. Pick a different fixture, `Save game`. The row's `data:image/` src changes. Cancel instead of saving leaves the old icon.
- **Icon defaults.** Jaipur's row `img` src stays `/games/icons/jaipur.png`. A custom game saved without an icon renders initials (`role="img"`, no `img` tag).
- **Delete game.** Choose that row's `Delete`. Alertdialog `Delete Verify Boxcar 2?`. Confirm `Delete` (danger). Row gone. Games tab no longer lists it.
- **Cancel delete.** Open the dialog, choose `Cancel` or `Dismiss`. Row remains.
- **Add player.** Choose `Add player`. Heading `New player`. Name `Quinn`. `Save player`. Quinn appears in the Players list and as a chip on a new score form.
- **Delete player.** Quinn's `Delete` → `Delete Quinn?` / `They will be removed from the roster.` Confirm. Quinn gone.
- **Proof.** Screenshots of New game form, list containing Verify Boxcar, alertdialog, and Players list. `localStorage` `games` / `players` arrays match the visible names.

## Gotchas

- Validation: `Add a name and at least one scoring component.` if you save an empty form. That is a real failure if the journey expected a save.
- Seed titles are shared with every other feature. Deleting `Jaipur` to "prove delete" breaks score-a-game on the same profile. Use a uniquely named fixture game and remove it in fixture cleanup, not evidence cleanup.
- Player photo uses a hidden `input type="file"`. Driving it needs `setInputFiles` on that input after clicking `Change photo`, plus image crop. Skip photo binary upload unless the change under test is photos; still report skip as unmet if the map required it.
- The game icon has its own hidden `input type="file"` that exists only while the game form is open. Scope `setInputFiles` to the game `form`, not the page, or you hit the player photo input. `Save game` is disabled while the pick is being cropped (button reads `Preparing…`).
- Do not upload an icon to Jaipur or another seed game on a shared profile. Other features expect the seed glyphs. Use the fixture game.
- Two `Edit` / `Delete` icon buttons exist per game row and per player row. Scope to the `manage-row` that contains the game/player name.
- Settings delete of a **game** also removes related scores. That is destructive. Do not run it against Convex/prod.
