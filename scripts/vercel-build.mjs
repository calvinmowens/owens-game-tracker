#!/usr/bin/env node
/**
 * Vercel build entry: deploys Convex schema/functions when CONVEX_DEPLOY_KEY
 * is set, then builds the Vite app. Without the key, runs a normal build so
 * local/preview still works.
 *
 * Production Convex deploys on merge to main are owned by
 * `.github/workflows/convex-deploy.yml`. This script still deploys when a
 * Vercel Production CONVEX_DEPLOY_KEY is present. Preview builds never use a
 * production deploy key, so a Preview env var cannot push schema to prod.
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

const deployKey = process.env.CONVEX_DEPLOY_KEY?.trim() ?? "";
const hasDeployKey = Boolean(deployKey);
const vercelEnv = process.env.VERCEL_ENV?.trim() ?? "";
const isProductionDeployKey = deployKey.startsWith("prod:");
const skipPreviewProdKey = vercelEnv === "preview" && isProductionDeployKey;

if (hasDeployKey && skipPreviewProdKey) {
  console.warn(
    "Skipping Convex deploy: a production CONVEX_DEPLOY_KEY must not run on Vercel Preview. Building frontend only.",
  );
  run("npm", ["run", "build"]);
} else if (hasDeployKey) {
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
} else {
  console.warn(
    "CONVEX_DEPLOY_KEY not set — building frontend only. Production Convex is deployed by the GitHub Action on push to main when repository secret CONVEX_DEPLOY_KEY is set.",
  );
  run("npm", ["run", "build"]);
}
