import { useState, type FormEvent, type ReactNode } from "react";
import { APP_DISPLAY_NAME } from "../brand";
import { COUPLE_PHOTO } from "../data/playerPhotos";
import {
  checkPassword,
  isGateEnabled,
  isUnlocked,
  rememberUnlock,
} from "../lib/passwordGate";

type Props = { children: ReactNode };

/**
 * Light client-side gate. Skipped when VITE_APP_PASSWORD is unset.
 * Not real security — password is embedded in the Vite bundle.
 */
export function PasswordGate({ children }: Props) {
  const [unlocked, setUnlocked] = useState(() => isUnlocked());
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isGateEnabled() || unlocked) {
    return <>{children}</>;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const ok = await checkPassword(password);
      if (!ok) {
        setError("Incorrect password.");
        return;
      }
      rememberUnlock();
      setUnlocked(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gate">
      <div className="gate__card">
        <img
          className="gate__photo"
          src={COUPLE_PHOTO}
          alt="Calvin and Jenna"
          width={960}
          height={720}
        />
        <div className="gate__copy">
          <h1 className="gate__title">{APP_DISPLAY_NAME}</h1>
          <p className="gate__lede">Enter the household password to continue.</p>
        </div>
        <form className="gate__form" onSubmit={onSubmit}>
          <label className="field">
            <span className="visually-hidden">Password</span>
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <p className="banner banner--error">{error}</p>}
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>
      </div>
    </div>
  );
}
