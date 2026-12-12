import { useEffect, useRef, useState } from "react";
import type { ScoreInput } from "../data/types";
import {
  DraftAutosaveController,
  scoreSnapshot,
  type AutosaveHint,
  type DraftPayload,
} from "../lib/draftAutosave";

type Args = {
  enabled: boolean;
  /** Stable key for this scoring session (e.g. new:gameId or edit:scoreId). */
  sessionKey: string;
  /** Existing draft id when resuming; null when starting fresh. */
  draftId: string | null;
  payload: DraftPayload;
  createScore: (input: ScoreInput) => Promise<string>;
  updateScore: (scoreId: string, input: ScoreInput) => Promise<void>;
  onDraftId: (id: string) => void;
  /** When true, treat current payload as already saved (resume hydrate). */
  alreadySaved?: boolean;
};

/**
 * Wire DraftAutosaveController to React. Mutations are read from refs so
 * Convex query updates do not retrigger saves. Dirty detection uses a stable
 * snapshot string, not object identity.
 */
export function useDraftAutosave({
  enabled,
  sessionKey,
  draftId,
  payload,
  createScore,
  updateScore,
  onDraftId,
  alreadySaved = false,
}: Args): AutosaveHint {
  const [hint, setHint] = useState<AutosaveHint>(
    alreadySaved && draftId ? "Saved" : null,
  );
  const controllerRef = useRef<DraftAutosaveController | null>(null);
  const createRef = useRef(createScore);
  const updateRef = useRef(updateScore);
  const onDraftIdRef = useRef(onDraftId);
  const markedRef = useRef(false);
  createRef.current = createScore;
  updateRef.current = updateScore;
  onDraftIdRef.current = onDraftId;

  if (controllerRef.current === null) {
    controllerRef.current = new DraftAutosaveController(draftId, {
      sessionKey,
      createScore: (input) => createRef.current(input),
      updateScore: (id, input) => updateRef.current(id, input),
      onDraftId: (id) => onDraftIdRef.current(id),
      onHint: setHint,
    });
  }

  if (alreadySaved && draftId && !markedRef.current) {
    controllerRef.current.markSaved(payload, draftId);
    markedRef.current = true;
  }

  useEffect(() => {
    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
      markedRef.current = false;
    };
  }, [sessionKey]);

  useEffect(() => {
    const c = controllerRef.current;
    if (!c) return;
    if (draftId) c.setDraftId(draftId);
  }, [draftId]);

  const snap = scoreSnapshot(payload);

  useEffect(() => {
    if (!enabled) return;
    const c = controllerRef.current;
    if (!c) return;
    c.scheduleSave(payload);
    // snap is the intentional dirty signal (stable JSON), not payload identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [enabled, snap]);

  return hint;
}
