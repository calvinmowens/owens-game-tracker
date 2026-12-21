/**
 * New-game score screens stay ephemeral until the user enters score-related
 * input; then we create the in-progress draft once.
 */

import type { ScoreValues } from "./scoreCellSync";

export type ShouldPersistNewGameDraftArgs = {
  /** ET calendar date chosen when the screen opened (today at mount). */
  baselinePlayedAtYmd: string;
  playedAtYmd: string;
  /** True after the user edits any score component field. */
  scoreFieldTouched: boolean;
  instantByPlayer: Readonly<Record<string, string | null | undefined>>;
};

/** Whether the first backend draft row should be created. */
export function shouldPersistNewGameDraft(
  args: ShouldPersistNewGameDraftArgs,
): boolean {
  if (args.scoreFieldTouched) return true;
  if (instantVictorySelected(args.instantByPlayer)) return true;
  if (args.playedAtYmd !== args.baselinePlayedAtYmd) return true;
  return false;
}

export function instantVictorySelected(
  instantByPlayer: Readonly<Record<string, string | null | undefined>>,
): boolean {
  return Object.values(instantByPlayer).some(
    (v) => v !== null && v !== undefined && v !== "",
  );
}

/** Build score rows for the first create from the live form state. */
export function entriesForNewDraft(args: {
  playerIds: readonly string[];
  components: readonly string[];
  displayValues: ScoreValues;
  instantByPlayer: Readonly<Record<string, string | null | undefined>>;
}) {
  return args.playerIds.map((playerId) => ({
    playerId,
    componentScores: Object.fromEntries(
      args.components.map((c) => [c, args.displayValues[playerId]?.[c] ?? 0]),
    ),
    instantVictory: args.instantByPlayer[playerId] ?? null,
  }));
}