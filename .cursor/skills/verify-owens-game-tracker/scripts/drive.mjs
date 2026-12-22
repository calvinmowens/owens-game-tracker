#!/usr/bin/env node
/**
 * Verification scaffolding — Playwright driver for Owens Family Game Score Tracker.
 * Uses system Chrome (channel: "chrome"). Isolated browser profile per run.
 * Does not change product behavior.
 *
 *   node scripts/drive.mjs doctor --url http://127.0.0.1:5173/
 *   node scripts/drive.mjs --feature score-a-game --url http://127.0.0.1:5173/ --out ../artifacts/RUN_ID
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SKILL_DIR = resolve(SCRIPT_DIR, "..");
const APP_TITLE = "Owens Family Game Score Tracker";
const STORAGE_KEY = "game-score-tracker:v5-player-colors";
const PROOF_GAME = "Jaipur";

function arg(name, fallback = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

function hasFlag(name) {
  return process.argv.includes(name) || process.argv.includes(`--${name}`);
}

async function launchBrowser() {
  const userDataDir = join(
    SKILL_DIR,
    ".run",
    `chrome-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  );
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: "chrome",
    headless: true,
    viewport: { width: 390, height: 844 },
    args: ["--disable-dev-shm-usage"],
  });
  const page = context.pages()[0] || (await context.newPage());
  return { context, page, userDataDir };
}

async function waitApp(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Games", level: 1 }).waitFor({
    timeout: 15_000,
  });
}

async function readStore(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return { games: 0, players: 0, scores: 0, raw: null };
    const db = JSON.parse(raw);
    return {
      games: db.games?.length ?? 0,
      players: db.players?.length ?? 0,
      scores: db.scores?.length ?? 0,
      scoreStatuses: (db.scores ?? []).map((s) => s.status ?? "completed"),
      scoreGames: (db.scores ?? []).map((s) => s.gameId),
      raw,
    };
  }, STORAGE_KEY);
}

async function doctor(url) {
  const { context, page } = await launchBrowser();
  try {
    await waitApp(page, url);
    const demo = page.getByText("Demo mode (localStorage)");
    if (!(await demo.isVisible())) {
      throw new Error(
        "Demo-mode banner missing. This instance may be Convex-backed. Refuse to mutate it unless VERIFY_ALLOW_CONVEX=1 and the operator knows the deployment.",
      );
    }
    const unlock = page.getByRole("button", { name: "Unlock" });
    if (await unlock.isVisible().catch(() => false)) {
      throw new Error("Password gate is up. Launch helper must unset VITE_APP_PASSWORD.");
    }
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const label of ["Games", "In progress", "Analytics", "Log", "Settings"]) {
      await nav.getByRole("link", { name: label }).waitFor();
    }
    await page.getByRole("button", { name: new RegExp(PROOF_GAME) }).waitFor();
    const store = await readStore(page);
    if (store.games < 1 || store.players < 2) {
      throw new Error(
        `Seed incomplete: games=${store.games} players=${store.players}. Demo seed should include catalog + Jenna/Calvin.`,
      );
    }
    const title = await page.title();
    if (title !== APP_TITLE) {
      throw new Error(`document.title is ${JSON.stringify(title)}, expected ${APP_TITLE}`);
    }
    console.log(
      JSON.stringify(
        {
          ok: true,
          url,
          title,
          mode: "local-demo",
          passwordGate: false,
          games: store.games,
          players: store.players,
          scores: store.scores,
        },
        null,
        2,
      ),
    );
  } finally {
    await context.close();
  }
}

async function fillScore(section, label, value) {
  // The +/- control lives inside the <label>, so the textbox accessible
  // name is "{component} Make negative" (see ScoreNumberInput + ComponentScoreFields).
  const field = section.getByRole("textbox", { name: `${label} Make negative` });
  await field.scrollIntoViewIfNeeded();
  await field.click();
  await field.press("ControlOrMeta+A");
  await field.press("Backspace");
  await field.pressSequentially(String(value), { delay: 20 });
  await field.blur();
}

async function driveScoreAGame(page, outDir) {
  const steps = [];
  const shot = async (name) => {
    const file = `${name}.png`;
    await page.screenshot({ path: join(outDir, file), fullPage: true });
    return file;
  };

  await page.getByRole("heading", { name: "Games", level: 1 }).waitFor();
  await page.getByRole("navigation", { name: "Main" }).waitFor();
  const before = await readStore(page);
  steps.push({
    action: "open Games catalog",
    route: "/",
    screenshot: await shot("01-games-catalog"),
    store: { scores: before.scores },
  });

  await page.getByRole("button", { name: new RegExp(PROOF_GAME) }).click();
  await page.getByRole("heading", { name: PROOF_GAME, level: 1 }).waitFor();
  await page.getByRole("button", { name: "Submit score" }).waitFor();
  const submit = page.getByRole("button", { name: "Submit score" });
  if (!(await submit.isDisabled())) {
    throw new Error("Submit score should be disabled before any score input on a new game.");
  }
  steps.push({
    action: `tap ${PROOF_GAME} on Games`,
    route: "/log/:gameId",
    heading: PROOF_GAME,
    submitDisabled: true,
    screenshot: await shot("02-new-score-empty"),
  });

  const jenna = page.locator("section.score-block").filter({
    has: page.getByRole("button", { name: /Jenna, Total:/ }),
  });
  const calvin = page.locator("section.score-block").filter({
    has: page.getByRole("button", { name: /Calvin, Total:/ }),
  });
  await fillScore(jenna, "Round 1", "87");
  await fillScore(calvin, "Round 1", "41");
  await jenna.getByRole("button", { name: /Jenna, Total: 87/ }).waitFor();
  await calvin.getByRole("button", { name: /Calvin, Total: 41/ }).waitFor();
  await page.getByText(/^Saved$/).waitFor({ timeout: 10_000 });
  await submit.waitFor({ state: "visible" });
  if (await submit.isDisabled()) {
    throw new Error("Submit score stayed disabled after entering scores (draft should exist).");
  }
  const afterDraft = await readStore(page);
  if (afterDraft.scores < before.scores + 1) {
    throw new Error(
      `Expected a new in-progress score in localStorage. before=${before.scores} after=${afterDraft.scores}`,
    );
  }
  steps.push({
    action: "enter Round 1 Jenna=87 Calvin=41 (first meaningful input creates draft)",
    saved: true,
    store: { scores: afterDraft.scores, statuses: afterDraft.scoreStatuses },
    screenshot: await shot("03-draft-after-round-1"),
  });

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "In progress" }).click();
  await page.getByRole("heading", { name: "In progress", level: 1 }).waitFor();
  await page.getByRole("button", { name: new RegExp(PROOF_GAME) }).waitFor();
  steps.push({
    action: "open In progress tab — draft visible",
    route: "/in-progress",
    screenshot: await shot("04-in-progress-draft"),
  });

  await page.getByRole("button", { name: new RegExp(PROOF_GAME) }).click();
  await page.getByRole("heading", { name: `Resume ${PROOF_GAME}`, level: 1 }).waitFor();
  await fillScore(jenna, "Round 2", "12");
  await fillScore(calvin, "Round 2", "9");
  await fillScore(jenna, "Round 3", "5");
  await fillScore(calvin, "Round 3", "20");
  await fillScore(jenna, "Round 4", "30");
  await fillScore(calvin, "Round 4", "4");
  await jenna.getByRole("button", { name: /Jenna, Total: 134/ }).waitFor();
  await calvin.getByRole("button", { name: /Calvin, Total: 74/ }).waitFor();
  steps.push({
    action: "resume draft and finish all four Jaipur rounds (Jenna 134, Calvin 74)",
    screenshot: await shot("05-resume-complete-rounds"),
  });

  await page.getByRole("button", { name: "Submit score" }).click();
  await page.getByRole("heading", { name: "Log", level: 1 }).waitFor();
  const card = page.locator(".history-card").filter({ hasText: PROOF_GAME });
  await card.waitFor();
  await card.getByText("134").waitFor();
  await card.getByText("74").waitFor();
  const afterSubmit = await readStore(page);
  const completed = afterSubmit.scoreStatuses.filter((s) => s !== "in_progress").length;
  if (completed < 1) {
    throw new Error(
      `Submit did not persist a completed score. statuses=${JSON.stringify(afterSubmit.scoreStatuses)}`,
    );
  }
  steps.push({
    action: "Submit score — land on Log with completed Jaipur",
    route: "/history",
    store: { scores: afterSubmit.scores, statuses: afterSubmit.scoreStatuses },
    screenshot: await shot("06-log-completed"),
  });

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Analytics" }).click();
  await page.getByRole("heading", { name: "Analytics", level: 1 }).waitFor();
  const total = page.getByRole("region", { name: "Total games played" });
  await total.locator(".stat-hero__value").waitFor();
  const played = (await total.locator(".stat-hero__value").innerText()).trim();
  if (played !== "1") {
    throw new Error(`Analytics Total games played expected 1, got ${JSON.stringify(played)}`);
  }
  await page.getByText("Wins").first().waitFor();
  steps.push({
    action: "Analytics shows Total games played = 1 after the completed Jaipur",
    route: "/analytics",
    screenshot: await shot("07-analytics-after-submit"),
  });

  return { feature: "score-a-game", proofGame: PROOF_GAME, steps, store: afterSubmit };
}

async function main() {
  const cmd = hasFlag("doctor") ? "doctor" : "drive";
  const url = arg("url", process.env.VERIFY_URL || "http://127.0.0.1:5173/");
  if (cmd === "doctor") {
    await doctor(url);
    return;
  }

  const feature = arg("feature", "score-a-game");
  const outDir = resolve(
    arg("out", join(SKILL_DIR, "artifacts", `run-${new Date().toISOString().replace(/[:.]/g, "-")}`)),
  );
  await mkdir(outDir, { recursive: true });

  if (feature !== "score-a-game") {
    throw new Error(
      `drive.mjs implements score-a-game. For ${feature}, follow features/${feature}.md with Playwright/CDP using the selectors in SKILL.md.`,
    );
  }

  const { context, page } = await launchBrowser();
  try {
    await waitApp(page, url);
    if (!(await page.getByText("Demo mode (localStorage)").isVisible())) {
      throw new Error("Refuse to mutate a non-demo instance. See SKILL.md Isolate.");
    }
    let result;
    try {
      result = await driveScoreAGame(page, outDir);
    } catch (err) {
      await mkdir(outDir, { recursive: true });
      await page.screenshot({ path: join(outDir, "FAIL.png"), fullPage: true }).catch(() => {});
      throw err;
    }
    const proofPath = join(outDir, "proof.json");
    await writeFile(
      proofPath,
      JSON.stringify(
        {
          app: APP_TITLE,
          url,
          feature: result.feature,
          started: new Date().toISOString(),
          viewport: "390x844",
          steps: result.steps,
          localStorageKey: STORAGE_KEY,
          scoresAfter: result.store.scores,
          statusesAfter: result.store.scoreStatuses,
        },
        null,
        2,
      ),
    );
    console.log(
      JSON.stringify({ ok: true, feature, outDir, proof: proofPath, screenshots: result.steps.map((s) => s.screenshot) }, null, 2),
    );
  } finally {
    await context.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
