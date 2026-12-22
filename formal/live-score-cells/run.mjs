#!/usr/bin/env node
/**
 * One-command check for LiveScoreCells.
 *
 * 1. Assert convex/scores.ts setComponentScore (and the localStore mirror)
 *    still re-read the latest row and patch one cell.
 * 2. TLC on LiveScoreCells.cfg must pass (current code).
 * 3. TLC on LiveScoreCellsBroken.cfg must violate CellMatchesLastWrite
 *    (stale scores.update of a client snapshot).
 * 4. Vitest correspondence: the same actions on localApi.
 *
 * TLC: tla2tools.jar v1.8.0 (Clarke). Java 21+.
 */
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  unlinkSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "..", "..");
const TLC_VERSION = "1.8.0";
const TLC_URL = `https://github.com/tlaplus/tlaplus/releases/download/v${TLC_VERSION}/tla2tools.jar`;
/** Published sha1sum on the v1.8.0 release page (tla2tools.jar). */
const TLC_SHA1 = "1c51072ec63f25eeb1fc23c2b069f960c8f5b225";
const TOOLS_DIR = join(HERE, ".tools");
const JAR = join(TOOLS_DIR, `tla2tools-${TLC_VERSION}.jar`);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function sliceExport(src, name, nextNames) {
  const start = src.search(new RegExp(`export const ${name} = mutation`));
  if (start < 0) fail(`convex/scores.ts: missing export const ${name}`);
  let end = src.length;
  for (const next of nextNames) {
    const idx = src.indexOf(`export const ${next}`, start + 1);
    if (idx >= 0 && idx < end) end = idx;
  }
  return src.slice(start, end);
}

function mustInclude(body, needle, where) {
  if (!body.includes(needle)) {
    fail(`${where}: expected ${JSON.stringify(needle)}`);
  }
}

function mustNotInclude(body, needle, where) {
  if (body.includes(needle)) {
    fail(`${where}: must not contain ${JSON.stringify(needle)}`);
  }
}

function checkSource() {
  const scores = readFileSync(join(REPO, "convex/scores.ts"), "utf8");
  const setComponent = sliceExport(scores, "setComponentScore", [
    "setInstantVictory",
  ]);
  mustInclude(setComponent, "ctx.db.get(args.scoreId)", "setComponentScore");
  mustInclude(setComponent, "score.entries.map", "setComponentScore");
  mustInclude(
    setComponent,
    "if (entry.playerId !== args.playerId) return entry",
    "setComponentScore",
  );
  mustInclude(
    setComponent,
    "...entry.componentScores, [args.component]: value",
    "setComponentScore",
  );
  mustInclude(setComponent, "computeWinnerIds", "setComponentScore");
  mustNotInclude(setComponent, "args.entries", "setComponentScore");

  const setInstant = sliceExport(scores, "setInstantVictory", ["setPlayedAt"]);
  mustInclude(setInstant, "ctx.db.get(args.scoreId)", "setInstantVictory");
  mustInclude(
    setInstant,
    "entry.playerId === args.playerId ? args.label : null",
    "setInstantVictory",
  );

  const setPlayers = sliceExport(scores, "setPlayers", ["remapComponentKeys"]);
  mustInclude(setPlayers, "ctx.db.get(args.scoreId)", "setPlayers");
  mustInclude(setPlayers, "existing.get(String(playerId))", "setPlayers");

  const local = readFileSync(join(REPO, "src/data/localStore.ts"), "utf8");
  const localStart = local.indexOf("setScoreComponent(");
  const localEnd = local.indexOf("setScoreInstantVictory(", localStart);
  const localBody = local.slice(localStart, localEnd);
  mustInclude(localBody, "...entry.componentScores, [component]: safe", "localStore.setScoreComponent");
  mustInclude(
    localBody,
    "if (entry.playerId !== playerId) return entry",
    "localStore.setScoreComponent",
  );

  console.log("source shape: setComponentScore still latest-document RMW");
}

function sha1(buf) {
  return createHash("sha1").update(buf).digest("hex");
}

async function ensureTlc() {
  mkdirSync(TOOLS_DIR, { recursive: true });
  if (existsSync(JAR)) {
    const digest = sha1(readFileSync(JAR));
    if (digest === TLC_SHA1) return;
    fail(
      `cached ${JAR} sha1 ${digest} != pinned ${TLC_SHA1}; delete formal/live-score-cells/.tools and rerun`,
    );
  }
  console.log(`downloading TLC ${TLC_VERSION} from ${TLC_URL}`);
  const res = await fetch(TLC_URL, {
    redirect: "follow",
    headers: { "User-Agent": "owens-game-tracker-verify-live-score-cells" },
  });
  if (!res.ok || !res.body) {
    fail(`download failed: ${res.status} ${res.statusText}`);
  }
  await pipeline(Readable.fromWeb(res.body), createWriteStream(JAR));
  const digest = sha1(readFileSync(JAR));
  if (digest !== TLC_SHA1) {
    fail(`downloaded tla2tools.jar sha1 ${digest} != pinned ${TLC_SHA1}`);
  }
}

function javaBin() {
  try {
    execFileSync("java", ["-version"], { stdio: "pipe" });
    return "java";
  } catch {
    fail("java not found on PATH (need JRE 21+ for TLC)");
  }
}

function cleanupTlcTraces() {
  for (const name of readdirSync(HERE)) {
    if (name.includes("_TTrace_")) unlinkSync(join(HERE, name));
  }
}

function runTlc(config, { expectViolation }) {
  const java = javaBin();
  const args = [
    "-XX:+UseParallelGC",
    "-Dfile.encoding=UTF-8",
    "-cp",
    JAR,
    "tlc2.TLC",
    "-config",
    config,
    "-workers",
    "auto",
    "-cleanup",
    "LiveScoreCells.tla",
  ];
  console.log(`tlc ${config} (expect ${expectViolation ? "violation" : "pass"})`);
  const result = spawnSync(java, args, {
    cwd: HERE,
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  });
  const out = `${result.stdout ?? ""}\n${result.stderr ?? ""}`;
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");

  const violated = /Error: Invariant CellMatchesLastWrite is violated/.test(
    out,
  );
  const success = /Model checking completed\. No error has been found/.test(
    out,
  );

  if (expectViolation) {
    if (!violated) {
      fail(
        `${config}: expected CellMatchesLastWrite violation (property cannot fail)`,
      );
    }
    console.log("broken variant: CellMatchesLastWrite violated as required");
    cleanupTlcTraces();
    return;
  }
  if (!success || result.status !== 0) {
    fail(`${config}: expected a clean TLC pass`);
  }
  console.log("current code: TLC pass");
}

function runCorrespondence() {
  console.log("vitest correspondence");
  const vitest = join(REPO, "node_modules", ".bin", "vitest");
  if (!existsSync(vitest)) {
    fail("node_modules/.bin/vitest missing; run npm install");
  }
  execFileSync(
    vitest,
    ["run", "formal/live-score-cells/correspondence.test.ts"],
    { cwd: REPO, stdio: "inherit" },
  );
}

const javaVersion = spawnSync("java", ["-version"], { encoding: "utf8" });
const versionText = `${javaVersion.stderr ?? javaVersion.stdout ?? ""}`;
console.log(
  `java: ${versionText.trim().split("\n")[0]}  tlc: tla2tools ${TLC_VERSION}`,
);

checkSource();
await ensureTlc();
runTlc("LiveScoreCells.cfg", { expectViolation: false });
runTlc("LiveScoreCellsBroken.cfg", { expectViolation: true });
runCorrespondence();
console.log("verify-live-score-cells: ok");
