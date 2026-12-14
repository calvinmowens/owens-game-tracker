const STORAGE_KEY = "game-score-tracker:device-session-id";

/** Stable anonymous per-browser session id for score-screen presence. */
export function getDeviceSessionId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && existing.length > 0 && existing.length <= 128) {
      return existing;
    }
    const next = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, next);
    return next;
  } catch {
    // Private mode / blocked storage — ephemeral id for this page load.
    return crypto.randomUUID();
  }
}
