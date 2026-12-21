import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ComponentScoreFields } from "./ComponentScoreFields";
import { InstantVictoryBadge } from "./InstantVictoryBadge";
import { PlayerAvatar } from "./PlayerAvatar";
import type { Player } from "../data/types";

type Props = {
  player: Player;
  total: number;
  isWinner: boolean;
  instantVictory: string | null;
  components: string[];
  values: Record<string, number | undefined>;
  onChange: (component: string, value: number) => void;
  onFocusCell?: (component: string) => void;
  onBlurCell?: () => void;
  isHighlighted?: (component: string) => boolean;
  instantVictoryControls?: ReactNode;
  /** When omitted, expanded if at most two players in the round. */
  defaultExpanded?: boolean;
  playerCount?: number;
};

export function PlayerScoreBlock({
  player,
  total,
  isWinner,
  instantVictory,
  components,
  values,
  onChange,
  onFocusCell,
  onBlurCell,
  isHighlighted,
  instantVictoryControls,
  defaultExpanded,
  playerCount = 2,
}: Props) {
  const initialExpanded =
    defaultExpanded ?? playerCount <= 2;
  const [expanded, setExpanded] = useState(initialExpanded);
  const panelId = `score-panel-${player._id}`;

  return (
    <section className="score-block">
      <button
        type="button"
        className="score-block__toggle"
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-label={`${player.name}, Total: ${total}`}
        onClick={() => setExpanded((e) => !e)}
      >
        <PlayerAvatar name={player.name} photoUrl={player.photoUrl} size={32} />
        <strong>{player.name}</strong>
        <span className="score-block__end">
          <InstantVictoryBadge label={instantVictory} />
          <span className={isWinner ? "tag tag-win" : "tag"}>
            Total: {total}
          </span>
          <ChevronDown
            size={18}
            aria-hidden
            className={
              expanded
                ? "score-block__chevron is-expanded"
                : "score-block__chevron"
            }
          />
        </span>
      </button>
      {expanded ? (
        <div id={panelId} className="score-block__body">
          {instantVictoryControls}
          <ComponentScoreFields
            components={components}
            values={values}
            onChange={onChange}
            onFocusCell={onFocusCell}
            onBlurCell={onBlurCell}
            isHighlighted={isHighlighted}
          />
        </div>
      ) : null}
    </section>
  );
}