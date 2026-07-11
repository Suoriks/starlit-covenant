const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const outDir = path.resolve(root, process.env.STARLIT_SCREENSHOT_OUT_DIR || path.join("store_assets", "screenshots"));
const baseUrl = process.env.STARLIT_SCREENSHOT_URL || "http://127.0.0.1:5174";

async function main() {
  await fs.mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await resetShowcaseState(page);
  await clickByText(page, "^EN$");
  await menuShot(page, "09_language_switch_menu.png");
  await clickByText(page, "^RU$");
  await shot(page, "04_campaign_route.png");

  await seedBossShowcase(page);
  await page.locator(".confrontation-actions .primary-action").first().click();
  await page.locator(".vn-scene").waitFor({ state: "visible", timeout: 3_000 });
  await shot(page, "05_visual_novel_confrontation.png");
  await drainVisualNovel(page);
  await page.locator(".combat-grid").waitFor({ state: "visible", timeout: 5_000 });
  await clickCard(page, "Слабое место");
  await clickCard(page, "Лунный Разрез");
  await shot(page, "01_boss_combat_result.png");

  await clickByText(page, "Archive|Архив");
  await shot(page, "02_memory_rewrite_consequence.png");

  await clickByText(page, "Коллекция");
  await shot(page, "03_collection_deckbuilder.png");

  await clickByText(page, "Операции");
  await clickByText(page, "Стабилизировать");
  await shot(page, "06_operation_reward_payoff.png");

  await clickByText(page, "Коллекция");
  await shot(page, "07_character_trust.png", "character-shot");

  await clickByText(page, "Магазин");
  await shot(page, "08_supporter_cosmetics.png");

  await browser.close();

  if (errors.length > 0) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
    return;
  }

  console.log(`Captured screenshots -> ${outDir}`);
}

async function clickByText(page, name) {
  await page.evaluate(() => document.body.classList.remove("store-shot"));
  await page.getByRole("button", { name: new RegExp(name) }).first().click();
  await page.waitForTimeout(180);
}

async function clickCard(page, name) {
  await page.evaluate(() => document.body.classList.remove("store-shot"));
  await page.getByRole("button", { name: new RegExp(name) }).first().click();
  await page.waitForTimeout(240);
}

async function resetShowcaseState(page) {
  await drainVisualNovel(page);
  await clickByText(page, "Сброс|Reset");
  const confirmation = page.locator(".reset-confirm-modal .danger-action").first();
  await confirmation.waitFor({ state: "visible", timeout: 3_000 });
  await confirmation.click();
  await page.waitForTimeout(180);
  await drainVisualNovel(page);
  await clickIfVisible(page, page.locator(".tutorial-panel .ghost-action").first());
  await clickIfVisible(page, page.locator(".undo-reset-toast .icon-button").first());
}

async function drainVisualNovel(page) {
  for (let step = 0; step < 12; step += 1) {
    const scene = page.locator(".vn-scene").first();
    if (!(await scene.isVisible().catch(() => false))) {
      return;
    }
    const skip = scene.locator(".vn-scene__skip").first();
    const primary = scene.locator(".vn-scene__button--primary").first();
    const target = (await skip.isVisible().catch(() => false)) ? skip : primary;
    await target.click();
    await page.waitForTimeout(120);
  }
  throw new Error("Visual-novel overlay did not close after 12 actions.");
}

async function clickIfVisible(page, locator) {
  if (await locator.isVisible().catch(() => false)) {
    await locator.click();
    await page.waitForTimeout(120);
    return true;
  }
  return false;
}

async function seedBossShowcase(page) {
  await page.evaluate(() => {
    const saveKey = "starlit-covenant-save-v1";
    const raw = window.localStorage.getItem(saveKey);
    if (!raw) {
      throw new Error("No save found to seed showcase state.");
    }
    const parsed = JSON.parse(raw);
    const account = parsed?.account ?? parsed;
    account.tutorialStep = 4;
    account.tutorialCompleted = true;
    account.campaignIndex = 9;
    account.completedNodes = [
      "node_01_duelist",
      "node_02_drone",
      "node_03_doll",
      "node_04_ninja",
      "node_05_golem",
      "node_06_observatory",
      "node_07_witch",
      "node_08_sister",
      "node_09_signal"
    ];
    account.completedEncounters = [
      "street_duelist",
      "scout_drone",
      "possessed_doll",
      "neon_ninja",
      "archive_golem",
      "mirror_witch",
      "comet_sister"
    ];
    account.collection = {
      yuna: { copies: 1, level: 3, trust: 3 },
      karen: { copies: 1, level: 3, trust: 2 },
      mira: { copies: 1, level: 2, trust: 3 },
      vesta: { copies: 1, level: 2, trust: 2 },
      rin: { copies: 1, level: 2, trust: 2 },
      sera: { copies: 1, level: 2, trust: 2 },
      iris: { copies: 1, level: 1, trust: 1 }
    };
    account.cardInventory = {
      weak_spot: 2,
      spark: 2,
      lunar_cut: 2,
      mist_seal: 2,
      barrier: 2,
      quick_slash: 4,
      guard_stance: 4,
      concentration: 2,
      respite: 2,
      dash: 1
    };
    account.deck = [
      { cardId: "weak_spot", count: 2 },
      { cardId: "spark", count: 2 },
      { cardId: "lunar_cut", count: 2 },
      { cardId: "mist_seal", count: 2 },
      { cardId: "barrier", count: 2 }
    ];
    account.stella = 420;
    account.crystals = 3200;
    account.tickets = 6;
    account.memorySigils = 80;
    account.pity = 89;
    account.tenCounter = 4;
    account.pullHistory = [];
    account.stats = {
      ...account.stats,
      battlesWon: 8,
      bossesDefeated: 1,
      cardsPlayed: 38,
      summons: 3,
      cardsAdded: 4,
      eventsResolved: 2
    };
    if (parsed?.account) {
      parsed.account = account;
      window.localStorage.setItem(saveKey, JSON.stringify(parsed));
    } else {
      window.localStorage.setItem(saveKey, JSON.stringify(account));
    }
  });
  await page.reload({ waitUntil: "networkidle" });
}

async function shot(page, file, extraClass) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(80);
  await page.evaluate((className) => {
    document.body.classList.add("store-shot");
    if (className) {
      document.body.classList.add(className);
    }
  }, extraClass);
  await page.waitForTimeout(80);
  await page.screenshot({ path: path.join(outDir, file), fullPage: false });
  await page.evaluate((className) => {
    document.body.classList.remove("store-shot");
    if (className) {
      document.body.classList.remove(className);
    }
  }, extraClass);
}

async function menuShot(page, file) {
  await page.evaluate(() => {
    document.body.classList.remove("store-shot");
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(outDir, file), fullPage: false });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
