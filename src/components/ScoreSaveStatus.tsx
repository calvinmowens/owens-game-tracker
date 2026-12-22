import { useScorePresence } from "../hooks/useScorePresence";
import {
  formatOtherPlayersActive,
  useSaveIndicator,
} from "../hooks/useSaveIndicator";
import { useData } from "../data/DataProvider";

type Props = {

  scoreId: string | null;

  saving: boolean;

  startingLabel?: string | null;
};

export function ScoreSaveStatus({
  scoreId,
  saving,
  startingLabel = null,
}: Props) {
  const { mode } = useData();
  if (!scoreId) {
    if (!startingLabel) return null;
    return <p className="muted tight">{startingLabel}</p>;
  }
  if (mode === "convex") {
    return <ConvexSaveStatus scoreId={scoreId} saving={saving} />;
  }
  return <LocalSaveStatus saving={saving} />;
}

function LocalSaveStatus({ saving }: { saving: boolean }) {
  const label = useSaveIndicator(saving);
  return <p className="muted tight">{label}</p>;
}

function ConvexSaveStatus({
  scoreId,
  saving,
}: {
  scoreId: string;
  saving: boolean;
}) {
  const label = useSaveIndicator(saving);
  const others = useScorePresence(scoreId);
  return (
    <p className="muted tight">
      {label}
      {formatOtherPlayersActive(others)}
    </p>
  );
}
