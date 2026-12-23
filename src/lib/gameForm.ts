import { normalizeTiebreakerComponents } from "../../convex/winners";
import type { GameInput } from "../data/types";

export function prepareGameInput(form: GameInput): GameInput | null {
  const components = form.components.map((c) => c.trim()).filter(Boolean);

  const cleaned: GameInput = {
    ...form,
    name: form.name.trim(),
    components,
    notes: form.notes?.trim() || undefined,
    avgPlayMinutes:
      form.avgPlayMinutes && form.avgPlayMinutes > 0
        ? Math.round(form.avgPlayMinutes)
        : undefined,
    instantVictories: (form.instantVictories ?? [])
      .map((s) => s.trim())
      .filter(Boolean),
    tiebreakerComponents: normalizeTiebreakerComponents(
      components,
      form.tiebreakerComponents,
    ),
  };

  if (!cleaned.name || cleaned.components.length === 0) return null;
  return cleaned;
}
