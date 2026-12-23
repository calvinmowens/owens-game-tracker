/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as componentKeys from "../componentKeys.js";
import type * as games from "../games.js";
import type * as importHistorical from "../importHistorical.js";
import type * as playerOrder from "../playerOrder.js";
import type * as players from "../players.js";
import type * as presence from "../presence.js";
import type * as scores from "../scores.js";
import type * as seed from "../seed.js";
import type * as winners from "../winners.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  componentKeys: typeof componentKeys;
  games: typeof games;
  importHistorical: typeof importHistorical;
  playerOrder: typeof playerOrder;
  players: typeof players;
  presence: typeof presence;
  scores: typeof scores;
  seed: typeof seed;
  winners: typeof winners;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
