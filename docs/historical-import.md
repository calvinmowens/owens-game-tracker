# Historical score import

One-off imports of past games into Convex. **Not** part of `seed:seedAll` — reseeds and deploys never touch these rows.

## Layout

```
scripts/historical/
  parse-scores-rtf.mjs      # RTF scores + dates → JSON + verification table
  run-import.mjs            # JSON → Convex importHistorical:importBatch
  hand-and-foot.json        # Generated batch (Hand & Foot #1)
convex/importHistorical.ts  # Idempotent mutation (keyed by importKey)
```

Each imported score stores an `importKey` (e.g. `hand-and-foot-1:42`). Rerunning the same batch skips keys that already exist.

## Hand & Foot workflow

1. **Parse** (writes verification + JSON):

   ```bash
   node scripts/historical/parse-scores-rtf.mjs \
     --scores /path/to/handandfoot1_scores.rtf \
     --dates /path/to/dates_filtered.txt \
     --game "Hand & Foot" \
     --batch hand-and-foot-1 \
     --out-json scripts/historical/hand-and-foot.json \
     --out-verify /cursor/stores/self/docs/handandfoot-import-verification.md
   ```

2. **Review** the verification doc: ordering, count mismatches, ※ single-number rounds, total mismatches.

3. **Confirm** date pairing and single-round mapping with the user. Re-parse or edit the JSON if needed.

4. **Deploy** schema/functions (includes `importKey` + `importHistorical`):

   ```bash
   npx convex deploy --yes
   ```

5. **Import** (prod example):

   ```bash
   node scripts/historical/run-import.mjs scripts/historical/hand-and-foot.json --prod
   ```

   The runner refuses provisional dates unless you pass `--allow-provisional-dates`.

## Component mapping (Hand & Foot)

| Source line | Books & Bonus Points | Card Points |
|---|---|---|
| `900 + 500 \| 1,400` | `900` | `500` |
| `355` (single, ≥0) | `355` provisional | `0` |
| `-335` (single, &lt;0) | `0` | `-335` provisional |

Pipe totals and the per-player final line are ignored; Convex recalculates totals from components.

## Reusing for another game

1. Put scores + dates in the same RTF / dates format (or extend the parser).
2. Run the parser with `--game "Other Game"` and a new `--batch` / `--out-json`.
3. Ensure that game exists in Convex (`seed:seedAll` or Manage games) with the right `components`.
4. Run `run-import.mjs` against the new JSON.

## What seed does *not* do

`seed:seedAll` only upserts the games/players catalog. It never inserts, updates, or deletes `scores`, including historical `importKey` rows.
