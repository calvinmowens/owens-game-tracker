import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
} from "react";

type Props = {
  id?: string;
  value: number | undefined;
  onValueChange: (next: number) => void;
  /** When true, show a +/- control for mobile keyboards without a minus key. */
  allowNegative?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  /** Brief highlight when another device updated this cell. */
  highlighted?: boolean;
};

/** Digits only, optional leading minus. Empty / lone "-" → 0 for totals. */
export function sanitizeScoreText(raw: string, allowNegative = true): string {
  let s = raw.replace(/[^\d-]/g, "");
  if (!allowNegative) {
    s = s.replace(/-/g, "");
  } else {
    const neg = s.startsWith("-");
    s = (neg ? "-" : "") + s.replace(/-/g, "");
  }
  // Keep at most one leading minus; strip other junk already handled.
  if (s.startsWith("--")) s = "-" + s.replace(/-/g, "");
  return s;
}

export function parseScoreRaw(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "-") return 0;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : 0;
}

/**
 * Plain text score field — no type=number spinners / wheel changes.
 * Empty with placeholder "0"; empty treated as 0 in totals.
 */
export function ScoreNumberInput({
  id,
  value,
  onValueChange,
  allowNegative = true,
  onFocus,
  onBlur,
  highlighted = false,
}: Props) {
  const [text, setText] = useState(() =>
    value === undefined || value === 0 ? "" : String(value),
  );
  const focusedRef = useRef(false);

  // Sync from parent when not focused (resume hydrate / live remote updates).
  // Skip while focused so typing "-" / partial input is not wiped.
  useEffect(() => {
    if (focusedRef.current) return;
    setText(value === undefined || value === 0 ? "" : String(value));
  }, [value]);

  function commit(raw: string) {
    const cleaned = sanitizeScoreText(raw, allowNegative);
    setText(cleaned);
    onValueChange(parseScoreRaw(cleaned));
  }

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    commit(e.target.value);
  }

  function onPaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text");
    commit(pasted);
  }

  function toggleSign() {
    if (!allowNegative) return;
    if (text === "" || text === "0" || text === "-") {
      commit(text.startsWith("-") ? "" : "-");
      return;
    }
    if (text.startsWith("-")) {
      commit(text.slice(1));
    } else {
      commit(`-${text}`);
    }
  }

  return (
    <div
      className={
        highlighted ? "score-number score-number--flash" : "score-number"
      }
    >
      <input
        id={id}
        className="score-number__input"
        type="text"
        inputMode="decimal"
        pattern="-?[0-9]*"
        placeholder="0"
        value={text}
        onChange={onChange}
        onPaste={onPaste}
        onFocus={() => {
          focusedRef.current = true;
          onFocus?.();
        }}
        onBlur={() => {
          focusedRef.current = false;
          setText(value === undefined || value === 0 ? "" : String(value));
          onBlur?.();
        }}
        onWheel={(e) => e.currentTarget.blur()}
        autoComplete="off"
        enterKeyHint="next"
      />
      {allowNegative && (
        <button
          type="button"
          className="score-number__sign"
          onClick={toggleSign}
          aria-label={
            text.startsWith("-") ? "Make positive" : "Make negative"
          }
          title="+/-"
        >
          +/−
        </button>
      )}
    </div>
  );
}
