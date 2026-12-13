# Historical score import

One-off imports of past games into Convex. **Not** part of `seed:seedAll` — reseeds and deploys never touch these rows.

## Layout

```
scripts/historical/
  parse-scores-rtf.mjs      # RTF scores + dates → JSON + verification table
  run-import.mjs            # JSON → Convex importHistorical:importBatch
  hand-and-foot.json        # Batch 1 (83 games)
  hand-and-foot-2.json      # Batch 2 (7 games)
  fruit-boss.json           # Fruit Boss batch 1
  jaipur.json               # Jaipur batch 1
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

2. **Review** the verification doc: date/round reconciliation, leftover timestamps, ※ singles, total mismatches.

3. **Confirm** leftover dates (if any) with the user. Re-parse or edit the JSON if needed.

4. **Deploy** schema/functions (includes `importKey` + `importHistorical`):

   ```bash
   npx convex deploy --yes
   ```

5. **Import** (prod example):

   ```bash
   node scripts/historical/run-import.mjs scripts/historical/hand-and-foot.json --prod
   ```

   The runner refuses when date/round counts do not reconcile unless you pass `--allow-provisional-dates` (Calvin approved ignoring **26 leftover** timestamps for batch `hand-and-foot-1`).

   Stored **totals** always come from summing `componentScores` on the server at import time — never from the RTF’s per-player final line.

## Component mapping (Hand & Foot)

| Source line | Books & bonus points | Card points |
|---|---|---|
| `900 + 500 \| 1,400` | `900` | `500` |
| `355` (single number) | `0` | `355` |
| `-335` (single number) | `0` | `-335` |

Dates are one timestamp per **round**. The parser reverses a newest-first dates file, then assigns each game a contiguous segment whose length is that game's round count. `playedAt` is the first timestamp in the segment.

Pipe totals and the per-player final line are ignored; Convex recalculates totals from components.

## Fruit Boss workflow

Same parser (auto-detects `a + b + c + d = total` lines). Example:

```bash
node scripts/historical/parse-scores-rtf.mjs \
  --scores /path/to/fruitboss_scores.rtf \
  --dates /path/to/dates3_filtered.txt \
  --game "Fruit Boss" \
  --batch fruit-boss-1 \
  --out-json scripts/historical/fruit-boss.json \
  --out-verify docs/fruitboss-import-verification.md
```

Each addend is **Round 1–4**. The `=` total is ignored. Dates still consume one timestamp per round (~20 minutes); `playedAt` is the first timestamp of the segment.

## Jaipur workflow

Same parser. Jaipur is **three rounds**; pass `--max-rounds 3` so a 4-addend line keeps Round 1–3 and flags the extra. Fully yearless date files infer `--year` (default: current calendar year).

```bash
node scripts/historical/parse-scores-rtf.mjs \
  --scores /path/to/jaipur_scores.rtf \
  --dates /path/to/dates4_filtered.txt \
  --game "Jaipur" \
  --batch jaipur-1 \
  --max-rounds 3 \
  --year 2026 \
  --out-json scripts/historical/jaipur.json \
  --out-verify docs/jaipur-import-verification.md
```

Date segments are **3 timestamps per game**. Leftovers ignored with `--allow-provisional-dates`.

## Reusing for another game

1. Put scores + dates in the same RTF / dates format (or extend the parser).
2. Run the parser with `--game "Other Game"` and a new `--batch` / `--out-json`.
3. Ensure that game exists in Convex (`seed:seedAll` or Manage games) with the right `components`.
4. Run `run-import.mjs` against the new JSON.

## What seed does *not* do

`seed:seedAll` only upserts the games/players catalog. It never inserts, updates, or deletes `scores`, including historical `importKey` rows.
