import { useMutation, useQuery } from "convex/react";
import { useEffect, useMemo, useRef } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { useData } from "../data/DataProvider";
import { getDeviceSessionId } from "../lib/sessionId";

/** Must stay aligned with convex/presence.ts. */
export const PRESENCE_HEARTBEAT_MS = 12_000;

/**
 * Heartbeat this device onto a score's presence table and return how many
 * *other* sessions are currently active. No-ops in local demo mode.
 * Presence mutations never touch the scores document.
 */
export function useScorePresence(scoreId: string | null | undefined): number {
  const { mode } = useData();
  const enabled = mode === "convex" && Boolean(scoreId);
  const sessionIdRef = useRef<string | null>(null);
  if (sessionIdRef.current === null) {
    sessionIdRef.current = getDeviceSessionId();
  }
  const sessionId = sessionIdRef.current;

  const heartbeat = useMutation(api.presence.heartbeat);
  const leave = useMutation(api.presence.leave);
  const active = useQuery(
    api.presence.listActive,
    enabled && scoreId
      ? { scoreId: scoreId as Id<"scores"> }
      : "skip",
  );

  useEffect(() => {
    if (!enabled || !scoreId) return;
    let cancelled = false;

    const beat = () => {
      if (cancelled) return;
      void heartbeat({
        scoreId: scoreId as Id<"scores">,
        sessionId,
      }).catch(() => {
        // Best-effort; UI still works without presence.
      });
    };

    beat();
    const id = window.setInterval(beat, PRESENCE_HEARTBEAT_MS);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      void leave({
        scoreId: scoreId as Id<"scores">,
        sessionId,
      }).catch(() => {});
    };
  }, [enabled, scoreId, sessionId, heartbeat, leave]);

  return useMemo(() => {
    if (!active) return 0;
    return active.filter((row) => row.sessionId !== sessionId).length;
  }, [active, sessionId]);
}
