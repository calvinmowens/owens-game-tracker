const STORAGE_KEY = "owens-game-tracker:unlocked";

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Password from VITE_APP_PASSWORD. Unset/empty → gate disabled. */
export function configuredAppPassword(): string | null {
  const raw = import.meta.env.VITE_APP_PASSWORD;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed === "" ? null : trimmed;
}

export function isGateEnabled(): boolean {
  return configuredAppPassword() !== null;
}

export function isUnlocked(): boolean {
  if (!isGateEnabled()) return true;
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberUnlock(): void {
  try {
    localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // ignore quota / private mode
  }
}

export function clearUnlock(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export async function checkPassword(candidate: string): Promise<boolean> {
  const expected = configuredAppPassword();
  if (!expected) return true;
  const [a, b] = await Promise.all([
    sha256Hex(candidate),
    sha256Hex(expected),
  ]);
  return a === b;
}
