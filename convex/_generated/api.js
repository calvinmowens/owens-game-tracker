/* Placeholder until `npx convex dev` regenerates this file. */
export const api = anyApi();
export const internal = anyApi();
export const components = {};

function anyApi() {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop === "string" && prop.startsWith("_")) return undefined;
        return anyApi();
      },
    },
  );
}
