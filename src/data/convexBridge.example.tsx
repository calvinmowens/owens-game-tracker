/**
 * Example only — copy patterns into main.tsx / a ConvexDataProvider
 * after `npx convex dev` has written VITE_CONVEX_URL and regenerated api.
 *
 * import { ConvexProvider, ConvexReactClient, useQuery, useMutation } from "convex/react";
 * import { api } from "../../convex/_generated/api";
 *
 * const client = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL!);
 *
 * // Reads stay live via websocket subscriptions:
 * const games = useQuery(api.games.list);
 * const createScore = useMutation(api.scores.create);
 */
export {};
