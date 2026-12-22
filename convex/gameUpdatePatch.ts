import type { Doc } from "./_generated/dataModel";

/** Args accepted by `games.update` (without gameId). */
export type GameUpdatePatchArgs = {
  name?: string;
  components?: string[];
  minPlayers?: number;
  maxPlayers?: number;
  winnerRule?: "highest" | "lowest";
  tiebreakerComponent?: string | null;
  notes?: string;
  imageUrl?: string;
  accentColor?: string;
  avgPlayMinutes?: number;
  instantVictories?: string[];
};

type GameDoc = Pick<Doc<"games">, "components" | "tiebreakerComponent">;

function normalizeComponents(components: string[]): string[] {
  return components.map((c) => c.trim()).filter(Boolean);
}

function resolveTiebreakerForComponents(
  raw: string | null | undefined,
  components: string[],
): string | undefined {
  if (raw === null || raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const names = normalizeComponents(components);
  return names.includes(trimmed) ? trimmed : undefined;
}

/**
 * Build a Convex `patch` for games.update: drop undefined/null args, never write
 * `null` for tiebreaker (schema is optional string only), and keep tiebreaker
 * in sync when component lists change.
 */
export function buildGameUpdatePatch(
  existing: GameDoc,
  patch: GameUpdatePatchArgs,
): Partial<Doc<"games">> {
  const components = normalizeComponents(
    patch.components ?? existing.components,
  );
  const withNormalizedComponents = patch.components
    ? { ...patch, components }
    : patch;

  const cleaned = Object.fromEntries(
    Object.entries(withNormalizedComponents).filter(([key, value]) => {
      if (key === "tiebreakerComponent") return false;
      return value !== undefined && value !== null;
    }),
  ) as Partial<Doc<"games">>;

  if ("tiebreakerComponent" in withNormalizedComponents) {
    const resolved = resolveTiebreakerForComponents(
      withNormalizedComponents.tiebreakerComponent,
      components,
    );
    if (
      withNormalizedComponents.tiebreakerComponent === null ||
      resolved === undefined
    ) {
      cleaned.tiebreakerComponent = undefined;
    } else {
      cleaned.tiebreakerComponent = resolved;
    }
  } else if (
    withNormalizedComponents.components &&
    existing.tiebreakerComponent &&
    !components.includes(existing.tiebreakerComponent.trim())
  ) {
    cleaned.tiebreakerComponent = undefined;
  }

  return cleaned;
}

/** Normalize tiebreaker on create (mutation args allow null). */
export function tiebreakerForInsert(
  components: string[],
  tiebreakerComponent: string | null | undefined,
): string | undefined {
  return resolveTiebreakerForComponents(tiebreakerComponent, components);
}