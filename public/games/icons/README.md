# Game glyph icons

White glyphs on solid color squares (200×200 PNG). Used when
`GAME_ICON_STYLE === "glyph"` in `src/data/artConfig.ts`.

Slug files in this folder power the UI. UUID-named originals live in
`source/` so every provided asset stays in the repo even if a mapping
changes.

| Game | Slug file | Source UUID | Glyph |
|------|-----------|-------------|-------|
| Ticket to Ride | `ticket-to-ride.png` | `ac2b9067-…` | Train car |
| Lost Cities | `lost-cities.png` | `276eb1e0-…` | Handshake |
| Jaipur | `jaipur.png` | `e43e33e1-…` | Camel |
| Hand & Foot | `hand-and-foot.png` | `5b92eeba-…` | Two spades |
| Fruit Boss | `fruit-boss.png` | `83137bec-…` | Fruit bowl |
| Five Crowns | `five-crowns.png` | `fe1e473d-…` | Crown + suits |
| Doomlings | `doomlings.png` | `d559b763-…` | Three faces |
| Desperate Oasis | `desperate-oasis.png` | `8433ad30-…` | Palm tree |
| Catan | `catan.png` | `ca72324e-…` | Hexagon |
| Carcassonne | `carcassonne.png` | `1c60d067-…` | Meeple |
| 7 Wonders Duel | `7-wonders-duel.png` | `5ab7c422-…` | Swords + shield |

`fallback.png` is a copy of the meeple glyph for custom / unknown games.
Accent colors on seed games match each icon’s background hex.

Legacy title: Convex rows still named `Oasis` resolve to the Desperate Oasis
glyph via `GAME_NAME_ALIASES` / `canonicalGameName` in `src/data/artConfig.ts`.
`seed:seedAll` renames that row when safe.
