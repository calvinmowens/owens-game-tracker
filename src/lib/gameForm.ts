import type { GameInput } from "../data/types";

/** Normalize manage-games form values before create/update. */
export function prepareGameInput(form: GameInput): GameInput | null {
  const components = form.components.map((c) => c.trim()).filter(Boolean);
  const tiebreakerComponent =
    form.tiebreakerComponent &&
    components.includes(form.tiebreakerComponent)
      ? form.tiebreakerComponent
      : undefined;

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
    tiebreakerComponent,
  };

  if (!cleaned.name || cleaned.components.length === 0) return null;
  return cleaned;
}