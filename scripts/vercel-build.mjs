#!/usr/bin/env node
/**
 * Vercel build entry: deploys Convex schema/functions when CONVEX_DEPLOY_KEY
 * is set, then builds the Vite app. Without the key, runs a normal build so
 * local/preview still works.
 */
import { spawnSync } from "node:child_process";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env,
    shell: false,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const hasDeployKey = Boolean(process.env.CONVEX_DEPLOY_KEY?.trim());

if (hasDeployKey) {
  console.log("CONVEX_DEPLOY_KEY present — deploying Convex then building…");
  run("npx", [
    "convex",
    "deploy",
    "--cmd",
    "npm run build",
    "--cmd-url-env-var-name",
    "VITE_CONVEX_URL",
    "--yes",
  ]);
  // Refresh seed games/players after deploy so prod picks up catalog changes
  // (e.g. Hand & Foot labels) without a manual `convex run seed:seedAll`.
  console.log("Seeding Convex catalog…");
  run("npx", ["convex", "run", "seed:seedAll"]);
} else {
  console.warn(
    "CONVEX_DEPLOY_KEY not set — building frontend only. Player color/schema changes will not reach Convex until you run `npx convex deploy` or add the deploy key in Vercel.",
  );
  run("npm", ["run", "build"]);
}
