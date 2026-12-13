import { groupScoreComponents } from "../lib/componentScores";
import { ScoreNumberInput } from "./ScoreNumberInput";

type Props = {
  components: string[];
  values: Record<string, number | undefined>;
  onChange: (component: string, value: number) => void;
};

/** Score inputs for a player — groups Hand & Foot rounds under headings. */
export function ComponentScoreFields({
  components,
  values,
  onChange,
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
            {group.fields.map(({ key, label }) => (
              <label key={key} className="field">
                <span>{label}</span>
                <ScoreNumberInput
                  value={values[key]}
                  onValueChange={(n) => onChange(key, n)}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
