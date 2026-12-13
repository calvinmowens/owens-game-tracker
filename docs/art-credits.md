# Game art credits

**Default UI:** initials icons (`GAME_ICON_STYLE = 'initials'` in `src/data/artConfig.ts`) on rounded squares. Accent hexes were sampled from the official cover crops below (saturated-favoring dominant color) and stored as `accentColor` on each seed game.

Cover PNGs remain in the repo for `GAME_ICON_STYLE = 'cover'`:

- **Pixelated:** `public/games/<slug>.png` — 64→256 nearest-neighbor + 32-color quantize.
- **Original crops:** `public/games/original/<slug>.png` — unpixelated 256×256 (`USE_PIXELATED_ART` toggles when in cover mode).
- User-added games without a stored color get a deterministic hue from the name; without cover art they use `public/games/fallback.png` in cover mode.

| Game | Source | Notes |
|------|--------|-------|
| 7 Wonders Duel | [English Wikipedia](https://en.wikipedia.org/wiki/7_Wonders_Duel) box art (`7_Wonders_Duel_cover.png`) | Repos Production |
| Carcassonne | [English Wikipedia](https://en.wikipedia.org/wiki/Carcassonne_(board_game)) (`Carcassonne-game.jpg`) | Hans im Glück |
| Catan | [English Wikipedia](https://en.wikipedia.org/wiki/Catan) (`Catan-2015-boxart.jpg`) | Catan Studio / Kosmos |
| Desperate Oasis | [Weast Coast product photos](https://weastcoast.games/products/desperate-oasis) (Shopify CDN `Oasis_Ecomm_2.jpg`) | Box front cropped from product shot |
| Doomlings | [Doomlings Base Game Remastered](https://www.doomlings.com/products/base-game) (Shopify CDN `Doomlings_2026Remastered_Box0.jpg`) | Official remastered box |
| Five Crowns | — (initials icon) | Royal navy accent `#1e3a8a`; no cover crop in repo yet |
| Fruit Boss | [Weast Coast product photos](https://weastcoast.games/products/fruit-boss) (Shopify CDN `FruitBoss_Web_8_hero.jpg`) | Box front cropped from hero shot |
| Hand & Foot | [Gray Dog Games](https://www.graydoggames.com/products/hand-foot-remastered-game) (Shopify CDN packaging PNG) | Hand & Foot Remastered packaging |
| Jaipur | — (initials icon) | Saffron accent `#c45a12` (classic box); no cover crop in repo yet |
| Lost Cities | [English Wikipedia](https://en.wikipedia.org/wiki/Lost_Cities) (`Lostcities250px.jpg`) | Kosmos / Rio Grande |
| Ticket to Ride | [English Wikipedia](https://en.wikipedia.org/wiki/Ticket_to_Ride_(board_game)) (`Ticket_to_Ride_Board_Game_Box_EN.jpg`) | Days of Wonder |

Packaging art remains copyright of the respective publishers; used here as recognizable icons for a private household app. Replace with licensed assets if you publish publicly.
