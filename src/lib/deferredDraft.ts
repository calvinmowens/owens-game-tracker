

import type { ScoreValues } from "./scoreCellSync";

export type ShouldPersistNewGameDraftArgs = {

  baselinePlayedAtYmd: string;
  playedAtYmd: string;

  scoreFieldTouched: boolean;
  instantByPlayer: Readonly<Record<string, string | null | undefined>>;
};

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
