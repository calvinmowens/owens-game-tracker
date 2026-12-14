/**
 * Live multi-device score cells: merge server values with local drafts
 * without clobbering the field the user is typing in.
 */

export type ScoreValues = Record<string, Record<string, number | undefined>>;

export type FocusedScoreCell = {
  playerId: string;
  component: string;
};

export function scoreCellKey(playerId: string, component: string): string {
  return `${playerId}\0${component}`;
}

/** Flatten stored entries into player → component → number maps. */
export function valuesFromEntries(
  entries: ReadonlyArray<{
    playerId: string;
    componentScores: Record<string, number>;
  }>,
  components: readonly string[],
): ScoreValues {
  const out: ScoreValues = {};
  for (const entry of entries) {
    const row: Record<string, number | undefined> = {};
    for (const component of components) {
      const raw = entry.componentScores[component];
      row[component] = raw === undefined ? 0 : raw;
    }
    out[entry.playerId] = row;
  }
  return out;
}

export function instantMapFromEntries(
  entries: ReadonlyArray<{
    playerId: string;
    instantVictory?: string | null;
  }>,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const entry of entries) {
    out[entry.playerId] = entry.instantVictory ?? null;
  }
  return out;
}

/**
 * Build the values map shown in the form.
 *
 * - Focused cell keeps the local draft (never jump while typing).
 * - Pending local writes keep their value until the server catches up
 *   (avoids flicker / stale echo).
 * - Everything else mirrors the live server document.
 */
export function mergeLiveScoreValues(args: {
  serverValues: ScoreValues;
  localValues: ScoreValues;
  focused: FocusedScoreCell | null;
  /** cellKey → value we wrote that has not been echoed (or superseded) yet */
  pending: Readonly<Record<string, number>>;
  playerIds: readonly string[];
  components: readonly string[];
}): ScoreValues {
  const { serverValues, localValues, focused, pending, playerIds, components } =
    args;
  const out: ScoreValues = {};

  for (const playerId of playerIds) {
    const row: Record<string, number | undefined> = {};
    for (const component of components) {
      const key = scoreCellKey(playerId, component);
      const isFocused =
        focused?.playerId === playerId && focused.component === component;
      if (isFocused) {
        row[component] = localValues[playerId]?.[component];
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(pending, key)) {
        row[component] = pending[key];
        continue;
      }
      const server = serverValues[playerId]?.[component];
      row[component] = server === undefined ? localValues[playerId]?.[component] : server;
    }
    out[playerId] = row;
  }
  return out;
}

/**
 * After a live server snapshot arrives, drop pending writes that the server
 * has caught up to (same value) or that lost a same-cell race (different value
 * once our write settled — caller clears settled keys separately).
 */
export function reconcilePendingWithServer(
  pending: Readonly<Record<string, number>>,
  serverValues: ScoreValues,
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const [key, value] of Object.entries(pending)) {
    const sep = key.indexOf("\0");
    if (sep < 0) continue;
    const playerId = key.slice(0, sep);
    const component = key.slice(sep + 1);
    const server = serverValues[playerId]?.[component];
    if (server === value) continue; // echoed — drop
    next[key] = value; // still waiting for echo, or in-flight
  }
  return next;
}

/** True when both pending maps have the same keys and values. */
export function pendingMapsEqual(
  a: Readonly<Record<string, number>>,
  b: Readonly<Record<string, number>>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => a[key] === b[key]);
}

/** Cell keys whose server value changed vs the previous server snapshot. */
export function changedServerCells(
  prevServer: ScoreValues,
  nextServer: ScoreValues,
  playerIds: readonly string[],
  components: readonly string[],
): string[] {
  const changed: string[] = [];
  for (const playerId of playerIds) {
    for (const component of components) {
      const a = prevServer[playerId]?.[component] ?? 0;
      const b = nextServer[playerId]?.[component] ?? 0;
      if (a !== b) changed.push(scoreCellKey(playerId, component));
    }
  }
  return changed;
}

/**
 * Pick which changed cells to flash as "updated on another device":
 * skip the focused cell and cells we ourselves have pending.
 */
export function remoteHighlightKeys(args: {
  changedKeys: readonly string[];
  focused: FocusedScoreCell | null;
  pending: Readonly<Record<string, number>>;
}): string[] {
  const focusedKey = args.focused
    ? scoreCellKey(args.focused.playerId, args.focused.component)
    : null;
  return args.changedKeys.filter(
    (key) => key !== focusedKey && !Object.prototype.hasOwnProperty.call(args.pending, key),
  );
}
