export {
  HAND_FOOT_ROUNDS,
  handFootComponentNames,
  isHandFootSplitComponents,
  normalizeComponentScores,
} from "../../convex/componentKeys";

export type ComponentGroup = {
  heading?: string;
  fields: Array<{ key: string; label: string }>;
};

export function groupScoreComponents(components: string[]): ComponentGroup[] {
  const byRound = new Map<string, Array<{ key: string; label: string }>>();
  const plain: Array<{ key: string; label: string }> = [];

  for (const key of components) {
    const match = /^(Round \d+)\s+(.+)$/.exec(key);
    if (match) {
      const heading = match[1]!;
      const label = match[2]!;
      const list = byRound.get(heading) ?? [];
      list.push({ key, label });
      byRound.set(heading, list);
    } else {
      plain.push({ key, label: key });
    }
  }

  if (byRound.size === 0) return [{ fields: plain }];

  const ordered: ComponentGroup[] = [];
  const seen = new Set<string>();
  for (const key of components) {
    const match = /^(Round \d+)\s+/.exec(key);
    if (!match) continue;
    const heading = match[1]!;
    if (seen.has(heading)) continue;
    seen.add(heading);
    ordered.push({ heading, fields: byRound.get(heading)! });
  }
  if (plain.length > 0) ordered.push({ fields: plain });
  return ordered;
}
