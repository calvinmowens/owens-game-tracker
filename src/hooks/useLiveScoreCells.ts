import { useEffect, useMemo, useRef, useState } from "react";
import type { Score } from "../data/types";
import { CellAutosaveController } from "../lib/cellAutosave";
import {
  changedServerCells,
  instantMapFromEntries,
  mergeLiveScoreValues,
  reconcilePendingWithServer,
  remoteHighlightKeys,
  scoreCellKey,
  valuesFromEntries,
  type FocusedScoreCell,
  type ScoreValues,
} from "../lib/scoreCellSync";

type Args = {
  score: Score | undefined;
  components: string[];
  /** When false, do not schedule cell writes (e.g. score not created yet). */
  enabled: boolean;
  setScoreComponent: (
    scoreId: string,
    playerId: string,
    component: string,
    value: number,
  ) => Promise<void>;
};

/**
 * Live multi-device score grid: focused cell keeps local draft; other cells
 * mirror the reactive score document; edits go out as per-cell mutations.
 */
export function useLiveScoreCells({
  score,
  components,
  enabled,
  setScoreComponent,
}: Args) {
  const playerIds = useMemo(
    () => (score ? score.entries.map((e) => e.playerId) : []),
    [score],
  );

  const serverValues = useMemo(
    () =>
      score
        ? valuesFromEntries(score.entries, components)
        : ({} as ScoreValues),
    [score, components],
  );

  const [localValues, setLocalValues] = useState<ScoreValues>({});
  const [focused, setFocused] = useState<FocusedScoreCell | null>(null);
  const [pending, setPending] = useState<Record<string, number>>({});
  const [highlightKeys, setHighlightKeys] = useState<string[]>([]);
  const [cellsBusy, setCellsBusy] = useState(false);

  const prevServerRef = useRef<ScoreValues | null>(null);
  const focusedRef = useRef(focused);
  const pendingRef = useRef(pending);
  focusedRef.current = focused;
  pendingRef.current = pending;

  const highlightTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scoreIdRef = useRef<string | null>(score?._id ?? null);
  scoreIdRef.current = score?._id ?? null;
  const setComponentRef = useRef(setScoreComponent);
  setComponentRef.current = setScoreComponent;

  const controllerRef = useRef<CellAutosaveController | null>(null);
  if (controllerRef.current === null) {
    controllerRef.current = new CellAutosaveController({
      writeCell: async (write) => {
        const id = scoreIdRef.current;
        if (!id) return;
        await setComponentRef.current(
          id,
          write.playerId,
          write.component,
          write.value,
        );
      },
      onPending: (key, value) => {
        setPending((prev) => {
          if (value === undefined) {
            if (!Object.prototype.hasOwnProperty.call(prev, key)) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
          }
          return { ...prev, [key]: value };
        });
      },
      onBusyChange: setCellsBusy,
    });
  }

  useEffect(() => {
    return () => {
      controllerRef.current?.dispose();
      controllerRef.current = null;
      for (const t of highlightTimers.current) clearTimeout(t);
    };
  }, []);

  // Initial hydrate + reconcile pending / remote highlights when the live
  // score document changes.
  useEffect(() => {
    if (!score) return;
    const nextServer = valuesFromEntries(score.entries, components);
    const prevServer = prevServerRef.current;

    setPending((prev) => reconcilePendingWithServer(prev, nextServer));

    if (!prevServer) {
      setLocalValues(nextServer);
    } else {
      const changed = changedServerCells(
        prevServer,
        nextServer,
        score.entries.map((e) => e.playerId),
        components,
      );
      const flash = remoteHighlightKeys({
        changedKeys: changed,
        focused: focusedRef.current,
        pending: pendingRef.current,
      });
      if (flash.length > 0) {
        setHighlightKeys((prev) => [...new Set([...prev, ...flash])]);
        const timer = setTimeout(() => {
          setHighlightKeys((prev) => prev.filter((k) => !flash.includes(k)));
        }, 900);
        highlightTimers.current.push(timer);
      }
    }
    prevServerRef.current = nextServer;
  }, [score, components]);

  // Reset hydrate tracking when navigating to a different score id.
  useEffect(() => {
    prevServerRef.current = null;
    setLocalValues({});
    setPending({});
    setFocused(null);
    setHighlightKeys([]);
  }, [score?._id]);

  const displayValues = useMemo(
    () =>
      mergeLiveScoreValues({
        serverValues,
        localValues,
        focused,
        pending,
        playerIds,
        components,
      }),
    [serverValues, localValues, focused, pending, playerIds, components],
  );

  const instantByPlayer = useMemo(
    () => (score ? instantMapFromEntries(score.entries) : {}),
    [score],
  );

  function setComponent(playerId: string, component: string, num: number) {
    setLocalValues((prev) => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] ?? {}),
        [component]: num,
      },
    }));
    if (!enabled || !score) return;
    controllerRef.current?.scheduleWrite({
      playerId,
      component,
      value: num,
    });
  }

  function focusCell(playerId: string, component: string) {
    setFocused({ playerId, component });
  }

  function blurCell() {
    setFocused(null);
  }

  function isHighlighted(playerId: string, component: string) {
    return highlightKeys.includes(scoreCellKey(playerId, component));
  }

  async function flushCells() {
    await controllerRef.current?.flushAll();
  }

  return {
    displayValues,
    instantByPlayer,
    playerIds,
    setComponent,
    focusCell,
    blurCell,
    isHighlighted,
    flushCells,
    /** True while debounced/queued/in-flight cell writes are outstanding. */
    cellsBusy,
  };
}
