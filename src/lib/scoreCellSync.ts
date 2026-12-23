

export type ScoreValues = Record<string, Record<string, number | undefined>>;

export type FocusedScoreCell = {
  playerId: string;
  component: string;
};

export function scoreCellKey(playerId: string, component: string): string {
  return `${playerId}\0${component}`;
}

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

export function mergeLiveScoreValues(args: {
  serverValues: ScoreValues;
  localValues: ScoreValues;
  focused: FocusedScoreCell | null;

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
    if (server === value) continue;
    next[key] = value;
  }
  return next;
}

export function pendingMapsEqual(
  a: Readonly<Record<string, number>>,
  b: Readonly<Record<string, number>>,
): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => a[key] === b[key]);
}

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
