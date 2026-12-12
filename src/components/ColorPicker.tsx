import { PLAYER_COLOR_SWATCHES, normalizeHexColor } from "../lib/playerColor";

type Props = {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
};

export function ColorPicker({ value, onChange, id }: Props) {
  const current = normalizeHexColor(value) ?? value;

  return (
    <div className="color-picker">
      <div className="color-picker__swatches" role="listbox" aria-label="Color">
        {PLAYER_COLOR_SWATCHES.map((swatch) => {
          const on = swatch.toLowerCase() === current.toLowerCase();
          return (
            <button
              key={swatch}
              type="button"
              role="option"
              aria-selected={on}
              className={on ? "color-swatch is-on" : "color-swatch"}
              style={{ background: swatch }}
              title={swatch}
              onClick={() => onChange(swatch)}
            />
          );
        })}
      </div>
      <label className="color-picker__custom field">
        <span>Custom</span>
        <div className="color-picker__custom-row">
          <input
            id={id}
            type="color"
            value={normalizeHexColor(current) ?? "#1a1a1a"}
            onChange={(e) => onChange(e.target.value)}
            aria-label="Custom color"
          />
          <input
            type="text"
            value={current}
            spellCheck={false}
            onChange={(e) => {
              const next = normalizeHexColor(e.target.value);
              if (next) onChange(next);
              else onChange(e.target.value);
            }}
            placeholder="#1a1a1a"
          />
        </div>
      </label>
    </div>
  );
}
