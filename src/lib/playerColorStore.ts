/** Client-side color overlay until Convex schema/deploy includes `color`. */
const KEY = "owens-player-colors:v1";

type Store = Record<string, string>;

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Store;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function write(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export function getStoredPlayerColor(playerId: string): string | undefined {
  return read()[playerId];
}

export function setStoredPlayerColor(playerId: string, color: string) {
  const next = { ...read(), [playerId]: color };
  write(next);
}

export function clearStoredPlayerColor(playerId: string) {
  const next = { ...read() };
  delete next[playerId];
  write(next);
}

/** All locally cached colors (used to push up once Convex accepts `color`). */
export function listStoredPlayerColors(): Store {
  return read();
}

/** True when Convex rejected an unexpected/unknown `color` argument. */
export function isUnknownColorArgError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /color/i.test(msg) && /(?:ArgumentValidation|Unexpected|extra|unknown|Validator)/i.test(msg);
}
