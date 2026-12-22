# Games catalog

Games is the home tab: a list of household titles with glyph, average play time, and player count. Tapping a title starts a new score, or asks to resume if that title already has an in-progress draft.

## Sub-features

- `catalog-list` shows seeded titles (Jaipur, 7 Wonders Duel, Hand & Foot, …) under `h1` Games.
- `catalog-demo-banner` states demo mode when Convex is not connected.
- `catalog-start` navigates to `/log/:gameId` when the title has no draft.
- `catalog-resume-modal` offers Resume game vs Start new game anyway when a draft exists.
- `catalog-empty` explains how to add a game when the catalog is empty.

## How to get to it (user POV)

- Open the app (lands on `/`).
- Choose the `Games` tab in the bottom nav (pawn icon).
- After a nested flow, choose the `Games` back link on a score or Settings screen.

## Driving it with Playwright

Preconditions:

- Doctor live check passed at `http://127.0.0.1:5173/`.
- Fresh profile so scores are empty unless the recipe seeds a draft first.

- **Open catalog.** Go to `/`. Run `page.getByRole("heading", { name: "Games", level: 1 })`. Eyebrow reads `Owens Family Game Score Tracker`. Demo banner is visible.
- **See Jaipur.** Run `page.getByRole("button", { name: /Jaipur/ })`. Accessible name includes `~30m` and `2 players`.
- **Start new.** Choose Jaipur. Run `page.getByRole("button", { name: /Jaipur/ }).click()`. URL matches `/log/` and `h1` is `Jaipur`. No resume dialog.
- **Resume prompt.** With an in-progress Jaipur (from score-a-game without Submit), return to Games and tap Jaipur again. Dialog named via heading `Resume Jaipur?` appears with copy `You already have a game in progress for this title.`
- **Resume.** Choose `Resume game`. Run `page.getByRole("button", { name: "Resume game" }).click()`. Lands on `/history/:scoreId/edit` with `h1` `Resume Jaipur`.
- **Start anyway.** Dismiss or choose `Start new game anyway`. Run `page.getByRole("button", { name: "Start new game anyway" }).click()`. Lands on a **new** `/log/:gameId` form; the previous draft remains under In progress.
- **Dismiss.** Choose backdrop `Dismiss` or Escape. Catalog stays; no navigation.
- **Proof.** `artifacts/<run>/catalog.png` shows Games `h1`, demo banner, and Jaipur. If the resume path ran, also capture the dialog.

## Gotchas

- Accessible name on a game row includes the glyph `alt` (the game name again) plus subtitle. Match `/Jaipur/`, not an exact string.
- Tapping a title with a draft **does not** go straight to `/log/:gameId`. If the dialog is missing, the draft was not persisted (usually: user left New score without typing).
- `Start new game anyway` does not delete the old draft. In progress can show two Jaipur rows.
- Empty catalog (`No games yet`) only happens if Settings deleted every game or Convex is unseeded — not on a healthy demo launch.
