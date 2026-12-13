import { InstantVictoryBadge } from "./InstantVictoryBadge";
import { PlayerAvatar } from "./PlayerAvatar";

export type HistoryEntryRow = {
  playerId: string;
  name: string;
  photoUrl?: string;
  total: number;
  won: boolean;
  instantVictory?: string | null;
};

type Props = {
  entries: HistoryEntryRow[];
};

/** Avatar | name (left) | badge + score (right). Always three grid cells. */
export function HistoryEntries({ entries }: Props) {
  return (
    <ul className="history-entries">
      {entries.map((entry) => (
        <li key={entry.playerId}>
          <PlayerAvatar name={entry.name} photoUrl={entry.photoUrl} size={28} />
          <span className="history-entry__name">{entry.name}</span>
          <span className="history-entry__end">
            <InstantVictoryBadge label={entry.instantVictory} />
            <span className={entry.won ? "score-win" : "score-loss"}>
              {entry.total}
              {entry.won ? " W" : ""}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
