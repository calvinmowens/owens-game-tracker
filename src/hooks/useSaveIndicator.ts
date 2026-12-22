import { useEffect, useRef, useState } from "react";

export type SaveIndicatorLabel = "Saved" | "Saving...";

export const SAVE_INDICATOR_SHOW_DELAY_MS = 180;

export const SAVE_INDICATOR_MIN_SAVING_MS = 400;

export function useSaveIndicator(busy: boolean): SaveIndicatorLabel {
  const [label, setLabel] = useState<SaveIndicatorLabel>("Saved");
  const showTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingShownAt = useRef<number | null>(null);

  useEffect(() => {
    if (busy) {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
      if (label === "Saving...") return;
      if (showTimer.current) return;
      showTimer.current = setTimeout(() => {
        showTimer.current = null;
        savingShownAt.current = Date.now();
        setLabel("Saving...");
      }, SAVE_INDICATOR_SHOW_DELAY_MS);
      return;
    }

    if (showTimer.current) {
      clearTimeout(showTimer.current);
      showTimer.current = null;
    }
    if (label !== "Saving...") {
      setLabel("Saved");
      return;
    }
    const shownAt = savingShownAt.current ?? Date.now();
    const wait = Math.max(
      0,
      SAVE_INDICATOR_MIN_SAVING_MS - (Date.now() - shownAt),
    );
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null;
      savingShownAt.current = null;
      setLabel("Saved");
    }, wait);

    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
        hideTimer.current = null;
      }
    };
  }, [busy, label]);

  useEffect(() => {
    return () => {
      if (showTimer.current) clearTimeout(showTimer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  return label;
}

export function formatOtherPlayersActive(count: number): string {
  if (count <= 0) return "";
  if (count === 1) return " · 1 other player active";
  return ` · ${count} other players active`;
}
