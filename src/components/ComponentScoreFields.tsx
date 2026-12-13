import { groupScoreComponents } from "../lib/componentScores";
import { ScoreNumberInput } from "./ScoreNumberInput";

type Props = {
  components: string[];
  values: Record<string, number | undefined>;
  onChange: (component: string, value: number) => void;
  onFocusCell?: (component: string) => void;
  onBlurCell?: () => void;
  isHighlighted?: (component: string) => boolean;
};

/** Score inputs for a player — groups Hand & Foot rounds under headings. */
export function ComponentScoreFields({
  components,
  values,
  onChange,
  onFocusCell,
  onBlurCell,
  isHighlighted,
}: Props) {
  const groups = groupScoreComponents(components);

  return (
    <div className="component-groups">
      {groups.map((group) => (
        <div
          key={group.heading ?? group.fields.map((f) => f.key).join("|")}
          className="component-group"
        >
          {group.heading && (
            <h3 className="component-group__title">{group.heading}</h3>
          )}
          <div className="component-grid">
            {group.fields.map(({ key, label }) => {
              const negativeHint = key === "Negative opponent effects";
              return (
                <label key={key} className="field">
                  <span>
                    {label}
                    {negativeHint ? (
                      <span className="field-hint"> (enter as negative)</span>
                    ) : null}
                  </span>
                  <ScoreNumberInput
                    value={values[key]}
                    onValueChange={(n) => onChange(key, n)}
                    allowNegative
                    onFocus={() => onFocusCell?.(key)}
                    onBlur={() => onBlurCell?.()}
                    highlighted={isHighlighted?.(key) ?? false}
                  />
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
