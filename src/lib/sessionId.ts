const STORAGE_KEY = "game-score-tracker:device-session-id";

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

    return crypto.randomUUID();
  }
}
