# Game art credits

**Default UI:** custom glyph icons (`GAME_ICON_STYLE = 'glyph'` in `src/data/artConfig.ts`) — white glyphs on solid color squares under `public/games/icons/`. Accent hexes match each glyph’s background and are stored as `accentColor` on each seed game. UUID-named originals stay in `public/games/icons/source/`.

Flip `GAME_ICON_STYLE` to `'initials'` (letter badges) or `'cover'` (box art) if you want the older looks.

Cover PNGs remain in the repo for `GAME_ICON_STYLE = 'cover'`:

- **Pixelated:** `public/games/<slug>.png` — 64→256 nearest-neighbor + 32-color quantize.
- **Original crops:** `public/games/original/<slug>.png` — unpixelated 256×256 (`USE_PIXELATED_ART` toggles when in cover mode).
- User-added games without a glyph fall back to initials (deterministic hue from the name). In cover mode they use `public/games/fallback.png`; glyph mode’s fallback is the meeple at `public/games/icons/fallback.png`.

| Game | Glyph file | Glyph | Cover source (optional mode) |
|------|------------|-------|------------------------------|
| 7 Wonders Duel | `7-wonders-duel.png` | Swords + shield (teal) | [English Wikipedia](https://en.wikipedia.org/wiki/7_Wonders_Duel) box art |
| Carcassonne | `carcassonne.png` | Meeple (lime) | [English Wikipedia](https://en.wikipedia.org/wiki/Carcassonne_(board_game)) |
| Catan | `catan.png` | Hexagon (mustard) | [English Wikipedia](https://en.wikipedia.org/wiki/Catan) |
| Desperate Oasis | `desperate-oasis.png` | Palm tree (orange) | [Weast Coast product photos](https://weastcoast.games/products/desperate-oasis) |
| Doomlings | `doomlings.png` | Three faces (coral) | [Doomlings Base Game Remastered](https://www.doomlings.com/products/base-game) |
| Five Crowns | `five-crowns.png` | Crown + suits (purple) | — (no cover crop in repo yet) |
| Fruit Boss | `fruit-boss.png` | Fruit bowl (indigo) | [Weast Coast product photos](https://weastcoast.games/products/fruit-boss) |
| Hand & Foot | `hand-and-foot.png` | Two spades (red) | [Gray Dog Games](https://www.graydoggames.com/products/hand-foot-remastered-game) |
| Jaipur | `jaipur.png` | Camel (pink) | — (no cover crop in repo yet) |
| Lost Cities | `lost-cities.png` | Handshake (brick red) | [English Wikipedia](https://en.wikipedia.org/wiki/Lost_Cities) |
| Ticket to Ride | `ticket-to-ride.png` | Train car (light blue) | [English Wikipedia](https://en.wikipedia.org/wiki/Ticket_to_Ride_(board_game)) |

`fallback.png` is the meeple glyph for custom games. Legacy Convex title `Oasis` maps to Desperate Oasis.

Packaging art remains copyright of the respective publishers; used here as recognizable icons for a private household app. Replace with licensed assets if you publish publicly.
