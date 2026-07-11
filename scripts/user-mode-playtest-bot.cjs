const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");
const { chromium, _electron: electron } = require("playwright");

const root = path.resolve(__dirname, "..");
const runStamp = new Date().toISOString().replace(/[:.]/g, "-");
const outDir = path.resolve(root, process.env.STARLIT_BOT_OUT_DIR || path.join("test-results", "user-mode-bot", runStamp));
const logPath = path.join(outDir, "playtest.jsonl");
const summaryPath = path.join(outDir, "summary.json");
const targetUrl = process.env.STARLIT_BOT_URL || "http://127.0.0.1:5174";
const exePath = process.env.STARLIT_BOT_EXE || process.env.STARLIT_EXE_PATH || "";
const maxSteps = Number(process.env.STARLIT_BOT_STEPS || 1100);
const seed = Number(process.env.STARLIT_BOT_SEED || Date.now());
const resetAtStart = process.env.STARLIT_BOT_RESET !== "0";
const headless = process.env.STARLIT_BOT_HEADLESS !== "0";
const minDelayMs = Number(process.env.STARLIT_BOT_MIN_DELAY_MS || 90);
const maxDelayMs = Number(process.env.STARLIT_BOT_MAX_DELAY_MS || 360);
const strictMode = process.env.STARLIT_BOT_STRICT === "1";
const staleStepLimit = Math.max(1, Number(process.env.STARLIT_BOT_STALE_LIMIT) || 8);
const requiredActTwoContracts = Math.max(1, Number(process.env.STARLIT_BOT_ACT2_REQUIRED || 3));
const requiredActThreeDives = Math.max(1, Number(process.env.STARLIT_BOT_ACT3_REQUIRED || 3));
const requiredActFourNodes = Math.max(1, Number(process.env.STARLIT_BOT_ACT4_REQUIRED || 2));
const requiredSummonResults = Math.max(1, Number(process.env.STARLIT_BOT_SUMMON_REQUIRED || 1));

const rng = mulberry32(seed);
const summary = {
  seed,
  strictMode,
  staleStepLimit,
  target: exePath ? "electron" : "browser",
  targetUrl: exePath ? null : targetUrl,
  exePath: exePath || null,
  startedAt: new Date().toISOString(),
  outDir,
  actions: 0,
  battlesStarted: 0,
  cardsPlayed: 0,
  turnsEnded: 0,
  rewardsClaimed: 0,
  retries: 0,
  rewardScreensSeen: 0,
  actTwoPanelsSeen: 0,
  actTwoContractsRequired: requiredActTwoContracts,
  actTwoContractsStarted: 0,
  actTwoContractsResolved: 0,
  actThreeDivesRequired: requiredActThreeDives,
  summonResultsRequired: requiredSummonResults,
  maxActTwoContractsVisible: 0,
  actTwoContractsSeen: [],
  actTwoCombatContractsSeen: [],
  actTwoCombatRulesSeen: [],
  actTwoPrepChoicesSeenIds: [],
  actTwoPrepChoicesSelectedIds: [],
  actTwoPrepSelections: [],
  actTwoPrepCombatProof: [],
  actTwoPrepRewardProof: [],
  actTwoStoryScenesSeen: [],
  actTwoContractsStartedIds: [],
  actTwoContractsResolvedIds: [],
  actTwoContractsCompletedIdsSeen: [],
  actTwoRouteConsequencesSeen: [],
  actTwoPrepPersistenceProof: [],
  actTwoRouteEventsSeenIds: [],
  actTwoRouteEventsResolvedIds: [],
  actTwoRouteEventChoicesSelectedIds: [],
  actTwoRouteEventSelections: [],
  actTwoRouteEventPersistenceProof: [],
  actTwoRouteEventCombatProof: [],
  actTwoNextStationLockedBeforeRouteEventSeen: false,
  actTwoMiniBossLockedBeforeRouteEventsSeen: false,
  actTwoMiniBossUnlockProof: null,
  actTwoMiniBossLockedBeforeAllContractsSeen: false,
  actTwoMiniBossCombatProof: null,
  actTwoMiniBossPhaseProof: [],
  actTwoMiniBossResolvedIds: [],
  actTwoMiniBossRewardProof: null,
  actTwoMiniBossAftermathSeen: false,
  actThreePanelsSeen: 0,
  actThreeUnlockedBeforeArbiterSeen: false,
  actThreeUnlockedBeforePreviousDiveSeen: false,
  actThreeGateAfterArbiterProof: null,
  actThreeRouteGateProof: [],
  actThreeNodesSeenIds: [],
  actThreeNodesStartedIds: [],
  actThreeNodesResolvedIds: [],
  actThreeCombatNodesSeen: [],
  actThreeCombatRulesSeen: [],
  actThreeCombatProof: [],
  actThreeCardsPlayed: 0,
  actThreeTurnsEnded: 0,
  actThreeEnemyHpStart: null,
  actThreeMinEnemyHp: null,
  actThreeEnemyHpByNode: {},
  actThreeRuleDeltaProof: [],
  actThreeLastCombatSnapshot: null,
  actThreeRewardProof: null,
  actThreeRewardProofs: [],
  actThreeAftermathSeenIds: [],
  actThreeRouteEventsSeenIds: [],
  actThreeRouteEventsResolvedIds: [],
  actThreeRouteEventChoicesSelectedIds: [],
  actThreeRouteEventSelections: [],
  actThreeRouteEventPersistenceProof: [],
  actThreeBossLockedBeforeDivesSeen: false,
  actThreeBossLockedBeforeRouteEventSeen: false,
  actThreeBossUnlockProof: null,
  actThreeBossCombatProof: null,
  actThreeBossPhaseProof: [],
  actThreeBossCardsPlayed: 0,
  actThreeBossTurnsEnded: 0,
  actThreeBossResolvedIds: [],
  actThreeBossRewardProof: null,
  actThreeBossAftermathSeen: false,
  actFourPanelsSeen: 0,
  actFourUnlockedBeforeActThreeBossSeen: false,
  actFourUnlockedBeforePreviousNodeSeen: false,
  actFourGateAfterActThreeProof: null,
  actFourRouteGateProof: [],
  actFourNodesRequired: requiredActFourNodes,
  actFourNodesSeenIds: [],
  actFourNodesStartedIds: [],
  actFourNodesResolvedIds: [],
  actFourCombatNodesSeen: [],
  actFourCombatRulesSeen: [],
  actFourCombatProof: [],
  actFourCardsPlayed: 0,
  actFourTurnsEnded: 0,
  actFourEnemyHpByNode: {},
  actFourRuleDeltaProof: [],
  actFourLastCombatSnapshot: null,
  actFourRewardProof: null,
  actFourRewardProofs: [],
  actFourAftermathSeenIds: [],
  actFourBossLockedBeforeNodesSeen: false,
  actFourBossUnlockProof: null,
  actFourBossCombatProof: null,
  actFourBossPhaseProof: [],
  actFourBossCardsPlayed: 0,
  actFourBossTurnsEnded: 0,
  actFourBossResolvedIds: [],
  actFourBossRewardProof: null,
  actFourBossAftermathSeen: false,
  guidedCoachSeen: 0,
  economyPlannerSeen: 0,
  supportValueProofSeen: 0,
  summonPanelsSeen: 0,
  summonRatesModalSeen: 0,
  summonRatesSeenBeforeRoll: false,
  summonRollsStarted: 0,
  summonRollCounts: [],
  summonPreRollProof: null,
  summonResultProof: null,
  summonResultCountMax: 0,
  summonLedgerCountMax: 0,
  summonRevealIdsSeen: [],
  summonHistorySeen: false,
  summonResourceDeltaProof: null,
  summonPityDeltaProof: null,
  summonAnimationNamesSeen: [],
  operationPanelSeen: 0,
  operationCardsSeenIds: [],
  endgameOperationsSeenIds: [],
  endgameOperationUnlockProof: null,
  operationRunsStarted: 0,
  operationStartedIds: [],
  operationPayoffSeen: 0,
  operationPayoffProof: null,
  endgameOperationResolvedIds: [],
  lostScreensSeen: 0,
  campaignCompletionSeen: false,
  maxScrollOverflow: 0,
  combatOverflowSteps: 0,
  offscreenHandSnapshots: 0,
  cardArtMissingSnapshots: 0,
  obscuredCriticalActionSnapshots: 0,
  minVisibleHandCards: null,
  maxHandCards: 0,
  animationNamesSeen: [],
  tabsVisited: [],
  visualNovelScenesSeen: [],
  visualNovelBeatsSeen: {},
  visualNovelScenesCompleted: 0,
  visualNovelScreenshots: [],
  tutorialSkipped: false,
  battleStartProof: [],
  minPlayerHp: null,
  minEnemyHp: null,
  lastState: null,
  fatal: null,
  browserErrors: [],
  warnings: [],
  verdict: null
};

let previousCombatVisible = false;
let previousVisualNovelSceneId = "";

async function main() {
  await fs.mkdir(outDir, { recursive: true });
  await log("run_start", { seed, maxSteps, resetAtStart, staleStepLimit, targetUrl, exePath: exePath || null });

  let app;
  let browser;
  let page;
  try {
    if (exePath) {
      app = await electron.launch({ executablePath: path.resolve(root, exePath), timeout: 25_000 });
      page = await app.firstWindow({ timeout: 25_000 });
      attachBrowserErrorListeners(page);
    } else {
      browser = await chromium.launch({ headless });
      page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      attachBrowserErrorListeners(page);
      await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 25_000 });
    }

    await waitForPlayableApp(page);
    await captureHealthScreenshot(page, "start.png", "start");

    if (resetAtStart) {
      await skipBlockingVisualNovel(page, "dismiss the current VN scene before opening reset");
      await clickLocator(page, page.locator(".reset-button").first(), "open reset save control through UI", 0, {
        text: "reset-button",
        kind: "button"
      });
      await sleep(randInt(120, 220));
      const resetConfirmation = page.locator(".reset-confirm-modal .danger-action").first();
      if (await resetConfirmation.isVisible().catch(() => false)) {
        await clickLocator(page, resetConfirmation, "confirm reset save through UI", 0, {
          text: "reset-confirm",
          kind: "button"
        });
      }
      await sleep(randInt(300, 650));
    }

    const visualNovelBlocksNavigation = await page.locator(".vn-scene").first().isVisible().catch(() => false);
    if (visualNovelBlocksNavigation) {
      await log("ui_normalization_deferred", { reason: "visual novel overlay is active" });
    } else {
      const russianUiSelected = await maybeClickButton(page, /^RU$/i, "normalize playtest selectors to the Russian UI");
      if (!russianUiSelected) {
        throw new Error("Could not select the Russian UI required by the playtest selectors.");
      }
      await sleep(randInt(180, 320));
    }

    const capturedMilestones = new Set();
    let staleCount = 0;
    let previousSignature = "";
    for (let step = 1; step <= maxSteps; step += 1) {
      const state = await collectState(page);
      updateSummaryFromState(state);
      await captureMilestoneScreens(page, state, capturedMilestones);
      await log("state", { step, state });

      assertPlayableState(state, step);
      const signature = stateSignature(state);
      staleCount = signature === previousSignature ? staleCount + 1 : 0;
      previousSignature = signature;
      if (staleCount >= staleStepLimit) {
        const message = `State repeated ${staleCount} times around step ${step}; aborting a stalled playtest.`;
        summary.warnings.push(message);
        await captureHealthScreenshot(page, `stale-${step}.png`, "stale_state");
        throw new Error(message);
      }

      const decision = chooseAction(state, step);
      await log("decision", { step, decision });
      if (decision.kind === "done") {
        break;
      }

      const acted = await performAction(page, decision, state, step);
      if (acted) {
        summary.actions += 1;
      }
      await sleep(randInt(minDelayMs, maxDelayMs));
    }

    await captureHealthScreenshot(page, "end.png", "end");
    summary.finishedAt = new Date().toISOString();
    summary.lastState = await collectState(page).catch((error) => ({ error: error.message }));
    summary.verdict = buildVerdict();
    await fs.writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
    await log("run_end", { summary });
    if (strictMode && !summary.verdict.passed) {
      process.exitCode = 1;
    }
  } catch (error) {
    summary.fatal = error.stack || error.message;
    summary.finishedAt = new Date().toISOString();
    await log("fatal", { message: error.message, stack: error.stack });
    if (page) {
      await captureHealthScreenshot(page, "fatal.png", "fatal").catch(() => undefined);
      summary.lastState = await collectState(page).catch((stateError) => ({ error: stateError.message }));
    }
    summary.verdict = buildVerdict();
    await fs.writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
    process.exitCode = 1;
  } finally {
    if (app) {
      await app.close().catch(() => undefined);
    }
    if (browser) {
      await browser.close().catch(() => undefined);
    }
  }
}

function attachBrowserErrorListeners(page) {
  page.on("console", (message) => {
    if (message.type() !== "error") {
      return;
    }
    const entry = {
      kind: "console",
      text: message.text(),
      location: message.location()
    };
    if (summary.browserErrors.length < 20) {
      summary.browserErrors.push(entry);
    }
    void log("browser_console_error", entry);
  });
  page.on("pageerror", (error) => {
    const entry = { kind: "pageerror", text: error.message };
    if (summary.browserErrors.length < 20) {
      summary.browserErrors.push(entry);
    }
    void log("browser_page_error", entry);
  });
}

async function waitForPlayableApp(page) {
  await page.waitForLoadState("domcontentloaded", { timeout: 25_000 }).catch(() => undefined);
  await page.waitForSelector(".app-shell", { timeout: 20_000 });
  const screenshotPath = path.join(outDir, "boot.png");
  await page.screenshot({ path: screenshotPath });
  const pixels = await analyzeScreenshot(screenshotPath);
  await log("boot_pixels", pixels);
  if (pixels.brightPixels < 1_500 || pixels.colorBuckets < 32) {
    throw new Error(`Boot screen looks blank: ${pixels.brightPixels} bright pixels, ${pixels.colorBuckets} color buckets.`);
  }
}

async function collectState(page) {
  return page.evaluate(() => {
    const isVisible = (element) => {
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    };
    const rectOf = (element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        centerX: Math.round(rect.x + rect.width / 2),
        centerY: Math.round(rect.y + rect.height / 2)
      };
    };
    const textOf = (selector, root = document) => root.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    const labelOf = (element) =>
      element.textContent?.replace(/\s+/g, " ").trim() ||
      element.getAttribute("aria-label") ||
      element.getAttribute("title") ||
      "";
    const inViewport = (element) => {
      const rect = element.getBoundingClientRect();
      return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
    };
    const buttonData = Array.from(document.querySelectorAll("button"))
      .map((button, domIndex) => ({ button, domIndex }))
      .filter(({ button }) => isVisible(button))
      .map(({ button, domIndex }, index) => ({
        _element: button,
        _contract: button.closest(".act-two-contract"),
        _prepChoice: button.closest(".act-two-prep-choice"),
        _routeEventChoice: button.closest(".act-two-route-event-choice"),
        _routeEventPanel: button.closest(".act-two-route-event-panel"),
        _actThreeRouteEventChoice: button.closest(".act-three-route-choice"),
        _actThreeRouteEventPanel: button.closest(".act-three-route-event-panel"),
        _actThreeNode: button.closest(".act-three-node"),
        _actThreeBossPanel: button.closest(".act-three-boss-panel"),
        _actFourNode: button.closest(".act-four-node"),
        _actFourBossPanel: button.closest(".act-four-boss-panel"),
        _operationCard: button.closest(".operation-card"),
        _rewardCard: button.closest(".reward-card"),
        _visualNovel: button.closest(".vn-scene"),
        _tutorialPanel: button.closest(".tutorial-panel"),
        _summonRollCount: button.getAttribute("data-summon-roll"),
        index,
        domIndex,
        text: labelOf(button),
        disabled: button.disabled,
        className: button.className,
        rect: rectOf(button),
        inViewport: inViewport(button)
      }))
      .map(({ _element, _contract, _prepChoice, _routeEventChoice, _routeEventPanel, _actThreeRouteEventChoice, _actThreeRouteEventPanel, _actThreeNode, _actThreeBossPanel, _actFourNode, _actFourBossPanel, _operationCard, _rewardCard, _visualNovel, _tutorialPanel, _summonRollCount, ...entry }) => {
        const topElement = document.elementFromPoint(entry.rect.centerX, entry.rect.centerY);
        return {
          ...entry,
          actTwoContract: _contract
            ? {
                id: _contract.getAttribute("data-contract-id") ?? "",
                title: _contract.getAttribute("data-contract-title") ?? "",
                rule: _contract.getAttribute("data-contract-rule") ?? "",
                completed: _contract.classList.contains("completed") || /Контракт закрыт/.test(_contract.textContent ?? "")
              }
            : null,
          actTwoPrepChoice: _prepChoice
            ? {
                id: _prepChoice.getAttribute("data-prep-choice-id") ?? "",
                title: textOf("h4", _prepChoice),
                text: _prepChoice.textContent.replace(/\s+/g, " ").trim()
              }
            : null,
          actTwoRouteEventChoice: _routeEventChoice
            ? {
                eventId: _routeEventPanel?.getAttribute("data-route-event-id") ?? "",
                afterContractId: _routeEventPanel?.getAttribute("data-after-contract-id") ?? "",
                targetId: _routeEventChoice.getAttribute("data-target-id") ?? "",
                id: _routeEventChoice.getAttribute("data-route-event-choice-id") ?? _routeEventChoice.getAttribute("data-choice-id") ?? "",
                effectId: _routeEventChoice.getAttribute("data-route-event-effect-id") ?? _routeEventChoice.getAttribute("data-effect-id") ?? "",
                title: textOf("h4", _routeEventChoice),
                text: _routeEventChoice.textContent.replace(/\s+/g, " ").trim()
            }
            : null,
          actThreeRouteEventChoice: _actThreeRouteEventChoice
            ? {
                eventId: _actThreeRouteEventPanel?.getAttribute("data-act-three-route-event-id") ?? _actThreeRouteEventPanel?.getAttribute("data-route-event-id") ?? "",
                id: _actThreeRouteEventChoice.getAttribute("data-act-three-route-choice-id") ?? _actThreeRouteEventChoice.getAttribute("data-route-event-choice-id") ?? _actThreeRouteEventChoice.getAttribute("data-choice-id") ?? "",
                effectId: _actThreeRouteEventChoice.getAttribute("data-act-three-route-effect-id") ?? _actThreeRouteEventChoice.getAttribute("data-route-event-effect-id") ?? _actThreeRouteEventChoice.getAttribute("data-effect-id") ?? "",
                title: textOf("h4", _actThreeRouteEventChoice),
                text: _actThreeRouteEventChoice.textContent.replace(/\s+/g, " ").trim()
              }
            : null,
          actThreeNode: _actThreeNode
            ? {
                id: _actThreeNode.getAttribute("data-act-three-node-id") ?? _actThreeNode.getAttribute("data-act-three-dive-id") ?? "",
                enemyId: _actThreeNode.getAttribute("data-enemy-id") ?? "",
                ruleId: _actThreeNode.getAttribute("data-rule-id") ?? _actThreeNode.getAttribute("data-dive-rule") ?? "",
                unlocked: _actThreeNode.getAttribute("data-unlocked") === "true",
                completed: _actThreeNode.getAttribute("data-completed") === "true",
                text: _actThreeNode.textContent.replace(/\s+/g, " ").trim().slice(0, 1000)
              }
            : null,
          actThreeBoss: _actThreeBossPanel
            ? {
                id: _actThreeBossPanel.getAttribute("data-act-three-boss-id") ?? "",
                enemyId: _actThreeBossPanel.getAttribute("data-boss-id") ?? "",
                unlocked: _actThreeBossPanel.getAttribute("data-unlocked") === "true",
                defeated: _actThreeBossPanel.getAttribute("data-defeated") === "true",
                completedDives: Number(_actThreeBossPanel.getAttribute("data-completed-dives") ?? 0) || 0,
                requiredDives: Number(_actThreeBossPanel.getAttribute("data-required-dives") ?? 0) || 0,
                routeEventCount: Number(_actThreeBossPanel.getAttribute("data-route-event-count") ?? 0) || 0,
                routeEffects: _actThreeBossPanel.getAttribute("data-route-effects") ?? "",
                text: _actThreeBossPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200)
              }
            : null,
          actFourNode: _actFourNode
            ? {
                id: _actFourNode.getAttribute("data-act-four-node-id") ?? "",
                enemyId: _actFourNode.getAttribute("data-enemy-id") ?? "",
                ruleId: _actFourNode.getAttribute("data-rule-id") ?? _actFourNode.getAttribute("data-act-four-rule") ?? "",
                unlocked: _actFourNode.getAttribute("data-unlocked") === "true",
                completed: _actFourNode.getAttribute("data-completed") === "true",
                requiredNodeId: _actFourNode.getAttribute("data-required-node-id") ?? "",
                text: _actFourNode.textContent.replace(/\s+/g, " ").trim().slice(0, 1000)
              }
            : null,
          actFourBoss: _actFourBossPanel
            ? {
                id: _actFourBossPanel.getAttribute("data-act-four-boss-id") ?? "",
                enemyId: _actFourBossPanel.getAttribute("data-boss-id") ?? "",
                unlocked: _actFourBossPanel.getAttribute("data-unlocked") === "true",
                defeated: _actFourBossPanel.getAttribute("data-defeated") === "true",
                completedNodes: Number(_actFourBossPanel.getAttribute("data-completed-nodes") ?? 0) || 0,
                requiredNodes: Number(_actFourBossPanel.getAttribute("data-required-nodes") ?? 0) || 0,
                text: _actFourBossPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200)
              }
            : null,
          operation: _operationCard
            ? {
                id: _operationCard.getAttribute("data-operation-id") ?? "",
                unlocked: _operationCard.getAttribute("data-operation-unlocked") === "true",
                gate: _operationCard.getAttribute("data-operation-gate") ?? "",
                endgame: _operationCard.getAttribute("data-operation-endgame") === "true",
                rank: Number(_operationCard.getAttribute("data-operation-rank") ?? 0) || 0,
                readiness: Number(_operationCard.getAttribute("data-operation-readiness") ?? 0) || 0,
                score: Number(_operationCard.getAttribute("data-operation-score") ?? 0) || 0,
                firstClear: _operationCard.getAttribute("data-first-clear") === "true",
                text: _operationCard.textContent.replace(/\s+/g, " ").trim().slice(0, 1000)
              }
            : null,
          rewardCard: _rewardCard
            ? {
                rarity: ["UR", "SSR", "SR", "R"].find((rarity) => _rewardCard.classList.contains(rarity)) ?? "",
                text: _rewardCard.textContent.replace(/\s+/g, " ").trim()
              }
            : null,
          insideVisualNovel: Boolean(_visualNovel),
          visualNovelAction: _visualNovel
            ? _element.classList.contains("vn-scene__skip")
              ? "skip"
              : _element.classList.contains("vn-scene__button--primary")
                ? "advance"
                : _element.classList.contains("vn-scene__button--secondary")
                  ? "back"
                  : "other"
            : "",
          insideTutorial: Boolean(_tutorialPanel),
          tutorialAction: _tutorialPanel
            ? _element.classList.contains("ghost-action")
              ? "skip"
              : "cta"
            : "",
          summonRollCount: Number(_summonRollCount ?? 0) || 0,
          clickableAtCenter: topElement === _element || _element.contains(topElement)
        };
      });
    const statBlocks = Array.from(document.querySelectorAll(".stat-block")).map((block) => ({
      label: textOf("span", block),
      value: textOf("strong", block),
      rect: rectOf(block)
    }));
    const parsePair = (value) => {
      const match = value.match(/(\d+)\s*\/\s*(\d+)/);
      return match ? { current: Number(match[1]), max: Number(match[2]) } : null;
    };
    const playerHp = parsePair(statBlocks.find((entry) => entry.label === "HP")?.value ?? "");
    const energy = parsePair(statBlocks.find((entry) => entry.label === "Энергия")?.value ?? "");
    const enemyHp = parsePair(textOf(".enemy-panel .stat-line strong"));
    const enemyStatusText = textOf(".enemy-status");
    const enemyShield = Number((enemyStatusText.match(/Щит\s+(\d+)/) ?? [])[1] ?? 0) || 0;
    const enemyWeak = Number((enemyStatusText.match(/Слабость\s+(\d+)/) ?? [])[1] ?? 0) || 0;
    const handCards = Array.from(document.querySelectorAll(".hand-band .combat-card")).filter(isVisible).map((card, index) => ({
      index,
      name: textOf(".card-name", card),
      cost: Number(textOf(".card-cost", card)) || 0,
      type: textOf(".card-type", card),
      text: textOf(".card-text", card),
      disabled: card.disabled || card.classList.contains("disabled"),
      className: card.className,
      hasArt: Boolean(card.querySelector(".combat-card-art")),
      rect: rectOf(card),
      inViewport: inViewport(card)
    }));
    const rewardCards = Array.from(document.querySelectorAll(".reward-card")).filter(isVisible).map((card, index) => ({
      index,
      text: card.textContent.replace(/\s+/g, " ").trim(),
      hasArt: Boolean(card.querySelector(".reward-card-art")),
      rect: rectOf(card),
      inViewport: inViewport(card)
    }));
    const animationNames = Array.from(
      new Set(
        document
          .getAnimations()
          .map((animation) => animation.animationName || animation.effect?.target?.className || "animation")
          .map((name) => String(name).replace(/\s+/g, " ").trim())
          .filter(Boolean)
      )
    ).slice(0, 16);
    const activeNav = document.querySelector(".nav-button.active");
    const routeNodes = Array.from(document.querySelectorAll(".route-node")).filter(isVisible).map((node) => ({
      text: node.textContent.replace(/\s+/g, " ").trim(),
      className: node.className,
      rect: rectOf(node)
    }));
    const actTwoContracts = Array.from(document.querySelectorAll(".act-two-contract")).filter(isVisible).map((contract, index) => ({
      index,
      id: contract.getAttribute("data-contract-id") ?? "",
      rule: contract.getAttribute("data-contract-rule") ?? "",
      title: textOf("h4", contract),
      text: contract.textContent.replace(/\s+/g, " ").trim(),
      completed: contract.classList.contains("completed") || /Контракт закрыт/.test(contract.textContent),
      routeEventRequired: contract.getAttribute("data-route-event-required") === "true",
      routeEventResolved: contract.getAttribute("data-route-event-resolved") === "true",
      hasPortrait: Boolean(contract.querySelector("img")),
      rect: rectOf(contract),
      inViewport: inViewport(contract)
    }));
    const actTwoCombatBrief = document.querySelector(".act-two-combat-brief");
    const actTwoCombatContract =
      actTwoCombatBrief && isVisible(actTwoCombatBrief)
        ? {
            id: actTwoCombatBrief.getAttribute("data-contract-id") ?? "",
            title: actTwoCombatBrief.getAttribute("data-contract-title") ?? "",
            rule: actTwoCombatBrief.getAttribute("data-contract-rule") ?? "",
            prepChoiceId: actTwoCombatBrief.getAttribute("data-prep-choice-id") ?? "",
            routeEventCount: Number(actTwoCombatBrief.getAttribute("data-route-event-count") ?? 0) || 0,
            routeEventEffects: actTwoCombatBrief.getAttribute("data-route-event-effects") ?? "",
            text: actTwoCombatBrief.textContent.replace(/\s+/g, " ").trim()
          }
        : null;
    const actTwoPrepPanel = document.querySelector(".act-two-prep-panel");
    const actTwoPrep = actTwoPrepPanel && isVisible(actTwoPrepPanel)
      ? {
          visible: true,
          contractId: actTwoPrepPanel.getAttribute("data-contract-id") ?? "",
          title: actTwoPrepPanel.getAttribute("data-contract-title") ?? "",
          rule: actTwoPrepPanel.getAttribute("data-contract-rule") ?? "",
          text: actTwoPrepPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          choices: Array.from(actTwoPrepPanel.querySelectorAll(".act-two-prep-choice")).filter(isVisible).map((choice, index) => ({
            index,
            id: choice.getAttribute("data-prep-choice-id") ?? "",
            title: textOf("h4", choice),
            text: choice.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(choice),
            inViewport: inViewport(choice)
          })),
          heroinePortraitVisible: isVisible(actTwoPrepPanel.querySelector(".story-portrait-frame img")),
          rect: rectOf(actTwoPrepPanel),
          inViewport: inViewport(actTwoPrepPanel)
        }
      : { visible: false, contractId: "", title: "", rule: "", text: "", choices: [], heroinePortraitVisible: false, rect: null, inViewport: false };
    const actTwoRouteEventPanel = document.querySelector(".act-two-route-event-panel");
    const actTwoRouteEvent = actTwoRouteEventPanel && isVisible(actTwoRouteEventPanel)
      ? {
          visible: true,
          id: actTwoRouteEventPanel.getAttribute("data-route-event-id") ?? "",
          afterContractId: actTwoRouteEventPanel.getAttribute("data-after-contract-id") ?? "",
          targetId: actTwoRouteEventPanel.getAttribute("data-target-id") ?? "",
          choiceCount: Number(actTwoRouteEventPanel.getAttribute("data-choice-count") ?? 0) || 0,
          text: actTwoRouteEventPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          choices: Array.from(actTwoRouteEventPanel.querySelectorAll(".act-two-route-event-choice")).filter(isVisible).map((choice, index) => ({
            index,
            id: choice.getAttribute("data-route-event-choice-id") ?? choice.getAttribute("data-choice-id") ?? "",
            effectId: choice.getAttribute("data-route-event-effect-id") ?? choice.getAttribute("data-effect-id") ?? "",
            targetId: choice.getAttribute("data-target-id") ?? "",
            title: textOf("h4", choice),
            text: choice.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(choice),
            inViewport: inViewport(choice)
          })),
          heroinePortraitVisible: isVisible(actTwoRouteEventPanel.querySelector(".story-portrait-frame img")),
          rect: rectOf(actTwoRouteEventPanel),
          inViewport: inViewport(actTwoRouteEventPanel)
        }
      : { visible: false, id: "", afterContractId: "", targetId: "", choiceCount: 0, text: "", choices: [], heroinePortraitVisible: false, rect: null, inViewport: false };
    const actTwoAftermathPanel = document.querySelector(".act-two-aftermath-panel");
    const actTwoAftermath = actTwoAftermathPanel && isVisible(actTwoAftermathPanel)
      ? {
          visible: true,
          contractId: actTwoAftermathPanel.getAttribute("data-contract-id") ?? "",
          prepChoiceId: actTwoAftermathPanel.getAttribute("data-prep-choice-id") ?? "",
          text: actTwoAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 900),
          heroinePortraitVisible: isVisible(actTwoAftermathPanel.querySelector("img")),
          rect: rectOf(actTwoAftermathPanel),
          inViewport: inViewport(actTwoAftermathPanel)
        }
      : { visible: false, contractId: "", prepChoiceId: "", text: "", heroinePortraitVisible: false, rect: null, inViewport: false };
    const actTwoRouteLedgerPanel = document.querySelector(".act-two-route-ledger");
    const actTwoRouteLedger = actTwoRouteLedgerPanel && isVisible(actTwoRouteLedgerPanel)
      ? {
          visible: true,
          ledgerCount: Number(actTwoRouteLedgerPanel.getAttribute("data-ledger-count") ?? 0) || 0,
          routeEventCount: Number(actTwoRouteLedgerPanel.getAttribute("data-route-event-count") ?? 0) || 0,
          text: actTwoRouteLedgerPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          entries: Array.from(actTwoRouteLedgerPanel.querySelectorAll(".act-two-ledger-entry:not(.act-two-route-event-ledger-entry)")).filter(isVisible).map((entry, index) => ({
            index,
            contractId: entry.getAttribute("data-contract-id") ?? "",
            prepChoiceId: entry.getAttribute("data-prep-choice-id") ?? "",
            consequenceId: entry.getAttribute("data-consequence-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(entry),
            inViewport: inViewport(entry)
          })),
          routeEventEntries: Array.from(actTwoRouteLedgerPanel.querySelectorAll(".act-two-route-event-ledger-entry")).filter(isVisible).map((entry, index) => ({
            index,
            eventId: entry.getAttribute("data-route-event-id") ?? "",
            choiceId: entry.getAttribute("data-route-event-choice-id") ?? "",
            effectId: entry.getAttribute("data-route-event-effect-id") ?? "",
            targetId: entry.getAttribute("data-target-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(entry),
            inViewport: inViewport(entry)
          })),
          effects: Array.from(actTwoRouteLedgerPanel.querySelectorAll(".act-two-route-effects [data-consequence-id]")).filter(isVisible).map((entry) => ({
            consequenceId: entry.getAttribute("data-consequence-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim()
          })),
          routeEventEffects: Array.from(actTwoRouteLedgerPanel.querySelectorAll(".act-two-route-event-effects [data-route-event-effect-id]")).filter(isVisible).map((entry) => ({
            effectId: entry.getAttribute("data-route-event-effect-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim()
          })),
          rect: rectOf(actTwoRouteLedgerPanel),
          inViewport: inViewport(actTwoRouteLedgerPanel)
        }
      : { visible: false, ledgerCount: 0, routeEventCount: 0, text: "", entries: [], routeEventEntries: [], effects: [], routeEventEffects: [], rect: null, inViewport: false };
    const actTwoMiniBossPanel = document.querySelector(".act-two-mini-boss-panel");
    const actTwoMiniBoss = actTwoMiniBossPanel && isVisible(actTwoMiniBossPanel)
      ? {
          visible: true,
          id: actTwoMiniBossPanel.getAttribute("data-act-two-mini-boss-id") ?? "",
          enemyId: actTwoMiniBossPanel.getAttribute("data-enemy-id") ?? "",
          unlocked: actTwoMiniBossPanel.getAttribute("data-unlocked") === "true",
          defeated: actTwoMiniBossPanel.getAttribute("data-defeated") === "true",
          completedContracts: Number(actTwoMiniBossPanel.getAttribute("data-completed-contracts") ?? 0) || 0,
          requiredContracts: Number(actTwoMiniBossPanel.getAttribute("data-required-contracts") ?? 0) || 0,
          ledgerCount: Number(actTwoMiniBossPanel.getAttribute("data-ledger-count") ?? 0) || 0,
          routeEventCount: Number(actTwoMiniBossPanel.getAttribute("data-route-event-count") ?? 0) || 0,
          requiredRouteEvents: Number(actTwoMiniBossPanel.getAttribute("data-required-route-events") ?? 0) || 0,
          text: actTwoMiniBossPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          hasEnemyArt: isVisible(actTwoMiniBossPanel.querySelector(".enemy-art")),
          rect: rectOf(actTwoMiniBossPanel),
          inViewport: inViewport(actTwoMiniBossPanel)
        }
      : { visible: false, id: "", enemyId: "", unlocked: false, defeated: false, completedContracts: 0, requiredContracts: 0, ledgerCount: 0, routeEventCount: 0, requiredRouteEvents: 0, text: "", hasEnemyArt: false, rect: null, inViewport: false };
    const actTwoMiniBossCombatBrief = document.querySelector(".act-two-mini-boss-combat-brief");
    const actTwoMiniBossCombat = actTwoMiniBossCombatBrief && isVisible(actTwoMiniBossCombatBrief)
      ? {
          visible: true,
          id: actTwoMiniBossCombatBrief.getAttribute("data-act-two-mini-boss-id") ?? "",
          bossId: actTwoMiniBossCombatBrief.getAttribute("data-boss-id") ?? "",
          ledgerCount: Number(actTwoMiniBossCombatBrief.getAttribute("data-ledger-count") ?? 0) || 0,
          routeEventCount: Number(actTwoMiniBossCombatBrief.getAttribute("data-route-event-count") ?? 0) || 0,
          prepChoiceIds: (actTwoMiniBossCombatBrief.getAttribute("data-prep-choice-ids") ?? "").split(",").filter(Boolean),
          routeEffects: actTwoMiniBossCombatBrief.getAttribute("data-route-effects") ?? "",
          routeEventEffects: actTwoMiniBossCombatBrief.getAttribute("data-route-event-effects") ?? "",
          bossPhase: actTwoMiniBossCombatBrief.getAttribute("data-boss-phase") ?? "",
          bossPhaseTriggered: (actTwoMiniBossCombatBrief.getAttribute("data-boss-phase-triggered") ?? "").split(",").filter(Boolean),
          bossPhaseRules: actTwoMiniBossCombatBrief.getAttribute("data-boss-phase-rules") ?? "",
          text: actTwoMiniBossCombatBrief.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          rect: rectOf(actTwoMiniBossCombatBrief),
          inViewport: inViewport(actTwoMiniBossCombatBrief)
        }
      : { visible: false, id: "", bossId: "", ledgerCount: 0, routeEventCount: 0, prepChoiceIds: [], routeEffects: "", routeEventEffects: "", bossPhase: "", bossPhaseTriggered: [], bossPhaseRules: "", text: "", rect: null, inViewport: false };
    const actTwoMiniBossAftermathPanel = document.querySelector(".act-two-mini-boss-aftermath");
    const actTwoMiniBossAftermath = actTwoMiniBossAftermathPanel && isVisible(actTwoMiniBossAftermathPanel)
      ? {
          visible: true,
          id: actTwoMiniBossAftermathPanel.getAttribute("data-act-two-mini-boss-id") ?? "",
          text: actTwoMiniBossAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1000),
          rect: rectOf(actTwoMiniBossAftermathPanel),
          inViewport: inViewport(actTwoMiniBossAftermathPanel)
        }
      : { visible: false, id: "", text: "", rect: null, inViewport: false };
    const actThreePanelElement = document.querySelector(".act-three-panel");
    const actThreePanel = actThreePanelElement && isVisible(actThreePanelElement)
      ? {
          visible: true,
          id: actThreePanelElement.getAttribute("data-act-three-id") ?? "",
          unlocked: actThreePanelElement.getAttribute("data-unlocked") === "true",
          actTwoMiniBossDefeated: actThreePanelElement.getAttribute("data-act-two-mini-boss-defeated") === "true",
          requiredBossId: actThreePanelElement.getAttribute("data-required-boss-id") ?? "",
          nodeCount: Number(actThreePanelElement.getAttribute("data-node-count") ?? 0) || 0,
          completedDives: Number(actThreePanelElement.getAttribute("data-completed-dives") ?? 0) || 0,
          text: actThreePanelElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          nodes: Array.from(actThreePanelElement.querySelectorAll(".act-three-node")).filter(isVisible).map((node, index) => ({
            index,
            id: node.getAttribute("data-act-three-node-id") ?? node.getAttribute("data-act-three-dive-id") ?? "",
            enemyId: node.getAttribute("data-enemy-id") ?? "",
            ruleId: node.getAttribute("data-rule-id") ?? node.getAttribute("data-dive-rule") ?? "",
            unlocked: node.getAttribute("data-unlocked") === "true",
            completed: node.getAttribute("data-completed") === "true",
            requiredGate: node.getAttribute("data-required-gate") ?? "",
            requiredDiveId: node.getAttribute("data-required-dive-id") ?? "",
            hasEnemyArt: isVisible(node.querySelector(".enemy-art")),
            text: node.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
            rect: rectOf(node),
            inViewport: inViewport(node)
          })),
          rect: rectOf(actThreePanelElement),
          inViewport: inViewport(actThreePanelElement)
        }
      : { visible: false, id: "", unlocked: false, actTwoMiniBossDefeated: false, requiredBossId: "", nodeCount: 0, completedDives: 0, text: "", nodes: [], rect: null, inViewport: false };
    const actThreeRouteEventPanel = document.querySelector(".act-three-route-event-panel");
    const actThreeRouteEvent = actThreeRouteEventPanel && isVisible(actThreeRouteEventPanel)
      ? {
          visible: true,
          id: actThreeRouteEventPanel.getAttribute("data-act-three-route-event-id") ?? actThreeRouteEventPanel.getAttribute("data-route-event-id") ?? "",
          requiredDives: (actThreeRouteEventPanel.getAttribute("data-required-dives") ?? "").split(",").filter(Boolean),
          choiceCount: Number(actThreeRouteEventPanel.getAttribute("data-choice-count") ?? 0) || 0,
          text: actThreeRouteEventPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          choices: Array.from(actThreeRouteEventPanel.querySelectorAll(".act-three-route-choice")).filter(isVisible).map((choice, index) => ({
            index,
            id: choice.getAttribute("data-act-three-route-choice-id") ?? choice.getAttribute("data-route-event-choice-id") ?? choice.getAttribute("data-choice-id") ?? "",
            effectId: choice.getAttribute("data-act-three-route-effect-id") ?? choice.getAttribute("data-route-event-effect-id") ?? choice.getAttribute("data-effect-id") ?? "",
            title: textOf("h4", choice),
            text: choice.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(choice),
            inViewport: inViewport(choice)
          })),
          heroinePortraitVisible: isVisible(actThreeRouteEventPanel.querySelector(".story-portrait-frame img")),
          rect: rectOf(actThreeRouteEventPanel),
          inViewport: inViewport(actThreeRouteEventPanel)
        }
      : { visible: false, id: "", requiredDives: [], choiceCount: 0, text: "", choices: [], heroinePortraitVisible: false, rect: null, inViewport: false };
    const actThreeRouteLedgerPanel = document.querySelector(".act-three-route-ledger");
    const actThreeRouteLedger = actThreeRouteLedgerPanel && isVisible(actThreeRouteLedgerPanel)
      ? {
          visible: true,
          routeEventCount: Number(actThreeRouteLedgerPanel.getAttribute("data-route-event-count") ?? 0) || 0,
          routeEffects: actThreeRouteLedgerPanel.getAttribute("data-route-effects") ?? "",
          text: actThreeRouteLedgerPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          entries: Array.from(actThreeRouteLedgerPanel.querySelectorAll(".act-three-ledger-entry")).filter(isVisible).map((entry, index) => ({
            index,
            eventId: entry.getAttribute("data-act-three-route-event-id") ?? entry.getAttribute("data-route-event-id") ?? "",
            choiceId: entry.getAttribute("data-act-three-route-choice-id") ?? entry.getAttribute("data-route-event-choice-id") ?? "",
            effectId: entry.getAttribute("data-act-three-route-effect-id") ?? entry.getAttribute("data-route-event-effect-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(entry),
            inViewport: inViewport(entry)
          })),
          effects: Array.from(actThreeRouteLedgerPanel.querySelectorAll(".act-three-route-effects [data-act-three-route-effect-id]")).filter(isVisible).map((entry) => ({
            effectId: entry.getAttribute("data-act-three-route-effect-id") ?? entry.getAttribute("data-route-event-effect-id") ?? "",
            text: entry.textContent.replace(/\s+/g, " ").trim()
          })),
          rect: rectOf(actThreeRouteLedgerPanel),
          inViewport: inViewport(actThreeRouteLedgerPanel)
        }
      : { visible: false, routeEventCount: 0, routeEffects: "", text: "", entries: [], effects: [], rect: null, inViewport: false };
    const actThreeBossPanel = document.querySelector(".act-three-boss-panel");
    const actThreeBoss = actThreeBossPanel && isVisible(actThreeBossPanel)
      ? {
          visible: true,
          id: actThreeBossPanel.getAttribute("data-act-three-boss-id") ?? "",
          bossId: actThreeBossPanel.getAttribute("data-boss-id") ?? "",
          unlocked: actThreeBossPanel.getAttribute("data-unlocked") === "true",
          defeated: actThreeBossPanel.getAttribute("data-defeated") === "true",
          completedDives: Number(actThreeBossPanel.getAttribute("data-completed-dives") ?? 0) || 0,
          requiredDives: Number(actThreeBossPanel.getAttribute("data-required-dives") ?? 0) || 0,
          routeEventCount: Number(actThreeBossPanel.getAttribute("data-route-event-count") ?? 0) || 0,
          requiredRouteEventId: actThreeBossPanel.getAttribute("data-required-route-event-id") ?? "",
          routeEffects: actThreeBossPanel.getAttribute("data-route-effects") ?? "",
          text: actThreeBossPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          hasEnemyArt: isVisible(actThreeBossPanel.querySelector(".enemy-art")),
          rect: rectOf(actThreeBossPanel),
          inViewport: inViewport(actThreeBossPanel)
        }
      : { visible: false, id: "", bossId: "", unlocked: false, defeated: false, completedDives: 0, requiredDives: 0, routeEventCount: 0, requiredRouteEventId: "", routeEffects: "", text: "", hasEnemyArt: false, rect: null, inViewport: false };
    const actThreeCombatBrief = document.querySelector(".act-three-combat-brief");
    const actThreeCombat = actThreeCombatBrief && isVisible(actThreeCombatBrief)
      ? {
          visible: true,
          id: actThreeCombatBrief.getAttribute("data-act-three-node-id") ?? actThreeCombatBrief.getAttribute("data-act-three-dive-id") ?? "",
          enemyId: actThreeCombatBrief.getAttribute("data-enemy-id") ?? "",
          ruleId: actThreeCombatBrief.getAttribute("data-rule-id") ?? actThreeCombatBrief.getAttribute("data-dive-rule") ?? "",
          turn: Number(actThreeCombatBrief.getAttribute("data-turn") ?? 0) || 0,
          ruleTriggered: actThreeCombatBrief.getAttribute("data-rule-triggered") === "true",
          depthPressure: Number(actThreeCombatBrief.getAttribute("data-depth-pressure") ?? 0) || 0,
          oxygenShield: Number(actThreeCombatBrief.getAttribute("data-oxygen-shield") ?? 0) || 0,
          focusEchoDamage: Number(actThreeCombatBrief.getAttribute("data-focus-echo-damage") ?? 0) || 0,
          focusThreshold: Number(actThreeCombatBrief.getAttribute("data-focus-threshold") ?? 0) || 0,
          startingShield: Number(actThreeCombatBrief.getAttribute("data-starting-shield") ?? 0) || 0,
          playerHpAttr: Number(actThreeCombatBrief.getAttribute("data-player-hp") ?? 0) || 0,
          enemyHpAttr: Number(actThreeCombatBrief.getAttribute("data-enemy-hp") ?? 0) || 0,
          energyAttr: Number(actThreeCombatBrief.getAttribute("data-energy") ?? 0) || 0,
          shieldAttr: Number(actThreeCombatBrief.getAttribute("data-shield") ?? 0) || 0,
          focusAttr: Number(actThreeCombatBrief.getAttribute("data-focus") ?? 0) || 0,
          pressureRule: actThreeCombatBrief.getAttribute("data-pressure-rule") ?? "",
          ruleEffect: actThreeCombatBrief.getAttribute("data-rule-effect") ?? "",
          text: actThreeCombatBrief.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          rect: rectOf(actThreeCombatBrief),
          inViewport: inViewport(actThreeCombatBrief)
        }
      : { visible: false, id: "", enemyId: "", ruleId: "", turn: 0, ruleTriggered: false, depthPressure: 0, oxygenShield: 0, focusEchoDamage: 0, focusThreshold: 0, startingShield: 0, playerHpAttr: 0, enemyHpAttr: 0, energyAttr: 0, shieldAttr: 0, focusAttr: 0, pressureRule: "", ruleEffect: "", text: "", rect: null, inViewport: false };
    const actThreeBossCombatBrief = document.querySelector(".act-three-boss-combat-brief");
    const actThreeBossCombat = actThreeBossCombatBrief && isVisible(actThreeBossCombatBrief)
      ? {
          visible: true,
          id: actThreeBossCombatBrief.getAttribute("data-act-three-boss-id") ?? "",
          bossId: actThreeBossCombatBrief.getAttribute("data-boss-id") ?? "",
          routeEventCount: Number(actThreeBossCombatBrief.getAttribute("data-route-event-count") ?? 0) || 0,
          routeEffects: actThreeBossCombatBrief.getAttribute("data-route-effects") ?? "",
          routeEffectText: actThreeBossCombatBrief.getAttribute("data-route-effect-text") ?? "",
          bossPhase: actThreeBossCombatBrief.getAttribute("data-boss-phase") ?? "",
          bossPhaseTriggered: (actThreeBossCombatBrief.getAttribute("data-boss-phase-triggered") ?? "").split(",").filter(Boolean),
          bossPhaseRules: actThreeBossCombatBrief.getAttribute("data-boss-phase-rules") ?? "",
          playerHpAttr: Number(actThreeBossCombatBrief.getAttribute("data-player-hp") ?? 0) || 0,
          enemyHpAttr: Number(actThreeBossCombatBrief.getAttribute("data-enemy-hp") ?? 0) || 0,
          enemyShieldAttr: Number(actThreeBossCombatBrief.getAttribute("data-enemy-shield") ?? 0) || 0,
          energyAttr: Number(actThreeBossCombatBrief.getAttribute("data-energy") ?? 0) || 0,
          focusAttr: Number(actThreeBossCombatBrief.getAttribute("data-focus") ?? 0) || 0,
          text: actThreeBossCombatBrief.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(actThreeBossCombatBrief),
          inViewport: inViewport(actThreeBossCombatBrief)
        }
      : { visible: false, id: "", bossId: "", routeEventCount: 0, routeEffects: "", routeEffectText: "", bossPhase: "", bossPhaseTriggered: [], bossPhaseRules: "", playerHpAttr: 0, enemyHpAttr: 0, enemyShieldAttr: 0, energyAttr: 0, focusAttr: 0, text: "", rect: null, inViewport: false };
    const actThreeAftermathPanel = document.querySelector(".act-three-aftermath-panel");
    const actThreeAftermath = actThreeAftermathPanel && isVisible(actThreeAftermathPanel)
      ? {
          visible: true,
          id: actThreeAftermathPanel.getAttribute("data-act-three-node-id") ?? actThreeAftermathPanel.getAttribute("data-act-three-dive-id") ?? "",
          enemyId: actThreeAftermathPanel.getAttribute("data-enemy-id") ?? "",
          ruleId: actThreeAftermathPanel.getAttribute("data-rule-id") ?? "",
          text: actThreeAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          rect: rectOf(actThreeAftermathPanel),
          inViewport: inViewport(actThreeAftermathPanel)
        }
      : { visible: false, id: "", enemyId: "", ruleId: "", text: "", rect: null, inViewport: false };
    const actThreeBossAftermathPanel = document.querySelector(".act-three-boss-aftermath-panel");
    const actThreeBossAftermath = actThreeBossAftermathPanel && isVisible(actThreeBossAftermathPanel)
      ? {
          visible: true,
          id: actThreeBossAftermathPanel.getAttribute("data-act-three-boss-id") ?? "",
          bossId: actThreeBossAftermathPanel.getAttribute("data-boss-id") ?? "",
          text: actThreeBossAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(actThreeBossAftermathPanel),
          inViewport: inViewport(actThreeBossAftermathPanel)
        }
      : { visible: false, id: "", bossId: "", text: "", rect: null, inViewport: false };
    const actFourPanelElement = document.querySelector(".act-four-panel");
    const actFourPanel = actFourPanelElement && isVisible(actFourPanelElement)
      ? {
          visible: true,
          id: actFourPanelElement.getAttribute("data-act-four-id") ?? "",
          unlocked: actFourPanelElement.getAttribute("data-unlocked") === "true",
          actThreeBossDefeated: actFourPanelElement.getAttribute("data-act-three-boss-defeated") === "true",
          requiredBossId: actFourPanelElement.getAttribute("data-required-boss-id") ?? "",
          nodeCount: Number(actFourPanelElement.getAttribute("data-node-count") ?? 0) || 0,
          completedNodes: Number(actFourPanelElement.getAttribute("data-completed-nodes") ?? 0) || 0,
          text: actFourPanelElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          nodes: Array.from(actFourPanelElement.querySelectorAll(".act-four-node")).filter(isVisible).map((node, index) => ({
            index,
            id: node.getAttribute("data-act-four-node-id") ?? "",
            enemyId: node.getAttribute("data-enemy-id") ?? "",
            ruleId: node.getAttribute("data-rule-id") ?? node.getAttribute("data-act-four-rule") ?? "",
            unlocked: node.getAttribute("data-unlocked") === "true",
            completed: node.getAttribute("data-completed") === "true",
            requiredGate: node.getAttribute("data-required-gate") ?? "",
            requiredNodeId: node.getAttribute("data-required-node-id") ?? "",
            hasEnemyArt: isVisible(node.querySelector(".enemy-art")),
            text: node.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
            rect: rectOf(node),
            inViewport: inViewport(node)
          })),
          rect: rectOf(actFourPanelElement),
          inViewport: inViewport(actFourPanelElement)
        }
      : { visible: false, id: "", unlocked: false, actThreeBossDefeated: false, requiredBossId: "", nodeCount: 0, completedNodes: 0, text: "", nodes: [], rect: null, inViewport: false };
    const actFourBossPanel = document.querySelector(".act-four-boss-panel");
    const actFourBoss = actFourBossPanel && isVisible(actFourBossPanel)
      ? {
          visible: true,
          id: actFourBossPanel.getAttribute("data-act-four-boss-id") ?? "",
          bossId: actFourBossPanel.getAttribute("data-boss-id") ?? "",
          unlocked: actFourBossPanel.getAttribute("data-unlocked") === "true",
          defeated: actFourBossPanel.getAttribute("data-defeated") === "true",
          completedNodes: Number(actFourBossPanel.getAttribute("data-completed-nodes") ?? 0) || 0,
          requiredNodes: Number(actFourBossPanel.getAttribute("data-required-nodes") ?? 0) || 0,
          text: actFourBossPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          hasEnemyArt: isVisible(actFourBossPanel.querySelector(".enemy-art")),
          rect: rectOf(actFourBossPanel),
          inViewport: inViewport(actFourBossPanel)
        }
      : { visible: false, id: "", bossId: "", unlocked: false, defeated: false, completedNodes: 0, requiredNodes: 0, text: "", hasEnemyArt: false, rect: null, inViewport: false };
    const actFourCombatBrief = document.querySelector(".act-four-combat-brief");
    const actFourCombat = actFourCombatBrief && isVisible(actFourCombatBrief)
      ? {
          visible: true,
          id: actFourCombatBrief.getAttribute("data-act-four-node-id") ?? "",
          enemyId: actFourCombatBrief.getAttribute("data-enemy-id") ?? "",
          ruleId: actFourCombatBrief.getAttribute("data-rule-id") ?? actFourCombatBrief.getAttribute("data-act-four-rule") ?? "",
          turn: Number(actFourCombatBrief.getAttribute("data-turn") ?? 0) || 0,
          ruleTriggered: actFourCombatBrief.getAttribute("data-rule-triggered") === "true",
          meteorDamage: Number(actFourCombatBrief.getAttribute("data-meteor-damage") ?? 0) || 0,
          meteorShield: Number(actFourCombatBrief.getAttribute("data-meteor-shield") ?? 0) || 0,
          tailwindBurn: Number(actFourCombatBrief.getAttribute("data-tailwind-burn") ?? 0) || 0,
          tailwindFocus: Number(actFourCombatBrief.getAttribute("data-tailwind-focus") ?? 0) || 0,
          startingShield: Number(actFourCombatBrief.getAttribute("data-starting-shield") ?? 0) || 0,
          startingEnergy: Number(actFourCombatBrief.getAttribute("data-starting-energy") ?? 0) || 0,
          playerHpAttr: Number(actFourCombatBrief.getAttribute("data-player-hp") ?? 0) || 0,
          enemyHpAttr: Number(actFourCombatBrief.getAttribute("data-enemy-hp") ?? 0) || 0,
          enemyShieldAttr: Number(actFourCombatBrief.getAttribute("data-enemy-shield") ?? 0) || 0,
          enemyBurnAttr: Number(actFourCombatBrief.getAttribute("data-enemy-burn") ?? 0) || 0,
          energyAttr: Number(actFourCombatBrief.getAttribute("data-energy") ?? 0) || 0,
          shieldAttr: Number(actFourCombatBrief.getAttribute("data-shield") ?? 0) || 0,
          focusAttr: Number(actFourCombatBrief.getAttribute("data-focus") ?? 0) || 0,
          ruleEffect: actFourCombatBrief.getAttribute("data-rule-effect") ?? "",
          text: actFourCombatBrief.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(actFourCombatBrief),
          inViewport: inViewport(actFourCombatBrief)
        }
      : { visible: false, id: "", enemyId: "", ruleId: "", turn: 0, ruleTriggered: false, meteorDamage: 0, meteorShield: 0, tailwindBurn: 0, tailwindFocus: 0, startingShield: 0, startingEnergy: 0, playerHpAttr: 0, enemyHpAttr: 0, enemyShieldAttr: 0, enemyBurnAttr: 0, energyAttr: 0, shieldAttr: 0, focusAttr: 0, ruleEffect: "", text: "", rect: null, inViewport: false };
    const actFourBossCombatBrief = document.querySelector(".act-four-boss-combat-brief");
    const actFourBossCombat = actFourBossCombatBrief && isVisible(actFourBossCombatBrief)
      ? {
          visible: true,
          id: actFourBossCombatBrief.getAttribute("data-act-four-boss-id") ?? "",
          bossId: actFourBossCombatBrief.getAttribute("data-boss-id") ?? "",
          bossPhase: actFourBossCombatBrief.getAttribute("data-boss-phase") ?? "",
          bossPhaseTriggered: (actFourBossCombatBrief.getAttribute("data-boss-phase-triggered") ?? "").split(",").filter(Boolean),
          bossPhaseRules: actFourBossCombatBrief.getAttribute("data-boss-phase-rules") ?? "",
          playerHpAttr: Number(actFourBossCombatBrief.getAttribute("data-player-hp") ?? 0) || 0,
          enemyHpAttr: Number(actFourBossCombatBrief.getAttribute("data-enemy-hp") ?? 0) || 0,
          enemyShieldAttr: Number(actFourBossCombatBrief.getAttribute("data-enemy-shield") ?? 0) || 0,
          enemyBurnAttr: Number(actFourBossCombatBrief.getAttribute("data-enemy-burn") ?? 0) || 0,
          energyAttr: Number(actFourBossCombatBrief.getAttribute("data-energy") ?? 0) || 0,
          focusAttr: Number(actFourBossCombatBrief.getAttribute("data-focus") ?? 0) || 0,
          startingShield: Number(actFourBossCombatBrief.getAttribute("data-starting-shield") ?? 0) || 0,
          startingBurn: Number(actFourBossCombatBrief.getAttribute("data-starting-burn") ?? 0) || 0,
          text: actFourBossCombatBrief.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(actFourBossCombatBrief),
          inViewport: inViewport(actFourBossCombatBrief)
        }
      : { visible: false, id: "", bossId: "", bossPhase: "", bossPhaseTriggered: [], bossPhaseRules: "", playerHpAttr: 0, enemyHpAttr: 0, enemyShieldAttr: 0, enemyBurnAttr: 0, energyAttr: 0, focusAttr: 0, startingShield: 0, startingBurn: 0, text: "", rect: null, inViewport: false };
    const actFourAftermathPanel = document.querySelector(".act-four-aftermath-panel");
    const actFourAftermath = actFourAftermathPanel && isVisible(actFourAftermathPanel)
      ? {
          visible: true,
          id: actFourAftermathPanel.getAttribute("data-act-four-node-id") ?? "",
          enemyId: actFourAftermathPanel.getAttribute("data-enemy-id") ?? "",
          ruleId: actFourAftermathPanel.getAttribute("data-rule-id") ?? "",
          text: actFourAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1200),
          rect: rectOf(actFourAftermathPanel),
          inViewport: inViewport(actFourAftermathPanel)
        }
      : { visible: false, id: "", enemyId: "", ruleId: "", text: "", rect: null, inViewport: false };
    const actFourBossAftermathPanel = document.querySelector(".act-four-boss-aftermath-panel");
    const actFourBossAftermath = actFourBossAftermathPanel && isVisible(actFourBossAftermathPanel)
      ? {
          visible: true,
          id: actFourBossAftermathPanel.getAttribute("data-act-four-boss-id") ?? "",
          bossId: actFourBossAftermathPanel.getAttribute("data-boss-id") ?? "",
          text: actFourBossAftermathPanel.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(actFourBossAftermathPanel),
          inViewport: inViewport(actFourBossAftermathPanel)
        }
      : { visible: false, id: "", bossId: "", text: "", rect: null, inViewport: false };
    const summonPanelElement = document.querySelector(".summon-layout");
    const summonPanel = summonPanelElement && isVisible(summonPanelElement)
      ? {
          visible: true,
          ready: summonPanelElement.getAttribute("data-summon-ready") === "true",
          pity: Number(summonPanelElement.getAttribute("data-pity") ?? 0) || 0,
          tenCounter: Number(summonPanelElement.getAttribute("data-ten-counter") ?? 0) || 0,
          tickets: Number(summonPanelElement.getAttribute("data-tickets") ?? 0) || 0,
          crystals: Number(summonPanelElement.getAttribute("data-crystals") ?? 0) || 0,
          resultCount: Number(summonPanelElement.getAttribute("data-result-count") ?? 0) || 0,
          featuredRarity: summonPanelElement.getAttribute("data-featured-rarity") ?? "",
          revealId: Number(summonPanelElement.getAttribute("data-reveal-id") ?? 0) || 0,
          historyCount: Number(summonPanelElement.getAttribute("data-history-count") ?? 0) || 0,
          ratesDisclosed: summonPanelElement.querySelector(".banner-panel")?.getAttribute("data-rates-disclosed") === "true",
          rollButtons: Array.from(summonPanelElement.querySelectorAll("[data-summon-roll]")).filter(isVisible).map((button) => ({
            count: Number(button.getAttribute("data-summon-roll") ?? 0) || 0,
            disabled: button.disabled,
            text: labelOf(button),
            rect: rectOf(button),
            inViewport: inViewport(button)
          })),
          text: summonPanelElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1400),
          rect: rectOf(summonPanelElement),
          inViewport: inViewport(summonPanelElement)
        }
      : { visible: false, ready: false, pity: 0, tenCounter: 0, tickets: 0, crystals: 0, resultCount: 0, featuredRarity: "", revealId: 0, historyCount: 0, ratesDisclosed: false, rollButtons: [], text: "", rect: null, inViewport: false };
    const summonResultElement = document.querySelector(".summon-result-showcase");
    const summonResult = summonResultElement && isVisible(summonResultElement)
      ? {
          visible: true,
          heroineId: summonResultElement.getAttribute("data-heroine-id") ?? "",
          rarity: summonResultElement.getAttribute("data-rarity") ?? "",
          duplicate: summonResultElement.getAttribute("data-duplicate") === "true",
          memorySigils: Number(summonResultElement.getAttribute("data-memory-sigils") ?? 0) || 0,
          pityBefore: Number(summonResultElement.getAttribute("data-pity-before") ?? 0) || 0,
          pityAfter: Number(summonResultElement.getAttribute("data-pity-after") ?? 0) || 0,
          revealId: Number(summonResultElement.getAttribute("data-reveal-id") ?? 0) || 0,
          resultCount: Number(summonResultElement.getAttribute("data-result-count") ?? 0) || 0,
          collectionCount: Number(summonResultElement.getAttribute("data-collection-count") ?? 0) || 0,
          hasArt: Boolean(summonResultElement.querySelector(".summon-result-art img")),
          ledgerCount: Number(summonResultElement.querySelector("[data-summon-ledger]")?.getAttribute("data-summon-ledger-count") ?? 0) || 0,
          ledgerEntries: Array.from(summonResultElement.querySelectorAll(".summon-ledger-entry")).filter(isVisible).map((entry, index) => ({
            index,
            rarity: entry.getAttribute("data-ledger-rarity") ?? "",
            duplicate: entry.getAttribute("data-ledger-duplicate") === "true",
            text: entry.textContent.replace(/\s+/g, " ").trim(),
            rect: rectOf(entry),
            inViewport: inViewport(entry)
          })),
          text: summonResultElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          rect: rectOf(summonResultElement),
          inViewport: inViewport(summonResultElement)
        }
      : { visible: false, heroineId: "", rarity: "", duplicate: false, memorySigils: 0, pityBefore: 0, pityAfter: 0, revealId: 0, resultCount: 0, collectionCount: 0, hasArt: false, ledgerCount: 0, ledgerEntries: [], text: "", rect: null, inViewport: false };
    const summonRatesModalElement = document.querySelector(".rates-modal[data-summon-rates-modal='true']");
    const summonRatesModal = summonRatesModalElement && isVisible(summonRatesModalElement)
      ? {
          visible: true,
          pity: Number(summonRatesModalElement.getAttribute("data-pity") ?? 0) || 0,
          historyCount: Number(summonRatesModalElement.getAttribute("data-history-count") ?? 0) || 0,
          hasRates: summonRatesModalElement.querySelectorAll(".rate-card").length >= 4,
          hasPool: /Пул баннера/.test(summonRatesModalElement.textContent ?? ""),
          hasRules: /UR-гарант|Дубликаты|покупки/i.test(summonRatesModalElement.textContent ?? ""),
          text: summonRatesModalElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          rect: rectOf(summonRatesModalElement),
          inViewport: inViewport(summonRatesModalElement)
        }
      : { visible: false, pity: 0, historyCount: 0, hasRates: false, hasPool: false, hasRules: false, text: "", rect: null, inViewport: false };
    const operationsPanelElement = document.querySelector("[data-operations-panel='true']");
    const operationCards = Array.from(document.querySelectorAll(".operation-card")).filter(isVisible).map((card, index) => ({
      index,
      id: card.getAttribute("data-operation-id") ?? "",
      unlocked: card.getAttribute("data-operation-unlocked") === "true",
      gate: card.getAttribute("data-operation-gate") ?? "",
      endgame: card.getAttribute("data-operation-endgame") === "true",
      rank: Number(card.getAttribute("data-operation-rank") ?? 0) || 0,
      readiness: Number(card.getAttribute("data-operation-readiness") ?? 0) || 0,
      score: Number(card.getAttribute("data-operation-score") ?? 0) || 0,
      firstClear: card.getAttribute("data-first-clear") === "true",
      text: card.textContent.replace(/\s+/g, " ").trim().slice(0, 1100),
      rect: rectOf(card),
      inViewport: inViewport(card)
    }));
    const operationsPanel = operationsPanelElement && isVisible(operationsPanelElement)
      ? {
          visible: true,
          cleared: Number(operationsPanelElement.getAttribute("data-operations-cleared") ?? 0) || 0,
          bestScore: Number(operationsPanelElement.getAttribute("data-best-operation-score") ?? 0) || 0,
          endgameUnlocked: Number(operationsPanelElement.getAttribute("data-endgame-unlocked") ?? 0) || 0,
          cards: operationCards,
          text: operationsPanelElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1800),
          rect: rectOf(operationsPanelElement),
          inViewport: inViewport(operationsPanelElement)
        }
      : { visible: false, cleared: 0, bestScore: 0, endgameUnlocked: 0, cards: [], text: "", rect: null, inViewport: false };
    const operationPayoffElement = document.querySelector("[data-operation-payoff='true']");
    const operationPayoff = operationPayoffElement && isVisible(operationPayoffElement)
      ? {
          visible: true,
          id: operationPayoffElement.getAttribute("data-operation-id") ?? "",
          rank: Number(operationPayoffElement.getAttribute("data-operation-rank") ?? 0) || 0,
          score: Number(operationPayoffElement.getAttribute("data-operation-score") ?? 0) || 0,
          readiness: Number(operationPayoffElement.getAttribute("data-operation-readiness") ?? 0) || 0,
          gate: operationPayoffElement.getAttribute("data-operation-gate") ?? "",
          firstClear: operationPayoffElement.getAttribute("data-first-clear") === "true",
          endgame: operationPayoffElement.getAttribute("data-endgame") === "true",
          text: operationPayoffElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1800),
          rect: rectOf(operationPayoffElement),
          inViewport: inViewport(operationPayoffElement)
        }
      : { visible: false, id: "", rank: 0, score: 0, readiness: 0, gate: "", firstClear: false, endgame: false, text: "", rect: null, inViewport: false };
    const visualNovelElement = document.querySelector(".vn-scene");
    const visualNovelProgress = visualNovelElement?.querySelector(".vn-scene__progress");
    const visualNovel = visualNovelElement && isVisible(visualNovelElement)
      ? {
          visible: true,
          sceneId: visualNovelElement.getAttribute("data-scene-id") ?? "",
          title: textOf(".vn-scene__header h2", visualNovelElement),
          speaker: textOf(".vn-scene__speaker", visualNovelElement),
          beatText: textOf(".vn-scene__speech blockquote", visualNovelElement),
          beat: Number(visualNovelProgress?.getAttribute("aria-valuenow") ?? 0) || 0,
          totalBeats: Number(visualNovelProgress?.getAttribute("aria-valuemax") ?? 0) || 0,
          primaryText: buttonData.find((button) => button.insideVisualNovel && button.visualNovelAction === "advance")?.text ?? "",
          canSkip: buttonData.some((button) => button.insideVisualNovel && button.visualNovelAction === "skip" && !button.disabled),
          text: visualNovelElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1600),
          rect: rectOf(visualNovelElement)
        }
      : { visible: false, sceneId: "", title: "", speaker: "", beatText: "", beat: 0, totalBeats: 0, primaryText: "", canSkip: false, text: "", rect: null };
    const tutorialElement = document.querySelector(".tutorial-panel");
    const tutorial = tutorialElement && isVisible(tutorialElement)
      ? {
          visible: true,
          step: tutorialElement.getAttribute("data-tutorial-step") ?? "",
          canSkip: buttonData.some((button) => button.insideTutorial && button.tutorialAction === "skip" && !button.disabled),
          text: tutorialElement.textContent.replace(/\s+/g, " ").trim().slice(0, 1000)
        }
      : { visible: false, step: "", canSkip: false, text: "" };
    const panelData = (selector) => {
      const element = document.querySelector(selector);
      return element && isVisible(element)
        ? {
            visible: true,
            text: element.textContent.replace(/\s+/g, " ").trim().slice(0, 900),
            rect: rectOf(element),
            inViewport: inViewport(element)
          }
        : { visible: false, text: "", rect: null, inViewport: false };
    };
    const bodyText = document.body.innerText;
    return {
      url: window.location.href,
      title: document.title,
      rootChildren: document.querySelector("#root")?.children.length ?? 0,
      appShellVisible: isVisible(document.querySelector(".app-shell")),
      bodyTextSample: bodyText.slice(0, 1000),
      bodyTextLength: bodyText.length,
      activeTab: activeNav?.textContent?.replace(/\s+/g, " ").trim() ?? "",
      currentScene: {
        district: textOf(".battle-topline .eyebrow"),
        title: textOf(".battle-topline h2"),
        type: textOf(".battle-topline .rarity-chip")
      },
      inCombat: Boolean(document.querySelector(".combat-grid")),
      rewardVisible: isVisible(document.querySelector(".reward-panel")),
      actThreeRewardVisible: isVisible(document.querySelector(".act-three-reward-panel")),
      actThreeBossRewardVisible: isVisible(document.querySelector(".act-three-boss-reward-panel")),
      actFourRewardVisible: isVisible(document.querySelector(".act-four-reward-panel")),
      actFourBossRewardVisible: isVisible(document.querySelector(".act-four-boss-reward-panel")),
      rewardText: textOf(".reward-panel"),
      lostVisible: buttonData.some((button) => /Повторить бой/.test(button.text) && !button.disabled),
      campaignCompleteVisible: /АКТ I ЗАВЕРШЕН|Акт I завершен/i.test(bodyText),
      actTwoCombatVisible: /Контракт/.test(textOf(".battle-topline .rarity-chip")) || isVisible(document.querySelector(".act-two-combat-brief")),
      actTwoCombatContract,
      actTwoPrep,
      actTwoRouteEvent,
      actTwoAftermath,
      actTwoRouteLedger,
      actTwoMiniBoss,
      actTwoMiniBossCombat,
      actTwoMiniBossAftermath,
      actThreePanel,
      actThreeRouteEvent,
      actThreeRouteLedger,
      actThreeBoss,
      actThreeCombat,
      actThreeBossCombat,
      actThreeAftermath,
      actThreeBossAftermath,
      actFourPanel,
      actFourBoss,
      actFourCombat,
      actFourBossCombat,
      actFourAftermath,
      actFourBossAftermath,
      summonPanel,
      summonResult,
      summonRatesModal,
      operationsPanel,
      operationPayoff,
      visualNovel,
      tutorial,
      actTwoVisible: isVisible(document.querySelector(".act-two-panel")),
      eventVisible: isVisible(document.querySelector(".event-panel")),
      confrontationVisible: isVisible(document.querySelector(".confrontation-scene")),
      playerHp,
      energy,
      shield: Number(statBlocks.find((entry) => entry.label === "Щит")?.value ?? 0) || 0,
      enemyShield,
      focus: Number(statBlocks.find((entry) => entry.label === "Фокус")?.value ?? 0) || 0,
      enemyHp,
      enemyWeak,
      intent: {
        label: textOf(".intent-card strong"),
        text: textOf(".intent-card span")
      },
      combatLogText: textOf(".combat-log"),
      piles: Array.from(document.querySelectorAll(".pile-row span")).map((entry) => entry.textContent.replace(/\s+/g, " ").trim()),
      handCards,
      handStats: {
        total: handCards.length,
        visible: handCards.filter((card) => card.inViewport).length,
        offscreen: handCards.filter((card) => !card.inViewport).length,
        missingArt: handCards.filter((card) => !card.hasArt).length
      },
      rewardCards,
      animationNames,
      visibleButtons: buttonData,
      routeNodes,
      actTwoContracts,
      guidedCoach: panelData(".guided-coach-panel"),
      economyPlanner: panelData(".economy-planner-panel"),
      supportValueProof: panelData(".support-value-ledger"),
      scroll: {
        x: Math.round(window.scrollX),
        y: Math.round(window.scrollY),
        height: Math.round(document.documentElement.scrollHeight),
        viewportHeight: Math.round(window.innerHeight)
      }
    };
  });
}

function chooseAction(state, step) {
  const allButtons = state.visibleButtons.filter((button) => !button.disabled);
  const buttons = state.visualNovel?.visible
    ? allButtons.filter((button) => button.insideVisualNovel)
    : allButtons;
  const byText = (pattern) => buttons.find((button) => pattern.test(button.text));

  if (state.activeTab && !summary.tabsVisited.includes(state.activeTab)) {
    summary.tabsVisited.push(state.activeTab);
  }

  if (state.visualNovel?.visible) {
    const advance = buttons.find((button) => button.visualNovelAction === "advance");
    if (advance) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: advance.index,
        reason: `advance blocking VN scene ${state.visualNovel.sceneId || "unknown"} at beat ${state.visualNovel.beat}/${state.visualNovel.totalBeats}`
      };
    }
    const skip = buttons.find((button) => button.visualNovelAction === "skip");
    if (skip) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: skip.index,
        reason: `skip blocking VN scene ${state.visualNovel.sceneId || "unknown"} because no primary advance is available`
      };
    }
    return { kind: "done", reason: `blocking VN scene ${state.visualNovel.sceneId || "unknown"} has no actionable controls` };
  }

  const ruButton = buttons.find((button) => /^RU$/i.test(button.text));
  if (ruButton && !ruButton.className.split(/\s+/).includes("active")) {
    return { kind: "buttonExactIndex", buttonIndex: ruButton.index, reason: "restore Russian UI required by deterministic selectors" };
  }

  if (state.tutorial?.visible) {
    const tutorialSkip = buttons.find((button) => button.insideTutorial && button.tutorialAction === "skip");
    if (tutorialSkip) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: tutorialSkip.index,
        reason: `skip tutorial step ${state.tutorial.step || "unknown"} before campaign automation`
      };
    }
  }

  if (
    summary.campaignCompletionSeen &&
    contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts &&
    summary.actTwoMiniBossResolvedIds.length === 0
  ) {
    const miniBossButton = buttons.find((button) => /Начать арбитраж/.test(button.text));
    if (state.actTwoMiniBoss?.visible && state.actTwoMiniBoss.unlocked && !state.actTwoMiniBoss.defeated && miniBossButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: miniBossButton.index,
        reason: "start Act II mini-boss after route ledger is complete"
      };
    }
  }

  if (
    summary.campaignCompletionSeen &&
    contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts &&
    summary.actTwoMiniBossResolvedIds.length > 0 &&
    contractCoverageCount(summary.actThreeNodesResolvedIds) < requiredActThreeDives
  ) {
    if (!/Кампания/.test(state.activeTab)) {
      return { kind: "button", text: "Кампания", reason: "return to campaign to continue Act III dive route" };
    }
    const diveButton = buttons.find((button) => /Начать погружение/.test(button.text));
    if (state.actThreePanel?.visible && state.actThreePanel.unlocked && diveButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: diveButton.index,
        reason: `start Act III dive ${contractCoverageCount(summary.actThreeNodesResolvedIds) + 1}/${requiredActThreeDives} after Act II Arbiter verdict`
      };
    }
  }

  if (
    summary.campaignCompletionSeen &&
    contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts &&
    summary.actTwoMiniBossResolvedIds.length > 0 &&
    contractCoverageCount(summary.actThreeNodesResolvedIds) >= requiredActThreeDives &&
    summary.actThreeBossResolvedIds.length === 0
  ) {
    if (!/Кампания/.test(state.activeTab)) {
      return { kind: "button", text: "Кампания", reason: "return to campaign to resolve Act III route event and finale boss" };
    }
    if (state.actThreeRouteEvent?.visible) {
      const wantedChoiceId = actThreeRouteEventChoiceForEvent(state.actThreeRouteEvent.id);
      const routeButton =
        buttons.find((button) => button.actThreeRouteEventChoice?.id === wantedChoiceId && /Выбрать правду/.test(button.text)) ??
        buttons.find((button) => /Выбрать правду/.test(button.text));
      if (routeButton) {
        return {
          kind: "buttonExactIndex",
          buttonIndex: routeButton.index,
          reason: `select Act III route event ${routeButton.actThreeRouteEventChoice?.id ?? "unknown"} for ${state.actThreeRouteEvent.id}`
        };
      }
    }
    const bossButton = buttons.find((button) => /Начать финал/.test(button.text));
    if (state.actThreeBoss?.visible && state.actThreeBoss.unlocked && !state.actThreeBoss.defeated && bossButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: bossButton.index,
        reason: "start Act III final boss after lower dome route choice"
      };
    }
    if (state.actThreeBoss?.visible && !state.actThreeBoss.unlocked && state.actThreeBoss.completedDives >= state.actThreeBoss.requiredDives && state.actThreeBoss.routeEventCount === 0) {
      return { kind: "done", reason: "Act III finale boss stayed locked after all dives without route event" };
    }
  }

  if (
    summary.campaignCompletionSeen &&
    contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts &&
    summary.actTwoMiniBossResolvedIds.length > 0 &&
    contractCoverageCount(summary.actThreeNodesResolvedIds) >= requiredActThreeDives &&
    summary.actThreeBossResolvedIds.length > 0 &&
    summary.actFourBossResolvedIds.length === 0
  ) {
    if (!/Кампания/.test(state.activeTab)) {
      return { kind: "button", text: "Кампания", reason: "return to campaign to continue Act IV Comet Edge after Act III finale" };
    }
    if (contractCoverageCount(summary.actFourNodesResolvedIds) < requiredActFourNodes) {
      if (!state.actFourCombat?.visible && !state.rewardVisible && !state.lostVisible) {
        const cometButton = buttons.find((button) => /Начать маршрут/.test(button.text));
        if (state.actFourPanel?.visible && state.actFourPanel.unlocked && cometButton) {
          return {
            kind: "buttonExactIndex",
            buttonIndex: cometButton.index,
            reason: `start Act IV route ${contractCoverageCount(summary.actFourNodesResolvedIds) + 1}/${requiredActFourNodes} after Act III finale`
          };
        }
        return { kind: "done", reason: "Act IV route was not available after Act III finale" };
      }
    } else if (summary.actFourBossResolvedIds.length === 0) {
      if (!state.actFourBossCombat?.visible && !state.rewardVisible && !state.lostVisible) {
        const bossButton = buttons.find((button) => /Начать ядро кометы/.test(button.text));
        if (state.actFourBoss?.visible && state.actFourBoss.unlocked && !state.actFourBoss.defeated && bossButton) {
          return {
            kind: "buttonExactIndex",
            buttonIndex: bossButton.index,
            reason: "start Act IV final boss after comet routes"
          };
        }
        return { kind: "done", reason: "Act IV final boss was not available after comet routes" };
      }
    }
  }

  if (
    summary.campaignCompletionSeen &&
    contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts &&
    summary.actTwoMiniBossResolvedIds.length > 0 &&
    contractCoverageCount(summary.actThreeNodesResolvedIds) >= requiredActThreeDives &&
    summary.actThreeBossResolvedIds.length > 0 &&
    summary.actFourBossResolvedIds.length > 0
  ) {
    if (summary.economyPlannerSeen === 0 && !/Задания/.test(state.activeTab)) {
      return { kind: "button", text: "Задания", reason: "inspect economy planner after proven Act IV chapter progress" };
    }
    if (summary.economyPlannerSeen > 0 && (!summary.summonRatesSeenBeforeRoll || !summary.summonResultProof)) {
      if (!/Призыв/.test(state.activeTab)) {
        return { kind: "button", text: "Призыв", reason: "inspect summon flow after economy planner and before support proof" };
      }
      if (state.summonRatesModal?.visible) {
        return { kind: "button", text: "Закрыть", reason: "close summon rates modal after proving rates disclosure" };
      }
      if (!summary.summonRatesSeenBeforeRoll) {
        return { kind: "button", text: "Шансы, гарант и история", reason: "open summon rates disclosure before spending resources" };
      }
      if (!summary.summonResultProof && state.summonPanel?.ready) {
        const rollButton =
          buttons.find((button) => button.summonRollCount === 10 && !button.disabled) ??
          buttons.find((button) => button.summonRollCount === 1 && !button.disabled) ??
          buttons.find((button) => /1 призыв|10 призывов/.test(button.text));
        if (rollButton) {
          return {
            kind: "buttonExactIndex",
            buttonIndex: rollButton.index,
            reason: `perform user-visible summon roll after rates disclosure (${rollButton.summonRollCount || rollButton.text})`
          };
        }
      }
    }
    if (summary.economyPlannerSeen > 0 && summary.supportValueProofSeen === 0 && !/Магазин/.test(state.activeTab)) {
      return { kind: "button", text: "Магазин", reason: "inspect support value proof after economy planner" };
    }
    if (summary.economyPlannerSeen > 0 && summary.summonResultProof && summary.supportValueProofSeen > 0 && summary.endgameOperationResolvedIds.length === 0) {
      if (!/Операции/.test(state.activeTab)) {
        return { kind: "button", text: "Операции", reason: "inspect post-Act-IV endgame operations after summon and support proof" };
      }
      const endgameButton =
        buttons.find((button) => button.operation?.endgame && button.operation.gate === "actFourBoss" && button.operation.unlocked && /Стабилизировать/.test(button.text));
      if (endgameButton) {
        return {
          kind: "buttonExactIndex",
          buttonIndex: endgameButton.index,
          reason: `run post-Act-IV operation ${endgameButton.operation?.id ?? "unknown"} after proving campaign and economy loop`
        };
      }
      return { kind: "done", reason: "post-Act-IV operation was not available after Act IV finale" };
    }
    if (summary.economyPlannerSeen > 0 && summary.summonResultProof && summary.supportValueProofSeen > 0 && summary.endgameOperationResolvedIds.length > 0) {
      return { kind: "done", reason: "campaign, Act II, Act III finale, Act IV, economy planner, summon flow, support proof, and post-Act-IV operation inspected" };
    }
  }

  if (state.actTwoPrep?.visible) {
    const wantedPrepId = prepChoiceForContractIndex(contractCoverageCount(summary.actTwoContractsResolvedIds));
    const prepButton =
      buttons.find((button) => button.actTwoPrepChoice?.id === wantedPrepId && /Начать рейс/.test(button.text)) ??
      buttons.find((button) => /Начать рейс/.test(button.text));
    if (prepButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: prepButton.index,
        reason: `select Act II prep ${prepButton.actTwoPrepChoice?.id ?? "unknown"} for ${state.actTwoPrep.contractId}`
      };
    }
  }

  if (state.actTwoRouteEvent?.visible) {
    const wantedChoiceId = routeEventChoiceForEvent(state.actTwoRouteEvent.id);
    const routeButton =
      buttons.find((button) => button.actTwoRouteEventChoice?.id === wantedChoiceId && /Выбрать маршрут/.test(button.text)) ??
      buttons.find((button) => /Выбрать маршрут/.test(button.text));
    if (routeButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: routeButton.index,
        reason: `select Act II route event ${routeButton.actTwoRouteEventChoice?.id ?? "unknown"} for ${state.actTwoRouteEvent.id}`
      };
    }
  }

  if (state.campaignCompleteVisible) {
    const actTwoButton = buttons.find((button) => /Подготовить рейс|Выйти на рейс/.test(button.text));
    if (actTwoButton && contractCoverageCount(summary.actTwoContractsResolvedIds) < requiredActTwoContracts) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: actTwoButton.index,
        reason: `open Act II prep ${contractCoverageCount(summary.actTwoContractsResolvedIds) + 1}/${requiredActTwoContracts} after Act I completion`
      };
    }
    const miniBossButton = buttons.find((button) => /Начать арбитраж/.test(button.text));
    if (miniBossButton && summary.actTwoMiniBossResolvedIds.length === 0) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: miniBossButton.index,
        reason: "start Act II mini-boss from campaign completion screen"
      };
    }
    if (summary.actTwoMiniBossResolvedIds.length === 0 && contractCoverageCount(summary.actTwoContractsResolvedIds) >= requiredActTwoContracts) {
      return { kind: "done", reason: "Act II mini-boss not available after required contracts" };
    }
    const diveButton = buttons.find((button) => /Начать погружение/.test(button.text));
    if (summary.actTwoMiniBossResolvedIds.length > 0 && contractCoverageCount(summary.actThreeNodesResolvedIds) < requiredActThreeDives && diveButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: diveButton.index,
        reason: `start Act III dive ${contractCoverageCount(summary.actThreeNodesResolvedIds) + 1}/${requiredActThreeDives} from campaign completion screen`
      };
    }
    if (summary.actTwoMiniBossResolvedIds.length > 0 && contractCoverageCount(summary.actThreeNodesResolvedIds) < requiredActThreeDives) {
      return { kind: "done", reason: "Act III mini-location dive route not available after Act II mini-boss" };
    }
    if (summary.actTwoMiniBossResolvedIds.length > 0 && contractCoverageCount(summary.actThreeNodesResolvedIds) >= requiredActThreeDives && summary.actThreeBossResolvedIds.length === 0) {
      if (state.actThreeRouteEvent?.visible) {
        const wantedChoiceId = actThreeRouteEventChoiceForEvent(state.actThreeRouteEvent.id);
        const routeButton =
          buttons.find((button) => button.actThreeRouteEventChoice?.id === wantedChoiceId && /Выбрать правду/.test(button.text)) ??
          buttons.find((button) => /Выбрать правду/.test(button.text));
        if (routeButton) {
          return {
            kind: "buttonExactIndex",
            buttonIndex: routeButton.index,
            reason: `select Act III route event ${routeButton.actThreeRouteEventChoice?.id ?? "unknown"} from campaign completion screen`
          };
        }
      }
      const bossButton = buttons.find((button) => /Начать финал/.test(button.text));
      if (state.actThreeBoss?.visible && state.actThreeBoss.unlocked && !state.actThreeBoss.defeated && bossButton) {
        return {
          kind: "buttonExactIndex",
          buttonIndex: bossButton.index,
          reason: "start Act III final boss from campaign completion screen"
        };
      }
      return { kind: "done", reason: "Act III final boss not available after all dives" };
    }
    if (summary.actThreeBossResolvedIds.length > 0 && contractCoverageCount(summary.actFourNodesResolvedIds) < requiredActFourNodes) {
      const cometButton = buttons.find((button) => /Начать маршрут/.test(button.text));
      if (state.actFourPanel?.visible && state.actFourPanel.unlocked && cometButton) {
        return {
          kind: "buttonExactIndex",
          buttonIndex: cometButton.index,
          reason: `start Act IV route ${contractCoverageCount(summary.actFourNodesResolvedIds) + 1}/${requiredActFourNodes} from campaign completion screen`
        };
      }
      return { kind: "done", reason: "Act IV route not available after Act III finale from campaign completion screen" };
    }
    if (summary.actThreeBossResolvedIds.length > 0 && contractCoverageCount(summary.actFourNodesResolvedIds) >= requiredActFourNodes && summary.actFourBossResolvedIds.length === 0) {
      const bossButton = buttons.find((button) => /Начать ядро кометы/.test(button.text));
      if (state.actFourBoss?.visible && state.actFourBoss.unlocked && !state.actFourBoss.defeated && bossButton) {
        return {
          kind: "buttonExactIndex",
          buttonIndex: bossButton.index,
          reason: "start Act IV final boss from campaign completion screen"
        };
      }
      return { kind: "done", reason: "Act IV final boss not available after all comet routes" };
    }
    if (summary.economyPlannerSeen === 0) {
      return { kind: "button", text: "Задания", reason: "inspect economy planner after Act IV route" };
    }
    if (!summary.summonRatesSeenBeforeRoll || !summary.summonResultProof) {
      return { kind: "button", text: "Призыв", reason: "inspect summon flow after economy planner" };
    }
    if (summary.supportValueProofSeen === 0) {
      return { kind: "button", text: "Магазин", reason: "inspect support value proof after economy planner" };
    }
    if (summary.endgameOperationResolvedIds.length === 0) {
      return { kind: "button", text: "Операции", reason: "inspect post-Act-IV endgame operations from campaign completion screen" };
    }
    return { kind: "done", reason: "campaign act completion screen reached after Act IV, economy probes, and post-Act-IV operation" };
  }
  if (step === 1 && state.visibleButtons.some((button) => /Скрыть/.test(button.text))) {
    return { kind: "button", text: "Скрыть", reason: "hide tutorial after reading it" };
  }
  if (!state.inCombat && !/Кампания/.test(state.activeTab)) {
    return { kind: "button", text: "Кампания", reason: "return to campaign progression" };
  }
  if (state.rewardVisible) {
    const rewardButtons = buttons.filter((button) => button.rewardCard || /^Забрать$/i.test(button.text));
    const reward = weightedPick(
      rewardButtons.map((button) => ({
        item: button,
        weight: button.text.includes("UR") ? 7 : button.text.includes("SSR") ? 5 : button.text.includes("SR") ? 3 : 1
      }))
    );
    return {
      kind: "buttonExactIndex",
      buttonIndex: reward?.index,
      reason: state.actFourBossCombat?.visible
        ? "claim Act IV boss reward after combat victory"
        : state.actFourCombat?.visible
        ? "claim Act IV route reward after combat victory"
        : state.actThreeBossCombat?.visible
        ? "claim Act III boss reward after combat victory"
        : state.actThreeCombat?.visible
        ? "claim Act III dive reward after combat victory"
        : state.actTwoMiniBossCombat?.visible
        ? "claim Act II mini-boss reward after combat victory"
        : state.actTwoCombatVisible
          ? "claim Act II contract reward after combat victory"
          : "claim the highest-value visible reward",
      fallbackText: "Забрать"
    };
  }
  if (state.lostVisible) {
    return { kind: "button", text: "Повторить бой", reason: "retry after loss" };
  }
  if (state.inCombat) {
    const playable = state.handCards.filter((card) => !card.disabled);
    if (playable.length > 0 && rng() > 0.05) {
      const chosen = chooseCard(playable, state);
      return { kind: "card", cardIndex: chosen.index, reason: chosen.reason, card: chosen };
    }
    const endTurnButton = byText(/Завершить ход/);
    if (endTurnButton) {
      return {
        kind: "buttonExactIndex",
        buttonIndex: endTurnButton.index,
        reason: playable.length === 0 ? "no affordable cards visible" : "human-like pause to preserve energy/hand"
      };
    }
  }
  if (state.eventVisible) {
    const reward = buttons.find((button) => button.rewardCard);
    if (reward) {
      return { kind: "buttonExactIndex", buttonIndex: reward.index, reason: "resolve event by choosing a visible card reward" };
    }
    if (byText(/Разобрать сигнал/)) {
      return { kind: "button", text: "Разобрать сигнал", reason: "resolve visible story event" };
    }
  }
  if (state.confrontationVisible) {
    const primary =
      buttons.find((button) => button.className.split(/\s+/).includes("primary-action")) ??
      buttons.find((button) => /Войти|сердце|башн|спаса|Держим|Начать|Прорваться|снять защит/.test(button.text));
    if (primary) {
      return { kind: "buttonExactIndex", buttonIndex: primary.index, reason: "start boss confrontation from visible choice" };
    }
  }
  if (byText(/Начать бой/)) {
    return { kind: "button", text: "Начать бой", reason: "start next campaign battle" };
  }
  if (byText(/Дальше/) && rng() < 0.45) {
    return { kind: "button", text: "Дальше", reason: "read tutorial step and advance" };
  }
  if (byText(/Скрыть/)) {
    return { kind: "button", text: "Скрыть", reason: "dismiss tutorial overlay blocking play" };
  }
  if (byText(/Открыть/)) {
    return { kind: "button", text: "Открыть", reason: "follow tutorial prompt when no stronger action is visible" };
  }
  if (buttons.length > 0) {
    const safe = buttons.filter(
      (button) =>
        !button.className.split(/\s+/).includes("nav-button") &&
        !/^(?:RU|EN)$/i.test(button.text) &&
        !/Поддержать|preview|Лимит|Сброс/.test(button.text)
    );
    const picked = safe.length > 0 ? safe[Math.floor(rng() * safe.length)] : buttons[Math.floor(rng() * buttons.length)];
    return { kind: "buttonExactIndex", buttonIndex: picked.index, reason: "explore available visible action" };
  }
  return { kind: "done", reason: "no visible useful actions" };
}

function prepChoiceForContractIndex(index) {
  return ["safe-route", "express-route", "memory-wager"][index % 3];
}

function routeEventChoiceForEvent(eventId) {
  return {
    act2_event_switchyard: "inspect-switch",
    act2_event_echo_car: "rescue-passengers",
    act2_event_debt_gate: "spend-debt"
  }[eventId] ?? "";
}

function actThreeRouteEventChoiceForEvent(eventId) {
  return {
    act3_lower_dome_choice: "save-vesta-name"
  }[eventId] ?? "";
}

function chooseCard(playable, state) {
  const lowHp = state.playerHp && state.playerHp.current <= Math.max(18, state.playerHp.max * 0.42);
  const enemyLow = state.enemyHp && state.enemyHp.current <= Math.max(14, state.enemyHp.max * 0.28);
  const pressureDive = state.actThreeCombat?.visible && state.actThreeCombat.ruleId === "pressure-tide";
  const oxygenDive = state.actThreeCombat?.visible && state.actThreeCombat.ruleId === "oxygen-debt";
  const focusDive = state.actThreeCombat?.visible && state.actThreeCombat.ruleId === "focus-echo";
  const actThreeBoss = state.actThreeBossCombat?.visible;
  const meteorRoute = state.actFourCombat?.visible && state.actFourCombat.ruleId === "meteor-countdown";
  const tailwindRoute = state.actFourCombat?.visible && state.actFourCombat.ruleId === "tailwind-burn";
  const actFourBoss = state.actFourBossCombat?.visible;
  const incomingDamage = parseIncomingDamage(state.intent?.text ?? "");
  const netIncoming = Math.max(0, incomingDamage - (state.shield ?? 0));
  const danger =
    Boolean(state.playerHp) &&
    (netIncoming >= 12 || state.playerHp.current - netIncoming <= Math.max(18, state.playerHp.max * 0.45));
  const lethalIncoming = Boolean(state.playerHp) && state.playerHp.current - netIncoming <= 0;
  const choices = playable.map((card) => {
    const text = `${card.name} ${card.type} ${card.text}`.toLowerCase();
    const isAttack = /урон|атака|разрез|искра|slash|sting/.test(text);
    const isDefense = /щит|барьер|защит/.test(text);
    const isHealing = /восстанов|леч|heal|оз/.test(text);
    let weight = 1 + rng() * 1.5;
    if (isAttack) weight += enemyLow ? 5 : 2.4;
    if (/слаб|weak/.test(text)) weight += 3.2;
    if (danger && isAttack && !isDefense && !isHealing) weight -= lethalIncoming ? 8 : enemyLow ? 2.5 : 3.5;
    if (isDefense) weight += lethalIncoming ? 18 : danger ? 12 : lowHp ? 6 : pressureDive || actThreeBoss ? 4.2 : 0.8;
    if (isHealing) weight += lethalIncoming ? 14 : lowHp ? 7 : danger ? 4 : 0.3;
    if (/фокус|добор|энерг/.test(text)) weight += focusDive || actThreeBoss || tailwindRoute || actFourBoss ? 4.2 : 1.4;
    if (/горен|пепель|гербар/.test(text)) weight += meteorRoute || tailwindRoute || actFourBoss ? 6 : 1.6;
    if (oxygenDive && card.cost === (state.energy?.current ?? 0)) weight += 5.5;
    if (oxygenDive && card.cost > 0 && card.cost <= (state.energy?.current ?? 0)) weight += 2;
    if (focusDive && /фокус/.test(text)) weight += 5;
    if (tailwindRoute && card.cost >= Math.max(0, (state.energy?.current ?? 0) - 1)) weight += 3.5;
    if (meteorRoute && /горен|пепель|гербар/.test(text)) weight += 5;
    if (card.cost <= (state.energy?.current ?? 0)) weight += 0.8;
    return { item: card, weight };
  });
  const picked = weightedPick(choices) ?? playable[0];
  return {
    ...picked,
    reason: `play visible card using heuristic: ${picked.name}, lowHp=${Boolean(lowHp)}, enemyLow=${Boolean(enemyLow)}, incoming=${incomingDamage}, danger=${danger}, actThreeRule=${state.actThreeCombat?.ruleId ?? (actThreeBoss ? "boss" : "none")}, actFourRule=${state.actFourCombat?.ruleId ?? (actFourBoss ? "boss" : "none")}`
  };
}

function parseIncomingDamage(text) {
  const multi = text.match(/(\d+)\s*x\s*(\d+)/i);
  if (multi) {
    return Number(multi[1]) * Number(multi[2]);
  }
  const single = text.match(/(\d+)\s*(?:урона|урон)/i);
  return single ? Number(single[1]) : 0;
}

async function performAction(page, decision, state, step) {
  if (decision.kind === "button") {
    return clickButtonByText(page, decision.text, decision.reason, step);
  }
  if (decision.kind === "buttonExactIndex") {
    const buttonState = state.visibleButtons.find((button) => button.index === decision.buttonIndex);
    if (buttonState) {
      if (state.visualNovel?.visible && !buttonState.insideVisualNovel) {
        await log("action_skipped", {
          step,
          reason: "refused to click an underlying action while the VN overlay is active",
          decision,
          button: buttonState.text,
          sceneId: state.visualNovel.sceneId
        });
        return false;
      }
      const locator = page.locator("button").nth(buttonState.domIndex);
      await clickLocator(page, locator, decision.reason, step, { text: buttonState.text, kind: "button", wasInViewport: buttonState.inViewport });
      recordButtonEffect(buttonState.text, decision.reason, { button: buttonState, state });
      return true;
    }
    if (decision.fallbackText) {
      return clickButtonByText(page, decision.fallbackText, `${decision.reason}; fallback`, step);
    }
  }
  if (decision.kind === "card") {
    const cardState = state.handCards.find((card) => card.index === decision.cardIndex);
    if (!cardState) {
      await log("action_skipped", { step, reason: "chosen card disappeared", decision });
      return false;
    }
    const locator = page.locator(".hand-band .combat-card").nth(cardState.index);
    await clickLocator(page, locator, decision.reason, step, { text: cardState.name, kind: "card", wasInViewport: cardState.inViewport, card: cardState });
    summary.cardsPlayed += 1;
    if (state.actThreeCombat?.visible) {
      summary.actThreeCardsPlayed += 1;
    }
    if (state.actThreeBossCombat?.visible) {
      summary.actThreeBossCardsPlayed += 1;
    }
    if (state.actFourCombat?.visible) {
      summary.actFourCardsPlayed += 1;
    }
    if (state.actFourBossCombat?.visible) {
      summary.actFourBossCardsPlayed += 1;
    }
    return true;
  }
  await log("action_skipped", { step, decision });
  return false;
}

async function clickButtonByText(page, text, reason, step) {
  const locator = page.getByRole("button", { name: new RegExp(escapeRegExp(text)) }).first();
  const clicked = await clickLocator(page, locator, reason, step, { text, kind: "button" }).catch(async (error) => {
    await log("action_failed", { step, reason, text, error: error.message });
    return false;
  });
  if (!clicked) return false;
  recordButtonEffect(text, reason);
  return true;
}

function recordButtonEffect(text, reason = "", meta = {}) {
  if (meta.button?.insideTutorial && meta.button?.tutorialAction === "skip") {
    summary.tutorialSkipped = true;
  }
  if (/Начать рейс/.test(text)) {
    if (meta.button?.actTwoPrepChoice?.id && !summary.actTwoPrepChoicesSelectedIds.includes(meta.button.actTwoPrepChoice.id)) {
      summary.actTwoPrepChoicesSelectedIds.push(meta.button.actTwoPrepChoice.id);
    }
    if (meta.state?.actTwoPrep?.contractId && meta.button?.actTwoPrepChoice?.id) {
      summary.actTwoPrepSelections.push({
        contractId: meta.state.actTwoPrep.contractId,
        rule: meta.state.actTwoPrep.rule,
        prepChoiceId: meta.button.actTwoPrepChoice.id,
        title: meta.button.actTwoPrepChoice.title
      });
    }
  }
  if (/Выбрать маршрут/.test(text)) {
    summary.rewardsClaimed += 1;
    const choice = meta.button?.actTwoRouteEventChoice;
    if (choice?.eventId) {
      addContractCoverage(summary.actTwoRouteEventsResolvedIds, { id: choice.eventId });
      if (choice.id && !summary.actTwoRouteEventChoicesSelectedIds.includes(choice.id)) {
        summary.actTwoRouteEventChoicesSelectedIds.push(choice.id);
      }
      summary.actTwoRouteEventSelections.push({
        eventId: choice.eventId,
        afterContractId: choice.afterContractId,
        targetId: choice.targetId,
        choiceId: choice.id,
        effectId: choice.effectId,
        title: choice.title
      });
    }
  }
  if (/Выбрать правду/.test(text)) {
    summary.rewardsClaimed += 1;
    const choice = meta.button?.actThreeRouteEventChoice;
    if (choice?.eventId) {
      addContractCoverage(summary.actThreeRouteEventsResolvedIds, { id: choice.eventId });
      if (choice.id && !summary.actThreeRouteEventChoicesSelectedIds.includes(choice.id)) {
        summary.actThreeRouteEventChoicesSelectedIds.push(choice.id);
      }
      summary.actThreeRouteEventSelections.push({
        eventId: choice.eventId,
        choiceId: choice.id,
        effectId: choice.effectId,
        title: choice.title
      });
    }
  }
  if (/Завершить ход/.test(text)) {
    summary.turnsEnded += 1;
    if (meta.state?.actThreeCombat?.visible) {
      summary.actThreeTurnsEnded += 1;
    }
    if (meta.state?.actThreeBossCombat?.visible) {
      summary.actThreeBossTurnsEnded += 1;
    }
    if (meta.state?.actFourCombat?.visible) {
      summary.actFourTurnsEnded += 1;
    }
    if (meta.state?.actFourBossCombat?.visible) {
      summary.actFourBossTurnsEnded += 1;
    }
  }
  if (/Забрать|Разобрать сигнал/.test(text) || /reward|награ|choose/i.test(reason)) summary.rewardsClaimed += 1;
  if (/Act II contract reward/i.test(reason)) {
    summary.actTwoContractsResolved += 1;
    addContractCoverage(summary.actTwoContractsResolvedIds, meta.state?.actTwoCombatContract);
  }
  if (/Act II mini-boss reward/i.test(reason) && meta.state?.actTwoMiniBossCombat?.id) {
    addContractCoverage(summary.actTwoMiniBossResolvedIds, { id: meta.state.actTwoMiniBossCombat.id });
  }
  if (/1 призыв|10 призывов/.test(text) || meta.button?.summonRollCount) {
    const rollCount = meta.button?.summonRollCount || (/10 призывов/.test(text) ? 10 : 1);
    summary.summonRollsStarted += 1;
    summary.summonRollCounts.push(rollCount);
    if (meta.state?.summonPanel?.visible) {
      summary.summonPreRollProof = {
        rollCount,
        pity: meta.state.summonPanel.pity,
        tenCounter: meta.state.summonPanel.tenCounter,
        tickets: meta.state.summonPanel.tickets,
        crystals: meta.state.summonPanel.crystals,
        historyCount: meta.state.summonPanel.historyCount,
        resultCount: meta.state.summonPanel.resultCount,
        ratesDisclosed: meta.state.summonPanel.ratesDisclosed,
        text: meta.state.summonPanel.text
      };
    }
  }
  if (/Стабилизировать/.test(text) && meta.button?.operation?.id) {
    summary.operationRunsStarted += 1;
    addContractCoverage(summary.operationStartedIds, { id: meta.button.operation.id });
  }
  if (/Act III dive reward/i.test(reason) && meta.state?.actThreeCombat?.id) {
    addContractCoverage(summary.actThreeNodesResolvedIds, { id: meta.state.actThreeCombat.id });
  }
  if (/Act III boss reward/i.test(reason) && meta.state?.actThreeBossCombat?.id) {
    addContractCoverage(summary.actThreeBossResolvedIds, { id: meta.state.actThreeBossCombat.id });
  }
  if (/Act IV route reward/i.test(reason) && meta.state?.actFourCombat?.id) {
    addContractCoverage(summary.actFourNodesResolvedIds, { id: meta.state.actFourCombat.id });
  }
  if (/Act IV boss reward/i.test(reason) && meta.state?.actFourBossCombat?.id) {
    addContractCoverage(summary.actFourBossResolvedIds, { id: meta.state.actFourBossCombat.id });
  }
  if (/Повторить бой/.test(text)) summary.retries += 1;
}

function addContractCoverage(target, contract) {
  const id = contract?.id ?? contract?.contractId;
  if (!id || target.includes(id)) {
    return;
  }
  target.push(id);
}

function contractCoverageCount(ids) {
  return new Set(Array.isArray(ids) ? ids.filter(Boolean) : []).size;
}

async function skipBlockingVisualNovel(page, reason) {
  const scene = page.locator(".vn-scene").first();
  if (!(await scene.isVisible().catch(() => false))) {
    return false;
  }
  const skip = scene.locator(".vn-scene__skip").first();
  const primary = scene.locator(".vn-scene__button--primary").first();
  const target = (await skip.isVisible().catch(() => false)) ? skip : primary;
  await clickLocator(page, target, reason, 0, {
    text: "visual-novel-dismiss",
    kind: "visual-novel"
  });
  await scene.waitFor({ state: "hidden", timeout: 3_000 }).catch(() => undefined);
  return true;
}

async function maybeClickButton(page, textOrPattern, reason) {
  const name = textOrPattern instanceof RegExp ? textOrPattern : new RegExp(escapeRegExp(textOrPattern));
  const targetText = textOrPattern instanceof RegExp ? textOrPattern.source : textOrPattern;
  const locator = page.getByRole("button", { name }).first();
  const clicked = await clickLocator(page, locator, reason, 0, { text: targetText, kind: "button" }).catch(async () => {
    await log("optional_action_missing", { text: targetText, reason });
    return false;
  });
  return Boolean(clicked);
}

async function clickLocator(page, locator, reason, step, target) {
  await locator.scrollIntoViewIfNeeded({ timeout: 2_000 });
  await page.waitForTimeout(randInt(30, 90));
  const box = await locator.boundingBox({ timeout: 2_000 });
  if (!box) {
    throw new Error("element not found or not visible after scroll");
  }
  await clickPoint(page, toRect(box), reason, step, target);
  return true;
}

async function clickPoint(page, rect, reason, step, target) {
  const marginX = Math.max(3, Math.min(18, rect.width * 0.16));
  const marginY = Math.max(3, Math.min(18, rect.height * 0.16));
  const x = Math.round(rect.x + marginX + rng() * Math.max(1, rect.width - marginX * 2));
  const y = Math.round(rect.y + marginY + rng() * Math.max(1, rect.height - marginY * 2));
  await log("action", { step, reason, target, rect, click: { x, y } });
  await page.mouse.move(x + randInt(-18, 18), y + randInt(-12, 12), { steps: randInt(3, 8) });
  await sleep(randInt(35, 120));
  await page.mouse.click(x, y, { delay: randInt(25, 95) });
  await page.waitForTimeout(randInt(120, 260));
}

function updateSummaryFromState(state) {
  if (state.visualNovel?.visible) {
    const sceneId = state.visualNovel.sceneId || "unknown";
    if (!summary.visualNovelScenesSeen.includes(sceneId)) {
      summary.visualNovelScenesSeen.push(sceneId);
    }
    summary.visualNovelBeatsSeen[sceneId] = Math.max(
      summary.visualNovelBeatsSeen[sceneId] ?? 0,
      state.visualNovel.beat ?? 0
    );
    previousVisualNovelSceneId = sceneId;
  } else if (previousVisualNovelSceneId) {
    summary.visualNovelScenesCompleted += 1;
    previousVisualNovelSceneId = "";
  }

  const enteredCombat = state.inCombat && !previousCombatVisible;
  if (enteredCombat) {
    const proof = {
      scene: state.currentScene?.title ?? "",
      actTwoContractId: state.actTwoCombatContract?.id ?? "",
      actTwoMiniBossId: state.actTwoMiniBossCombat?.id ?? "",
      actThreeNodeId: state.actThreeCombat?.id ?? "",
      actThreeBossId: state.actThreeBossCombat?.id ?? "",
      actFourNodeId: state.actFourCombat?.id ?? "",
      actFourBossId: state.actFourBossCombat?.id ?? ""
    };
    summary.battlesStarted += 1;
    summary.battleStartProof.push(proof);
    if (proof.actTwoContractId) {
      addContractCoverage(summary.actTwoContractsStartedIds, { id: proof.actTwoContractId });
      summary.actTwoContractsStarted = contractCoverageCount(summary.actTwoContractsStartedIds);
    }
    if (proof.actThreeNodeId) {
      addContractCoverage(summary.actThreeNodesStartedIds, { id: proof.actThreeNodeId });
    }
    if (proof.actFourNodeId) {
      addContractCoverage(summary.actFourNodesStartedIds, { id: proof.actFourNodeId });
    }
  }
  previousCombatVisible = state.inCombat;

  if (state.playerHp) {
    summary.minPlayerHp = summary.minPlayerHp == null ? state.playerHp.current : Math.min(summary.minPlayerHp, state.playerHp.current);
  }
  if (state.enemyHp) {
    summary.minEnemyHp = summary.minEnemyHp == null ? state.enemyHp.current : Math.min(summary.minEnemyHp, state.enemyHp.current);
  }
  if (state.rewardVisible) {
    summary.rewardScreensSeen += 1;
  }
  if (state.lostVisible) {
    summary.lostScreensSeen += 1;
  }
  if (state.campaignCompleteVisible) {
    summary.campaignCompletionSeen = true;
  }
  if (state.actTwoVisible) {
    summary.actTwoPanelsSeen += 1;
    summary.maxActTwoContractsVisible = Math.max(summary.maxActTwoContractsVisible, state.actTwoContracts?.length ?? 0);
    for (const contract of state.actTwoContracts ?? []) {
      addContractCoverage(summary.actTwoContractsSeen, contract);
      if (contract.completed) {
        addContractCoverage(summary.actTwoContractsCompletedIdsSeen, contract);
      }
      if (contract.routeEventRequired && !contract.routeEventResolved && !contract.completed) {
        summary.actTwoNextStationLockedBeforeRouteEventSeen = true;
      }
    }
  }
  if (state.actTwoPrep?.visible) {
    addStorySceneProof({
      contractId: state.actTwoPrep.contractId,
      phase: "briefing",
      text: state.actTwoPrep.text,
      heroinePortraitVisible: state.actTwoPrep.heroinePortraitVisible
    });
    for (const choice of state.actTwoPrep.choices ?? []) {
      if (choice.id && !summary.actTwoPrepChoicesSeenIds.includes(choice.id)) {
        summary.actTwoPrepChoicesSeenIds.push(choice.id);
      }
    }
  }
  if (state.actTwoAftermath?.visible) {
    addStorySceneProof({
      contractId: state.actTwoAftermath.contractId,
      prepChoiceId: state.actTwoAftermath.prepChoiceId,
      phase: "aftermath",
      text: state.actTwoAftermath.text,
      heroinePortraitVisible: state.actTwoAftermath.heroinePortraitVisible
    });
  }
  if (state.actTwoRouteEvent?.visible) {
    addContractCoverage(summary.actTwoRouteEventsSeenIds, { id: state.actTwoRouteEvent.id });
    addStorySceneProof({
      contractId: state.actTwoRouteEvent.id,
      phase: "route-event",
      text: state.actTwoRouteEvent.text,
      heroinePortraitVisible: state.actTwoRouteEvent.heroinePortraitVisible
    });
  }
  if (state.actTwoRouteLedger?.visible) {
    for (const entry of state.actTwoRouteLedger.entries ?? []) {
      const key = `${entry.contractId}:${entry.prepChoiceId}:${entry.consequenceId}`;
      if (!summary.actTwoPrepPersistenceProof.some((item) => `${item.contractId}:${item.prepChoiceId}:${item.consequenceId}` === key)) {
        summary.actTwoPrepPersistenceProof.push(entry);
      }
    }
    for (const effect of state.actTwoRouteLedger.effects ?? []) {
      if (effect.consequenceId && !summary.actTwoRouteConsequencesSeen.some((item) => item.consequenceId === effect.consequenceId)) {
        summary.actTwoRouteConsequencesSeen.push(effect);
      }
    }
    for (const entry of state.actTwoRouteLedger.routeEventEntries ?? []) {
      const key = `${entry.eventId}:${entry.choiceId}:${entry.effectId}`;
      if (!summary.actTwoRouteEventPersistenceProof.some((item) => `${item.eventId}:${item.choiceId}:${item.effectId}` === key)) {
        summary.actTwoRouteEventPersistenceProof.push(entry);
      }
    }
  }
  if (state.actTwoMiniBoss?.visible) {
    const proof = {
      visible: true,
      enabled: state.actTwoMiniBoss.unlocked && !state.actTwoMiniBoss.defeated,
      completedContractsCount: state.actTwoMiniBoss.completedContracts,
      requiredContracts: state.actTwoMiniBoss.requiredContracts,
      ledgerCount: state.actTwoMiniBoss.ledgerCount,
      routeEventCount: state.actTwoMiniBoss.routeEventCount,
      requiredRouteEvents: state.actTwoMiniBoss.requiredRouteEvents,
      defeated: state.actTwoMiniBoss.defeated,
      text: state.actTwoMiniBoss.text,
      hasEnemyArt: state.actTwoMiniBoss.hasEnemyArt
    };
    if (!summary.actTwoMiniBossUnlockProof || proof.enabled || (!summary.actTwoMiniBossUnlockProof.enabled && !proof.defeated)) {
      summary.actTwoMiniBossUnlockProof = proof;
    }
    if (!state.actTwoMiniBoss.unlocked && state.actTwoMiniBoss.completedContracts < state.actTwoMiniBoss.requiredContracts) {
      summary.actTwoMiniBossLockedBeforeAllContractsSeen = true;
    }
    if (!state.actTwoMiniBoss.unlocked && state.actTwoMiniBoss.completedContracts >= state.actTwoMiniBoss.requiredContracts && state.actTwoMiniBoss.routeEventCount < state.actTwoMiniBoss.requiredRouteEvents) {
      summary.actTwoMiniBossLockedBeforeRouteEventsSeen = true;
    }
  }
  if (state.actTwoMiniBossCombat?.visible) {
    recordMiniBossPhaseProof(state);
  }
  if (state.actTwoMiniBossCombat?.visible && !summary.actTwoMiniBossCombatProof) {
    summary.actTwoMiniBossCombatProof = {
      bossId: state.actTwoMiniBossCombat.bossId,
      miniBossId: state.actTwoMiniBossCombat.id,
      prepLedgerCount: state.actTwoMiniBossCombat.ledgerCount,
      routeEventCount: state.actTwoMiniBossCombat.routeEventCount,
      prepChoiceIds: state.actTwoMiniBossCombat.prepChoiceIds,
      routeEffects: state.actTwoMiniBossCombat.routeEffects,
      routeEventEffects: state.actTwoMiniBossCombat.routeEventEffects,
      bossPhase: state.actTwoMiniBossCombat.bossPhase,
      bossPhaseTriggered: state.actTwoMiniBossCombat.bossPhaseTriggered,
      bossPhaseRules: state.actTwoMiniBossCombat.bossPhaseRules,
      playerHp: state.playerHp,
      energy: state.energy,
      shield: state.shield,
      enemyShield: state.enemyShield,
      focus: state.focus,
      text: state.actTwoMiniBossCombat.text
    };
  }
  if (state.rewardVisible && state.actTwoMiniBossCombat?.visible && !summary.actTwoMiniBossRewardProof) {
    summary.actTwoMiniBossRewardProof = {
      miniBossId: state.actTwoMiniBossCombat.id,
      bossId: state.actTwoMiniBossCombat.bossId,
      text: state.rewardText || state.bodyTextSample,
      rewardCards: state.rewardCards
    };
  }
  if (state.actTwoMiniBossAftermath?.visible) {
    summary.actTwoMiniBossAftermathSeen = true;
  }
  if (state.actThreePanel?.visible) {
    summary.actThreePanelsSeen += 1;
    if (state.actThreePanel.unlocked && summary.actTwoMiniBossResolvedIds.length === 0) {
      summary.actThreeUnlockedBeforeArbiterSeen = true;
    }
    summary.actThreeGateAfterArbiterProof = {
      requiredBossId: state.actThreePanel.requiredBossId,
      actTwoMiniBossResolved: summary.actTwoMiniBossResolvedIds.length > 0,
      actTwoMiniBossAftermathSeen: summary.actTwoMiniBossAftermathSeen,
      panelUnlocked: state.actThreePanel.unlocked,
      actTwoMiniBossDefeated: state.actThreePanel.actTwoMiniBossDefeated,
      nodeCount: state.actThreePanel.nodeCount,
      completedDives: state.actThreePanel.completedDives,
      text: state.actThreePanel.text
    };
    for (const node of state.actThreePanel.nodes ?? []) {
      addContractCoverage(summary.actThreeNodesSeenIds, { id: node.id });
      if (node.requiredDiveId) {
        const previousResolved = summary.actThreeNodesResolvedIds.some((entry) => (typeof entry === "string" ? entry : entry.id) === node.requiredDiveId);
        if (node.unlocked && !previousResolved) {
          summary.actThreeUnlockedBeforePreviousDiveSeen = true;
        }
        const gateProof = {
          nodeId: node.id,
          requiredDiveId: node.requiredDiveId,
          unlocked: node.unlocked,
          completed: node.completed,
          previousResolved,
          text: node.text
        };
        const gateKey = `${gateProof.nodeId}:${gateProof.requiredDiveId}:${gateProof.unlocked}:${gateProof.completed}:${gateProof.previousResolved}`;
        if (!summary.actThreeRouteGateProof.some((entry) => `${entry.nodeId}:${entry.requiredDiveId}:${entry.unlocked}:${entry.completed}:${entry.previousResolved}` === gateKey)) {
          summary.actThreeRouteGateProof.push(gateProof);
        }
      }
      if (node.completed) {
        addContractCoverage(summary.actThreeNodesResolvedIds, { id: node.id });
      }
    }
  }
  if (state.actThreeRouteEvent?.visible) {
    addContractCoverage(summary.actThreeRouteEventsSeenIds, { id: state.actThreeRouteEvent.id });
    addStorySceneProof({
      contractId: state.actThreeRouteEvent.id,
      phase: "act-three-route-event",
      text: state.actThreeRouteEvent.text,
      heroinePortraitVisible: state.actThreeRouteEvent.heroinePortraitVisible
    });
  }
  if (state.actThreeRouteLedger?.visible) {
    for (const entry of state.actThreeRouteLedger.entries ?? []) {
      const key = `${entry.eventId}:${entry.choiceId}:${entry.effectId}`;
      if (!summary.actThreeRouteEventPersistenceProof.some((item) => `${item.eventId}:${item.choiceId}:${item.effectId}` === key)) {
        summary.actThreeRouteEventPersistenceProof.push(entry);
      }
    }
  }
  if (state.actThreeBoss?.visible) {
    const proof = {
      visible: true,
      enabled: state.actThreeBoss.unlocked && !state.actThreeBoss.defeated,
      defeated: state.actThreeBoss.defeated,
      bossId: state.actThreeBoss.id,
      enemyId: state.actThreeBoss.bossId,
      completedDives: state.actThreeBoss.completedDives,
      requiredDives: state.actThreeBoss.requiredDives,
      routeEventCount: state.actThreeBoss.routeEventCount,
      routeEffects: state.actThreeBoss.routeEffects,
      hasEnemyArt: state.actThreeBoss.hasEnemyArt,
      text: state.actThreeBoss.text
    };
    if (!summary.actThreeBossUnlockProof || proof.enabled || (!summary.actThreeBossUnlockProof.enabled && !proof.defeated)) {
      summary.actThreeBossUnlockProof = proof;
    }
    if (!state.actThreeBoss.unlocked && state.actThreeBoss.completedDives < state.actThreeBoss.requiredDives) {
      summary.actThreeBossLockedBeforeDivesSeen = true;
    }
    if (!state.actThreeBoss.unlocked && state.actThreeBoss.completedDives >= state.actThreeBoss.requiredDives && state.actThreeBoss.routeEventCount === 0) {
      summary.actThreeBossLockedBeforeRouteEventSeen = true;
    }
  }
  if (state.actThreeBossCombat?.visible) {
    const proof = {
      bossId: state.actThreeBossCombat.id,
      enemyId: state.actThreeBossCombat.bossId,
      routeEventCount: state.actThreeBossCombat.routeEventCount,
      routeEffects: state.actThreeBossCombat.routeEffects,
      routeEffectText: state.actThreeBossCombat.routeEffectText,
      bossPhase: state.actThreeBossCombat.bossPhase,
      bossPhaseTriggered: state.actThreeBossCombat.bossPhaseTriggered,
      bossPhaseRules: state.actThreeBossCombat.bossPhaseRules,
      playerHp: state.playerHp,
      enemyHp: state.enemyHp,
      enemyShield: state.enemyShield,
      enemyWeak: state.enemyWeak,
      energy: state.energy,
      focus: state.focus,
      text: state.actThreeBossCombat.text,
      combatLogText: state.combatLogText
    };
    if (!summary.actThreeBossCombatProof) {
      summary.actThreeBossCombatProof = proof;
    } else {
      summary.actThreeBossCombatProof = {
        ...summary.actThreeBossCombatProof,
        bossPhase: proof.bossPhase,
        bossPhaseTriggered: Array.from(new Set([...(summary.actThreeBossCombatProof.bossPhaseTriggered ?? []), ...proof.bossPhaseTriggered])),
        minEnemyHp: Math.min(summary.actThreeBossCombatProof.minEnemyHp ?? proof.enemyHp?.current ?? 999, proof.enemyHp?.current ?? 999)
      };
    }
    for (const phaseId of proof.bossPhaseTriggered.length > 0 ? proof.bossPhaseTriggered : [proof.bossPhase].filter(Boolean)) {
      if (!summary.actThreeBossPhaseProof.some((entry) => entry.phaseId === phaseId)) {
        summary.actThreeBossPhaseProof.push({
          phaseId,
          bossId: proof.bossId,
          enemyHp: proof.enemyHp,
          enemyShield: proof.enemyShield,
          energy: proof.energy,
          text: proof.text
        });
      }
    }
  }
  if (state.actThreeCombat?.visible) {
    addContractCoverage(summary.actThreeCombatNodesSeen, { id: state.actThreeCombat.id });
    addContractCoverage(summary.actThreeCombatRulesSeen, { id: state.actThreeCombat.ruleId });
    if (summary.actThreeEnemyHpStart == null && state.enemyHp?.max) {
      summary.actThreeEnemyHpStart = state.enemyHp.max;
    }
    if (state.enemyHp?.current != null) {
      summary.actThreeMinEnemyHp = summary.actThreeMinEnemyHp == null ? state.enemyHp.current : Math.min(summary.actThreeMinEnemyHp, state.enemyHp.current);
    }
    const proof = {
      nodeId: state.actThreeCombat.id,
      enemyId: state.actThreeCombat.enemyId,
      ruleId: state.actThreeCombat.ruleId,
      turn: state.actThreeCombat.turn,
      depthPressure: state.actThreeCombat.depthPressure,
      oxygenShield: state.actThreeCombat.oxygenShield,
      focusEchoDamage: state.actThreeCombat.focusEchoDamage,
      focusThreshold: state.actThreeCombat.focusThreshold,
      startingShield: state.actThreeCombat.startingShield,
      ruleTriggered: state.actThreeCombat.ruleTriggered,
      playerHp: state.playerHp,
      enemyHp: state.enemyHp,
      energy: state.energy,
      shield: state.shield,
      enemyShield: state.enemyShield,
      focus: state.focus,
      text: state.actThreeCombat.text,
      combatLogText: state.combatLogText
    };
    if (proof.nodeId && state.enemyHp?.max) {
      const current = summary.actThreeEnemyHpByNode[proof.nodeId] ?? {
        enemyId: proof.enemyId,
        ruleId: proof.ruleId,
        start: state.enemyHp.max,
        min: state.enemyHp.current
      };
      summary.actThreeEnemyHpByNode[proof.nodeId] = {
        ...current,
        start: Math.max(current.start ?? 0, state.enemyHp.max),
        min: Math.min(current.min ?? state.enemyHp.current, state.enemyHp.current)
      };
    }
    const proofKey = `${proof.nodeId}:${proof.turn}:${proof.enemyHp?.current}:${proof.playerHp?.current}:${proof.shield}`;
    if (!summary.actThreeCombatProof.some((entry) => `${entry.nodeId}:${entry.turn}:${entry.enemyHp?.current}:${entry.playerHp?.current}:${entry.shield}` === proofKey)) {
      summary.actThreeCombatProof.push(proof);
    }
    if (summary.actThreeLastCombatSnapshot?.nodeId === proof.nodeId) {
      const previous = summary.actThreeLastCombatSnapshot;
      if (
        previous.turn !== proof.turn ||
        previous.playerHp?.current !== proof.playerHp?.current ||
        previous.enemyHp?.current !== proof.enemyHp?.current ||
        previous.enemyShield !== proof.enemyShield ||
        previous.focus !== proof.focus ||
        /Давление глубины|Кислородный долг|Эхо Фокуса/.test(state.combatLogText || "")
      ) {
        const deltaKey = `${proof.nodeId}:${previous.turn}->${proof.turn}:${previous.playerHp?.current}->${proof.playerHp?.current}:${previous.enemyHp?.current}->${proof.enemyHp?.current}`;
        if (!summary.actThreeRuleDeltaProof.some((entry) => entry.key === deltaKey)) {
          summary.actThreeRuleDeltaProof.push({
            key: deltaKey,
            nodeId: proof.nodeId,
            ruleId: proof.ruleId,
            before: previous,
            after: proof,
            pressureLogSeen: /Давление глубины/.test(state.combatLogText || proof.text || ""),
            ruleLogSeen: /Давление глубины|Кислородный долг|Эхо Фокуса/.test(state.combatLogText || proof.text || "")
          });
        }
      }
    }
    summary.actThreeLastCombatSnapshot = proof;
  }
  if (state.rewardVisible && state.actThreeCombat?.visible) {
    const proof = {
      nodeId: state.actThreeCombat.id,
      enemyId: state.actThreeCombat.enemyId,
      ruleId: state.actThreeCombat.ruleId,
      text: state.rewardText || state.bodyTextSample,
      rewardCards: state.rewardCards
    };
    if (!summary.actThreeRewardProofs.some((entry) => entry.nodeId === proof.nodeId)) {
      summary.actThreeRewardProofs.push(proof);
    }
    if (!summary.actThreeRewardProof) {
      summary.actThreeRewardProof = proof;
    }
  }
  if (state.rewardVisible && state.actThreeBossCombat?.visible && !summary.actThreeBossRewardProof) {
    summary.actThreeBossRewardProof = {
      bossId: state.actThreeBossCombat.id,
      enemyId: state.actThreeBossCombat.bossId,
      bossPhase: state.actThreeBossCombat.bossPhase,
      bossPhaseTriggered: state.actThreeBossCombat.bossPhaseTriggered,
      text: state.rewardText || state.bodyTextSample,
      rewardCards: state.rewardCards
    };
  }
  if (state.actThreeAftermath?.visible) {
    addContractCoverage(summary.actThreeAftermathSeenIds, { id: state.actThreeAftermath.id });
  }
  if (state.actThreeBossAftermath?.visible) {
    summary.actThreeBossAftermathSeen = true;
  }
  if (state.actFourPanel?.visible) {
    summary.actFourPanelsSeen += 1;
    if (state.actFourPanel.unlocked && summary.actThreeBossResolvedIds.length === 0) {
      summary.actFourUnlockedBeforeActThreeBossSeen = true;
    }
    summary.actFourGateAfterActThreeProof = {
      requiredBossId: state.actFourPanel.requiredBossId,
      actThreeBossResolved: summary.actThreeBossResolvedIds.length > 0,
      actThreeBossAftermathSeen: summary.actThreeBossAftermathSeen,
      panelUnlocked: state.actFourPanel.unlocked,
      actThreeBossDefeated: state.actFourPanel.actThreeBossDefeated,
      nodeCount: state.actFourPanel.nodeCount,
      completedNodes: state.actFourPanel.completedNodes,
      text: state.actFourPanel.text
    };
    for (const node of state.actFourPanel.nodes ?? []) {
      addContractCoverage(summary.actFourNodesSeenIds, { id: node.id });
      if (node.requiredNodeId) {
        const previousResolved = summary.actFourNodesResolvedIds.some((entry) => (typeof entry === "string" ? entry : entry.id) === node.requiredNodeId);
        if (node.unlocked && !previousResolved) {
          summary.actFourUnlockedBeforePreviousNodeSeen = true;
        }
        const gateProof = {
          nodeId: node.id,
          requiredNodeId: node.requiredNodeId,
          unlocked: node.unlocked,
          completed: node.completed,
          previousResolved,
          text: node.text
        };
        const gateKey = `${gateProof.nodeId}:${gateProof.requiredNodeId}:${gateProof.unlocked}:${gateProof.completed}:${gateProof.previousResolved}`;
        if (!summary.actFourRouteGateProof.some((entry) => `${entry.nodeId}:${entry.requiredNodeId}:${entry.unlocked}:${entry.completed}:${entry.previousResolved}` === gateKey)) {
          summary.actFourRouteGateProof.push(gateProof);
        }
      }
      if (node.completed) {
        addContractCoverage(summary.actFourNodesResolvedIds, { id: node.id });
      }
    }
  }
  if (state.actFourBoss?.visible) {
    const proof = {
      visible: true,
      enabled: state.actFourBoss.unlocked && !state.actFourBoss.defeated,
      defeated: state.actFourBoss.defeated,
      bossId: state.actFourBoss.id,
      enemyId: state.actFourBoss.bossId,
      completedNodes: state.actFourBoss.completedNodes,
      requiredNodes: state.actFourBoss.requiredNodes,
      hasEnemyArt: state.actFourBoss.hasEnemyArt,
      text: state.actFourBoss.text
    };
    if (!summary.actFourBossUnlockProof || proof.enabled || (!summary.actFourBossUnlockProof.enabled && !proof.defeated)) {
      summary.actFourBossUnlockProof = proof;
    }
    if (state.actFourBoss.defeated) {
      addContractCoverage(summary.actFourBossResolvedIds, { id: state.actFourBoss.id });
    }
    if (!state.actFourBoss.unlocked && state.actFourBoss.completedNodes < state.actFourBoss.requiredNodes) {
      summary.actFourBossLockedBeforeNodesSeen = true;
    }
  }
  if (state.actFourCombat?.visible) {
    addContractCoverage(summary.actFourCombatNodesSeen, { id: state.actFourCombat.id });
    addContractCoverage(summary.actFourCombatRulesSeen, { id: state.actFourCombat.ruleId });
    const proof = {
      nodeId: state.actFourCombat.id,
      enemyId: state.actFourCombat.enemyId,
      ruleId: state.actFourCombat.ruleId,
      turn: state.actFourCombat.turn,
      ruleTriggered: state.actFourCombat.ruleTriggered,
      meteorDamage: state.actFourCombat.meteorDamage,
      meteorShield: state.actFourCombat.meteorShield,
      tailwindBurn: state.actFourCombat.tailwindBurn,
      tailwindFocus: state.actFourCombat.tailwindFocus,
      startingShield: state.actFourCombat.startingShield,
      startingEnergy: state.actFourCombat.startingEnergy,
      playerHp: state.playerHp,
      enemyHp: state.enemyHp,
      enemyShield: state.actFourCombat.enemyShieldAttr,
      enemyBurn: state.actFourCombat.enemyBurnAttr,
      energy: state.energy,
      shield: state.actFourCombat.shieldAttr || state.shield,
      focus: state.actFourCombat.focusAttr || state.focus,
      text: state.actFourCombat.text,
      combatLogText: state.combatLogText
    };
    if (proof.nodeId && state.enemyHp?.max) {
      const current = summary.actFourEnemyHpByNode[proof.nodeId] ?? {
        enemyId: proof.enemyId,
        ruleId: proof.ruleId,
        start: state.enemyHp.max,
        min: state.enemyHp.current
      };
      summary.actFourEnemyHpByNode[proof.nodeId] = {
        ...current,
        start: Math.max(current.start ?? 0, state.enemyHp.max),
        min: Math.min(current.min ?? state.enemyHp.current, state.enemyHp.current)
      };
    }
    const proofKey = `${proof.nodeId}:${proof.turn}:${proof.enemyHp?.current}:${proof.enemyShield}:${proof.enemyBurn}:${proof.energy?.current}:${proof.focus}`;
    if (!summary.actFourCombatProof.some((entry) => `${entry.nodeId}:${entry.turn}:${entry.enemyHp?.current}:${entry.enemyShield}:${entry.enemyBurn}:${entry.energy?.current}:${entry.focus}` === proofKey)) {
      summary.actFourCombatProof.push(proof);
    }
    if (summary.actFourLastCombatSnapshot?.nodeId === proof.nodeId) {
      const previous = summary.actFourLastCombatSnapshot;
      const text = `${state.combatLogText || ""} ${proof.text || ""}`;
      if (
        previous.turn !== proof.turn ||
        previous.enemyHp?.current !== proof.enemyHp?.current ||
        previous.enemyShield !== proof.enemyShield ||
        previous.enemyBurn !== proof.enemyBurn ||
        previous.energy?.current !== proof.energy?.current ||
        previous.focus !== proof.focus ||
        /Метеорный отсчет|Попутный жар/.test(text)
      ) {
        const deltaKey = `${proof.nodeId}:${previous.turn}->${proof.turn}:${previous.enemyHp?.current}->${proof.enemyHp?.current}:${previous.enemyShield}->${proof.enemyShield}:${previous.enemyBurn}->${proof.enemyBurn}:${previous.energy?.current}->${proof.energy?.current}:${previous.focus}->${proof.focus}`;
        if (!summary.actFourRuleDeltaProof.some((entry) => entry.key === deltaKey)) {
          summary.actFourRuleDeltaProof.push({
            key: deltaKey,
            nodeId: proof.nodeId,
            ruleId: proof.ruleId,
            before: previous,
            after: proof,
            meteorLogSeen: /Метеорный отсчет/.test(text),
            tailwindLogSeen: /Попутный жар/.test(text),
            ruleLogSeen: /Метеорный отсчет|Попутный жар/.test(text)
          });
        }
      }
    }
    summary.actFourLastCombatSnapshot = proof;
  }
  if (state.rewardVisible && state.actFourCombat?.visible) {
    const proof = {
      nodeId: state.actFourCombat.id,
      enemyId: state.actFourCombat.enemyId,
      ruleId: state.actFourCombat.ruleId,
      text: state.rewardText || state.bodyTextSample,
      rewardCards: state.rewardCards
    };
    if (!summary.actFourRewardProofs.some((entry) => entry.nodeId === proof.nodeId)) {
      summary.actFourRewardProofs.push(proof);
    }
    if (!summary.actFourRewardProof) {
      summary.actFourRewardProof = proof;
    }
  }
  if (state.actFourAftermath?.visible) {
    addContractCoverage(summary.actFourAftermathSeenIds, { id: state.actFourAftermath.id });
  }
  if (state.actFourBossCombat?.visible) {
    const proof = {
      bossId: state.actFourBossCombat.id,
      enemyId: state.actFourBossCombat.bossId,
      bossPhase: state.actFourBossCombat.bossPhase,
      bossPhaseTriggered: state.actFourBossCombat.bossPhaseTriggered,
      bossPhaseRules: state.actFourBossCombat.bossPhaseRules,
      startingShield: state.actFourBossCombat.startingShield,
      startingBurn: state.actFourBossCombat.startingBurn,
      playerHp: state.playerHp,
      enemyHp: state.enemyHp,
      enemyShield: state.actFourBossCombat.enemyShieldAttr,
      enemyBurn: state.actFourBossCombat.enemyBurnAttr,
      energy: state.energy,
      focus: state.actFourBossCombat.focusAttr || state.focus,
      text: state.actFourBossCombat.text,
      combatLogText: state.combatLogText
    };
    if (!summary.actFourBossCombatProof) {
      summary.actFourBossCombatProof = proof;
    } else {
      summary.actFourBossCombatProof = {
        ...summary.actFourBossCombatProof,
        bossPhase: proof.bossPhase,
        bossPhaseTriggered: Array.from(new Set([...(summary.actFourBossCombatProof.bossPhaseTriggered ?? []), ...proof.bossPhaseTriggered])),
        minEnemyHp: Math.min(summary.actFourBossCombatProof.minEnemyHp ?? proof.enemyHp?.current ?? 999, proof.enemyHp?.current ?? 999),
        enemyShield: proof.enemyShield,
        enemyBurn: proof.enemyBurn
      };
    }
    for (const phaseId of proof.bossPhaseTriggered.length > 0 ? proof.bossPhaseTriggered : [proof.bossPhase].filter(Boolean)) {
      if (!summary.actFourBossPhaseProof.some((entry) => entry.phaseId === phaseId)) {
        summary.actFourBossPhaseProof.push({
          phaseId,
          bossId: proof.bossId,
          enemyHp: proof.enemyHp,
          enemyShield: proof.enemyShield,
          enemyBurn: proof.enemyBurn,
          energy: proof.energy,
          text: proof.text
        });
      }
    }
  }
  if (state.rewardVisible && state.actFourBossCombat?.visible && !summary.actFourBossRewardProof) {
    summary.actFourBossRewardProof = {
      bossId: state.actFourBossCombat.id,
      enemyId: state.actFourBossCombat.bossId,
      bossPhase: state.actFourBossCombat.bossPhase,
      bossPhaseTriggered: state.actFourBossCombat.bossPhaseTriggered,
      text: state.rewardText || state.bodyTextSample,
      rewardCards: state.rewardCards
    };
  }
  if (state.actFourBossAftermath?.visible) {
    summary.actFourBossAftermathSeen = true;
  }
  if (state.actTwoCombatContract?.id) {
    addContractCoverage(summary.actTwoCombatContractsSeen, state.actTwoCombatContract);
    if (state.actTwoCombatContract.rule && !summary.actTwoCombatRulesSeen.includes(state.actTwoCombatContract.rule)) {
      summary.actTwoCombatRulesSeen.push(state.actTwoCombatContract.rule);
    }
    if (state.actTwoCombatContract.prepChoiceId) {
      addPrepCombatProof(state);
    }
    addRouteEventCombatProof(state);
  }
  if (state.rewardVisible && state.actTwoCombatContract?.id) {
    addPrepRewardProof(state);
  }
  if (state.guidedCoach?.visible) {
    summary.guidedCoachSeen += 1;
  }
  if (state.economyPlanner?.visible) {
    summary.economyPlannerSeen += 1;
  }
  if (state.supportValueProof?.visible) {
    summary.supportValueProofSeen += 1;
  }
  if (state.operationsPanel?.visible) {
    summary.operationPanelSeen += 1;
    for (const operation of state.operationsPanel.cards ?? []) {
      addContractCoverage(summary.operationCardsSeenIds, { id: operation.id });
      if (operation.endgame) {
        addContractCoverage(summary.endgameOperationsSeenIds, { id: operation.id });
        const existingIsActFourEndgame = summary.endgameOperationUnlockProof?.gate === "actFourBoss";
        const candidateIsActFourEndgame = operation.gate === "actFourBoss";
        if (
          operation.unlocked &&
          (!summary.endgameOperationUnlockProof ||
            (candidateIsActFourEndgame && !existingIsActFourEndgame) ||
            (candidateIsActFourEndgame === existingIsActFourEndgame && operation.readiness > (summary.endgameOperationUnlockProof.readiness ?? 0)))
        ) {
          summary.endgameOperationUnlockProof = {
            id: operation.id,
            gate: operation.gate,
            rank: operation.rank,
            readiness: operation.readiness,
            score: operation.score,
            firstClear: operation.firstClear,
            text: operation.text
          };
        }
      }
    }
  }
  if (state.operationPayoff?.visible) {
    summary.operationPayoffSeen += 1;
    summary.operationPayoffProof = {
      id: state.operationPayoff.id,
      rank: state.operationPayoff.rank,
      score: state.operationPayoff.score,
      readiness: state.operationPayoff.readiness,
      gate: state.operationPayoff.gate,
      firstClear: state.operationPayoff.firstClear,
      endgame: state.operationPayoff.endgame,
      text: state.operationPayoff.text
    };
    if (state.operationPayoff.endgame) {
      addContractCoverage(summary.endgameOperationResolvedIds, { id: state.operationPayoff.id });
    }
  }
  if (state.summonPanel?.visible) {
    summary.summonPanelsSeen += 1;
    if (state.summonPanel.historyCount > 0) {
      summary.summonHistorySeen = true;
    }
  }
  if (state.summonRatesModal?.visible) {
    summary.summonRatesModalSeen += 1;
    if (state.summonRatesModal.hasRates && state.summonRatesModal.hasPool && state.summonRatesModal.hasRules && summary.summonRollsStarted === 0) {
      summary.summonRatesSeenBeforeRoll = true;
    }
  }
  if (state.summonResult?.visible) {
    summary.summonResultCountMax = Math.max(summary.summonResultCountMax, state.summonResult.resultCount);
    summary.summonLedgerCountMax = Math.max(summary.summonLedgerCountMax, state.summonResult.ledgerCount);
    if (state.summonResult.revealId && !summary.summonRevealIdsSeen.includes(state.summonResult.revealId)) {
      summary.summonRevealIdsSeen.push(state.summonResult.revealId);
    }
    summary.summonResultProof = {
      heroineId: state.summonResult.heroineId,
      rarity: state.summonResult.rarity,
      duplicate: state.summonResult.duplicate,
      memorySigils: state.summonResult.memorySigils,
      pityBefore: state.summonResult.pityBefore,
      pityAfter: state.summonResult.pityAfter,
      revealId: state.summonResult.revealId,
      resultCount: state.summonResult.resultCount,
      collectionCount: state.summonResult.collectionCount,
      hasArt: state.summonResult.hasArt,
      ledgerCount: state.summonResult.ledgerCount,
      ledgerEntries: state.summonResult.ledgerEntries,
      text: state.summonResult.text
    };
    if (summary.summonPreRollProof && state.summonPanel?.visible) {
      const after = {
        pity: state.summonPanel.pity,
        tenCounter: state.summonPanel.tenCounter,
        tickets: state.summonPanel.tickets,
        crystals: state.summonPanel.crystals,
        historyCount: state.summonPanel.historyCount,
        resultCount: state.summonPanel.resultCount
      };
      summary.summonResourceDeltaProof = {
        before: summary.summonPreRollProof,
        after,
        ticketsSpent: Math.max(0, summary.summonPreRollProof.tickets - after.tickets),
        crystalsSpent: Math.max(0, summary.summonPreRollProof.crystals - after.crystals),
        historyDelta: after.historyCount - summary.summonPreRollProof.historyCount,
        resultCount: state.summonResult.resultCount
      };
      summary.summonPityDeltaProof = {
        before: summary.summonPreRollProof.pity,
        after: after.pity,
        featuredBefore: state.summonResult.pityBefore,
        featuredAfter: state.summonResult.pityAfter,
        changed:
          summary.summonPreRollProof.pity !== after.pity ||
          summary.summonPreRollProof.tenCounter !== after.tenCounter ||
          state.summonResult.pityBefore !== state.summonResult.pityAfter
      };
    }
  }
  if (state.inCombat) {
    const overflow = Math.max(0, state.scroll.height - state.scroll.viewportHeight);
    summary.maxScrollOverflow = Math.max(summary.maxScrollOverflow, overflow);
    if (overflow > 120) {
      summary.combatOverflowSteps += 1;
    }
  }
  if (state.handStats && state.handStats.total > 0) {
    summary.minVisibleHandCards =
      summary.minVisibleHandCards == null ? state.handStats.visible : Math.min(summary.minVisibleHandCards, state.handStats.visible);
    summary.maxHandCards = Math.max(summary.maxHandCards, state.handStats.total);
    if (state.handStats.offscreen > 0) {
      summary.offscreenHandSnapshots += 1;
    }
    if (state.handStats.missingArt > 0) {
      summary.cardArtMissingSnapshots += 1;
    }
  }
  const criticalButtons = Array.isArray(state.visibleButtons)
    ? state.visibleButtons.filter((button) => {
        if (state.visualNovel?.visible && !button.insideVisualNovel) {
          return false;
        }
        const isSummonAction = /Шансы, гарант и история|1 призыв|10 призывов/.test(button.text);
        if (isSummonAction && (state.summonResult?.visible || state.summonRatesModal?.visible)) {
          return false;
        }
        return /Начать бой|Завершить ход|Повторить бой|Забрать|Разобрать сигнал|Выйти на рейс|Подготовить рейс|Начать рейс|Выбрать маршрут|Начать арбитраж|Начать погружение|Начать маршрут|Начать ядро кометы|Шансы, гарант и история|1 призыв|10 призывов/.test(button.text) && !button.disabled;
      })
    : [];
  if (criticalButtons.some((button) => button.inViewport && !button.clickableAtCenter)) {
    summary.obscuredCriticalActionSnapshots += 1;
  }
  if (Array.isArray(state.animationNames)) {
    for (const name of state.animationNames) {
      if (!summary.animationNamesSeen.includes(name)) {
        summary.animationNamesSeen.push(name);
      }
      if (/summon-/.test(name) && !summary.summonAnimationNamesSeen.includes(name)) {
        summary.summonAnimationNamesSeen.push(name);
      }
    }
  }
}

function addStorySceneProof(entry) {
  if (!entry.contractId || !entry.phase) {
    return;
  }
  const key = `${entry.contractId}:${entry.phase}`;
  if (summary.actTwoStoryScenesSeen.some((item) => `${item.contractId}:${item.phase}` === key)) {
    return;
  }
  summary.actTwoStoryScenesSeen.push(entry);
}

function addPrepCombatProof(state) {
  const contract = state.actTwoCombatContract;
  const key = `${contract.id}:${contract.prepChoiceId}`;
  if (summary.actTwoPrepCombatProof.some((item) => `${item.contractId}:${item.prepChoiceId}` === key)) {
    return;
  }
  summary.actTwoPrepCombatProof.push({
    contractId: contract.id,
    rule: contract.rule,
    prepChoiceId: contract.prepChoiceId,
    playerHp: state.playerHp,
    energy: state.energy,
    shield: state.shield,
    enemyShield: state.enemyShield,
    text: contract.text
  });
}

function addRouteEventCombatProof(state) {
  const contract = state.actTwoCombatContract;
  if (!contract?.id || !contract.routeEventCount) {
    return;
  }
  const key = `${contract.id}:${contract.routeEventEffects}`;
  if (summary.actTwoRouteEventCombatProof.some((item) => `${item.contractId}:${item.routeEventEffects}` === key)) {
    return;
  }
  summary.actTwoRouteEventCombatProof.push({
    contractId: contract.id,
    rule: contract.rule,
    routeEventCount: contract.routeEventCount,
    routeEventEffects: contract.routeEventEffects,
    playerHp: state.playerHp,
    energy: state.energy,
    shield: state.shield,
    enemyShield: state.enemyShield,
    enemyWeak: state.enemyWeak,
    focus: state.focus,
    text: contract.text
  });
}

function recordMiniBossPhaseProof(state) {
  const combat = state.actTwoMiniBossCombat;
  const phases = new Set([combat.bossPhase, ...(combat.bossPhaseTriggered ?? [])].filter(Boolean));
  for (const rule of parseMiniBossPhaseRules(combat.bossPhaseRules)) {
    if (rule.threshold < 1 && state.enemyHp?.max && state.enemyHp.current <= state.enemyHp.max * rule.threshold) {
      phases.add(rule.id);
    }
  }
  for (const phaseId of phases) {
    if (summary.actTwoMiniBossPhaseProof.some((entry) => entry.phaseId === phaseId)) {
      continue;
    }
    summary.actTwoMiniBossPhaseProof.push({
      phaseId,
      bossId: combat.bossId,
      miniBossId: combat.id,
      bossPhaseRules: combat.bossPhaseRules,
      bossPhaseTriggered: combat.bossPhaseTriggered,
      playerHp: state.playerHp,
      energy: state.energy,
      shield: state.shield,
      enemyHp: state.enemyHp,
      enemyShield: state.enemyShield,
      focus: state.focus,
      text: combat.text
    });
  }
}

function parseMiniBossPhaseRules(value) {
  return String(value ?? "")
    .split(",")
    .map((entry) => {
      const match = entry.match(/^([^:]+):(\d+)%$/);
      return match ? { id: match[1], threshold: Number(match[2]) / 100 } : null;
    })
    .filter(Boolean);
}

function addPrepRewardProof(state) {
  const contract = state.actTwoCombatContract;
  const key = `${contract.id}:${contract.prepChoiceId}`;
  if (summary.actTwoPrepRewardProof.some((item) => `${item.contractId}:${item.prepChoiceId}` === key)) {
    return;
  }
  summary.actTwoPrepRewardProof.push({
    contractId: contract.id,
    rule: contract.rule,
    prepChoiceId: contract.prepChoiceId,
    text: state.rewardText || state.bodyTextSample,
    rewardCards: state.rewardCards
  });
}

async function captureMilestoneScreens(page, state, capturedMilestones) {
  if (state.visualNovel?.visible) {
    const sceneId = (state.visualNovel.sceneId || "unknown").replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "") || "unknown";
    const key = `visual-novel-${sceneId}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      const file = `${key}.png`;
      await captureHealthScreenshot(page, file, key.replace(/-/g, "_")).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
      summary.visualNovelScreenshots.push(file);
    }
    return;
  }

  const milestones = [
    { key: "guided-coach", visible: state.guidedCoach?.visible, file: "guided-coach.png", label: "guided_coach", selector: ".guided-coach-panel" },
    { key: "act-two", visible: state.actTwoVisible, file: "act-two.png", label: "act_two_panel", selector: ".act-two-panel" },
    { key: "act-two-route-event", visible: state.actTwoRouteEvent?.visible, file: "act-two-route-event.png", label: "act_two_route_event", selector: ".act-two-route-event-panel" },
    { key: "act-two-route-ledger", visible: state.actTwoRouteLedger?.visible, file: "act-two-route-ledger.png", label: "act_two_route_ledger", selector: ".act-two-route-ledger" },
    { key: "act-two-mini-boss", visible: state.actTwoMiniBoss?.visible, file: "act-two-mini-boss.png", label: "act_two_mini_boss", selector: ".act-two-mini-boss-panel" },
    { key: "act-two-combat", visible: state.actTwoCombatVisible, file: "act-two-combat.png", label: "act_two_combat", selector: ".act-two-combat-brief" },
    { key: "act-two-mini-boss-combat", visible: state.actTwoMiniBossCombat?.visible, file: "act-two-mini-boss-combat.png", label: "act_two_mini_boss_combat", selector: ".act-two-mini-boss-combat-brief" },
    { key: "act-two-mini-boss-aftermath", visible: state.actTwoMiniBossAftermath?.visible, file: "act-two-mini-boss-aftermath.png", label: "act_two_mini_boss_aftermath", selector: ".act-two-mini-boss-aftermath" },
    { key: "act-three", visible: state.actThreePanel?.visible, file: "act-three.png", label: "act_three_panel", selector: ".act-three-panel" },
    { key: "act-three-route-event", visible: state.actThreeRouteEvent?.visible, file: "act-three-route-event.png", label: "act_three_route_event", selector: ".act-three-route-event-panel" },
    { key: "act-three-route-ledger", visible: state.actThreeRouteLedger?.visible, file: "act-three-route-ledger.png", label: "act_three_route_ledger", selector: ".act-three-route-ledger" },
    { key: "act-three-boss", visible: state.actThreeBoss?.visible, file: "act-three-boss.png", label: "act_three_boss", selector: ".act-three-boss-panel" },
    { key: "act-three-combat", visible: state.actThreeCombat?.visible, file: "act-three-combat.png", label: "act_three_combat", selector: ".act-three-combat-brief" },
    { key: "act-three-boss-combat", visible: state.actThreeBossCombat?.visible, file: "act-three-boss-combat.png", label: "act_three_boss_combat", selector: ".act-three-boss-combat-brief" },
    { key: "act-three-reward", visible: state.actThreeRewardVisible, file: "act-three-reward.png", label: "act_three_reward", selector: ".act-three-reward-panel" },
    { key: "act-three-boss-reward", visible: state.actThreeBossRewardVisible, file: "act-three-boss-reward.png", label: "act_three_boss_reward", selector: ".act-three-boss-reward-panel" },
    { key: "act-three-aftermath", visible: state.actThreeAftermath?.visible, file: "act-three-aftermath.png", label: "act_three_aftermath", selector: ".act-three-aftermath-panel" },
    { key: "act-three-boss-aftermath", visible: state.actThreeBossAftermath?.visible, file: "act-three-boss-aftermath.png", label: "act_three_boss_aftermath", selector: ".act-three-boss-aftermath-panel" },
    { key: "act-four", visible: state.actFourPanel?.visible, file: "act-four.png", label: "act_four_panel", selector: ".act-four-panel" },
    { key: "act-four-boss", visible: state.actFourBoss?.visible, file: "act-four-boss.png", label: "act_four_boss", selector: ".act-four-boss-panel" },
    { key: "act-four-combat", visible: state.actFourCombat?.visible, file: "act-four-combat.png", label: "act_four_combat", selector: ".act-four-combat-brief" },
    { key: "act-four-boss-combat", visible: state.actFourBossCombat?.visible, file: "act-four-boss-combat.png", label: "act_four_boss_combat", selector: ".act-four-boss-combat-brief" },
    { key: "act-four-reward", visible: state.actFourRewardVisible, file: "act-four-reward.png", label: "act_four_reward", selector: ".act-four-reward-panel" },
    { key: "act-four-boss-reward", visible: state.actFourBossRewardVisible, file: "act-four-boss-reward.png", label: "act_four_boss_reward", selector: ".act-four-boss-reward-panel" },
    { key: "act-four-aftermath", visible: state.actFourAftermath?.visible, file: "act-four-aftermath.png", label: "act_four_aftermath", selector: ".act-four-aftermath-panel" },
    { key: "act-four-boss-aftermath", visible: state.actFourBossAftermath?.visible, file: "act-four-boss-aftermath.png", label: "act_four_boss_aftermath", selector: ".act-four-boss-aftermath-panel" },
    { key: "economy-planner", visible: state.economyPlanner?.visible, file: "economy-planner.png", label: "economy_planner", selector: ".economy-planner-panel" },
    { key: "summon-panel", visible: state.summonPanel?.visible, file: "summon-panel.png", label: "summon_panel", selector: ".summon-layout" },
    { key: "summon-rates", visible: state.summonRatesModal?.visible, file: "summon-rates.png", label: "summon_rates", selector: ".rates-modal" },
    { key: "summon-result", visible: state.summonResult?.visible, file: "summon-result.png", label: "summon_result", selector: ".summon-result-showcase" },
    { key: "support-value-proof", visible: state.supportValueProof?.visible, file: "support-value-proof.png", label: "support_value_proof", selector: ".support-value-ledger" },
    { key: "operations-panel", visible: state.operationsPanel?.visible, file: "operations-panel.png", label: "operations_panel", selector: "[data-operations-panel='true']" },
    { key: "operation-payoff", visible: state.operationPayoff?.visible, file: "operation-payoff.png", label: "operation_payoff", selector: "[data-operation-payoff='true']" }
  ];
  for (const milestone of milestones) {
    if (milestone.visible && !capturedMilestones.has(milestone.key)) {
      capturedMilestones.add(milestone.key);
      await captureMilestoneScreenshot(page, milestone).catch((error) => {
        summary.warnings.push(`Failed to capture ${milestone.label}: ${error.message}`);
      });
    }
  }
  if (state.actTwoCombatVisible && state.actTwoCombatContract?.id) {
    const key = `act-two-combat-${state.actTwoCombatContract.id}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-two-combat-brief" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actTwoPrep?.visible && state.actTwoPrep.contractId) {
    const key = `act-two-prep-${state.actTwoPrep.contractId}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-two-prep-panel" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actTwoAftermath?.visible && state.actTwoAftermath.contractId) {
    const key = `act-two-aftermath-${state.actTwoAftermath.contractId}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-two-aftermath-panel" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actThreeCombat?.visible && state.actThreeCombat.id) {
    const key = `act-three-combat-${state.actThreeCombat.id}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-three-combat-brief" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actThreeAftermath?.visible && state.actThreeAftermath.id) {
    const key = `act-three-aftermath-${state.actThreeAftermath.id}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-three-aftermath-panel" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actFourCombat?.visible && state.actFourCombat.id) {
    const key = `act-four-combat-${state.actFourCombat.id}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-four-combat-brief" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
  if (state.actFourAftermath?.visible && state.actFourAftermath.id) {
    const key = `act-four-aftermath-${state.actFourAftermath.id}`;
    if (!capturedMilestones.has(key)) {
      capturedMilestones.add(key);
      await captureMilestoneScreenshot(page, { file: `${key}.png`, label: key.replace(/-/g, "_"), selector: ".act-four-aftermath-panel" }).catch((error) => {
        summary.warnings.push(`Failed to capture ${key}: ${error.message}`);
      });
    }
  }
}

async function captureMilestoneScreenshot(page, milestone) {
  if (milestone.selector) {
    await page
      .locator(milestone.selector)
      .first()
      .evaluate((element) => element.scrollIntoView({ block: "center", inline: "center" }))
      .catch(() => {});
    await page.waitForTimeout(80).catch(() => {});
  }
  await captureHealthScreenshot(page, milestone.file, milestone.label);
}

function assertPlayableState(state, step) {
  if (!state.appShellVisible || state.rootChildren === 0) {
    throw new Error(`App shell is not playable at step ${step}: appShell=${state.appShellVisible}, rootChildren=${state.rootChildren}`);
  }
  if (state.inCombat && state.handCards.length === 0 && !state.rewardVisible && !state.lostVisible) {
    summary.warnings.push(`Combat has no visible hand at step ${step}.`);
  }
  if (state.inCombat && state.handStats?.offscreen > 0) {
    summary.warnings.push(`Combat hand has ${state.handStats.offscreen}/${state.handStats.total} offscreen cards at step ${step}.`);
  }
  if (state.inCombat && state.handStats?.missingArt > 0) {
    summary.warnings.push(`Combat hand has ${state.handStats.missingArt}/${state.handStats.total} cards without art at step ${step}.`);
  }
  const obscuredCritical = state.visibleButtons.find((button) => {
    if (state.visualNovel?.visible && !button.insideVisualNovel) {
      return false;
    }
    const isSummonAction = /Шансы, гарант и история|1 призыв|10 призывов/.test(button.text);
    if (isSummonAction && (state.summonResult?.visible || state.summonRatesModal?.visible)) {
      return false;
    }
    return /Начать бой|Завершить ход|Повторить бой|Забрать|Разобрать сигнал|Выйти на рейс|Подготовить рейс|Начать рейс|Выбрать маршрут|Выбрать правду|Начать арбитраж|Начать погружение|Начать финал|Начать маршрут|Начать ядро кометы|Шансы, гарант и история|1 призыв|10 призывов/.test(button.text) && !button.disabled && button.inViewport && !button.clickableAtCenter;
  });
  if (obscuredCritical) {
    summary.warnings.push(`Critical action "${obscuredCritical.text}" is visible but obscured at step ${step}.`);
  }
  if (state.scroll.height > state.scroll.viewportHeight + 120 && state.inCombat) {
    summary.warnings.push(`Combat content overflows viewport at step ${step}: ${state.scroll.height}/${state.scroll.viewportHeight}.`);
  }
}

function buildVerdict() {
  const blockers = [];
  const notes = [];
  if (summary.fatal) {
    blockers.push("Fatal runtime error or blank/playability failure.");
  }
  if (summary.browserErrors.length > 0) {
    blockers.push(`Renderer emitted ${summary.browserErrors.length} console/page error(s).`);
  }
  if (summary.actions === 0) {
    blockers.push("Bot performed no user actions.");
  }
  if (summary.offscreenHandSnapshots > 0) {
    blockers.push(`Combat hand had offscreen cards on ${summary.offscreenHandSnapshots} sampled steps.`);
  }
  if (summary.cardArtMissingSnapshots > 0) {
    blockers.push(`Combat hand had cards without art on ${summary.cardArtMissingSnapshots} sampled steps.`);
  }
  if (summary.obscuredCriticalActionSnapshots > 0) {
    blockers.push(`Critical action buttons were visible but obscured on ${summary.obscuredCriticalActionSnapshots} sampled steps.`);
  }
  if (summary.retries > 0 || summary.lostScreensSeen > 0 || summary.minPlayerHp === 0) {
    blockers.push("Bot reached a loss/retry state during early campaign play.");
  }
  if (!summary.campaignCompletionSeen) {
    blockers.push("Campaign Act I completion screen was not reached.");
  }
  if (summary.campaignCompletionSeen && summary.actTwoPanelsSeen === 0) {
    blockers.push("Act II contract panel was not visible after Act I completion.");
  }
  const uniqueStarted = contractCoverageCount(summary.actTwoContractsStartedIds);
  const uniqueResolved = contractCoverageCount(summary.actTwoContractsResolvedIds);
  const uniqueCombatScreens = contractCoverageCount(summary.actTwoCombatContractsSeen);
  const uniquePrepSelected = contractCoverageCount(summary.actTwoPrepChoicesSelectedIds);
  const uniquePrepCombatProof = contractCoverageCount(summary.actTwoPrepCombatProof.map((entry) => `${entry.contractId}:${entry.prepChoiceId}`));
  const uniquePrepRewardProof = contractCoverageCount(summary.actTwoPrepRewardProof.map((entry) => `${entry.contractId}:${entry.prepChoiceId}`));
  const briefingScenes = summary.actTwoStoryScenesSeen.filter((entry) => entry.phase === "briefing");
  const aftermathScenes = summary.actTwoStoryScenesSeen.filter((entry) => entry.phase === "aftermath");
  const persistentPrepContracts = contractCoverageCount(summary.actTwoPrepPersistenceProof.map((entry) => entry.contractId));
  const routeConsequenceTypes = contractCoverageCount(summary.actTwoRouteConsequencesSeen.map((entry) => entry.consequenceId));
  const requiredRouteEvents = requiredActTwoContracts;
  const routeEventsSeen = contractCoverageCount(summary.actTwoRouteEventsSeenIds);
  const routeEventsResolved = contractCoverageCount(summary.actTwoRouteEventsResolvedIds);
  const routeEventsPersistent = contractCoverageCount(summary.actTwoRouteEventPersistenceProof.map((entry) => entry.eventId));
  const routeEventCombatProofs = contractCoverageCount(summary.actTwoRouteEventCombatProof.map((entry) => entry.contractId));
  const miniBossPhasesSeen = contractCoverageCount(summary.actTwoMiniBossPhaseProof.map((entry) => entry.phaseId));
  const actThreeNodesSeen = contractCoverageCount(summary.actThreeNodesSeenIds);
  const actThreeNodesStarted = contractCoverageCount(summary.actThreeNodesStartedIds);
  const actThreeNodesResolved = contractCoverageCount(summary.actThreeNodesResolvedIds);
  const actThreeCombatNodesSeen = contractCoverageCount(summary.actThreeCombatNodesSeen);
  const actThreeCombatRulesSeen = contractCoverageCount(summary.actThreeCombatRulesSeen);
  const actThreeAftermathSeen = contractCoverageCount(summary.actThreeAftermathSeenIds);
  const actThreeRouteEventsSeen = contractCoverageCount(summary.actThreeRouteEventsSeenIds);
  const actThreeRouteEventsResolved = contractCoverageCount(summary.actThreeRouteEventsResolvedIds);
  const actThreeRouteEventsPersistent = contractCoverageCount(summary.actThreeRouteEventPersistenceProof.map((entry) => entry.eventId));
  const actThreeBossPhasesSeen = contractCoverageCount(summary.actThreeBossPhaseProof.map((entry) => entry.phaseId));
  const actFourNodesSeen = contractCoverageCount(summary.actFourNodesSeenIds);
  const actFourNodesStarted = contractCoverageCount(summary.actFourNodesStartedIds);
  const actFourNodesResolved = contractCoverageCount(summary.actFourNodesResolvedIds);
  const actFourCombatNodesSeen = contractCoverageCount(summary.actFourCombatNodesSeen);
  const actFourCombatRulesSeen = contractCoverageCount(summary.actFourCombatRulesSeen);
  const actFourAftermathSeen = contractCoverageCount(summary.actFourAftermathSeenIds);
  const actFourBossPhasesSeen = contractCoverageCount(summary.actFourBossPhaseProof.map((entry) => entry.phaseId));
  if (summary.campaignCompletionSeen && summary.maxActTwoContractsVisible < requiredActTwoContracts) {
    blockers.push(`Act II panel showed only ${summary.maxActTwoContractsVisible}/${requiredActTwoContracts} required contracts.`);
  }
  if (summary.campaignCompletionSeen && uniqueStarted < requiredActTwoContracts) {
    blockers.push(`Bot started only ${uniqueStarted}/${requiredActTwoContracts} unique required Act II contract battles after Act I completion.`);
  }
  if (summary.campaignCompletionSeen && uniqueResolved < requiredActTwoContracts) {
    blockers.push(`Bot resolved only ${uniqueResolved}/${requiredActTwoContracts} unique required Act II contract battles after combat victory.`);
  }
  if (summary.campaignCompletionSeen && uniqueCombatScreens < requiredActTwoContracts) {
    blockers.push(`Bot saw live combat screens for only ${uniqueCombatScreens}/${requiredActTwoContracts} unique Act II contracts.`);
  }
  if (summary.campaignCompletionSeen && summary.actTwoCombatRulesSeen.length < requiredActTwoContracts) {
    blockers.push(`Bot saw only ${summary.actTwoCombatRulesSeen.length}/${requiredActTwoContracts} unique Act II combat rules.`);
  }
  if (summary.campaignCompletionSeen && summary.actTwoPrepChoicesSeenIds.length < 3) {
    blockers.push(`Bot saw only ${summary.actTwoPrepChoicesSeenIds.length}/3 Act II prep choices.`);
  }
  if (summary.campaignCompletionSeen && uniquePrepSelected < Math.min(3, requiredActTwoContracts)) {
    blockers.push(`Bot selected only ${uniquePrepSelected}/${Math.min(3, requiredActTwoContracts)} unique Act II prep choices.`);
  }
  if (summary.campaignCompletionSeen && uniquePrepCombatProof < requiredActTwoContracts) {
    blockers.push(`Bot recorded combat proof for only ${uniquePrepCombatProof}/${requiredActTwoContracts} Act II prep starts.`);
  }
  if (summary.campaignCompletionSeen && uniquePrepRewardProof < requiredActTwoContracts) {
    blockers.push(`Bot recorded reward proof for only ${uniquePrepRewardProof}/${requiredActTwoContracts} Act II prep rewards.`);
  }
  if (summary.campaignCompletionSeen && briefingScenes.length < requiredActTwoContracts) {
    blockers.push(`Bot saw briefing story scenes for only ${briefingScenes.length}/${requiredActTwoContracts} Act II contracts.`);
  }
  if (summary.campaignCompletionSeen && aftermathScenes.length < requiredActTwoContracts) {
    blockers.push(`Bot saw aftermath story scenes for only ${aftermathScenes.length}/${requiredActTwoContracts} Act II contracts.`);
  }
  if (summary.campaignCompletionSeen && persistentPrepContracts < requiredActTwoContracts) {
    blockers.push(`Bot proved persistent prep ledger for only ${persistentPrepContracts}/${requiredActTwoContracts} Act II contracts.`);
  }
  if (summary.campaignCompletionSeen && routeConsequenceTypes < Math.min(3, requiredActTwoContracts)) {
    blockers.push(`Bot saw only ${routeConsequenceTypes}/${Math.min(3, requiredActTwoContracts)} Act II route consequence types.`);
  }
  if (summary.campaignCompletionSeen && !summary.actTwoNextStationLockedBeforeRouteEventSeen) {
    blockers.push("Bot did not prove that the next Act II station is locked before its route event.");
  }
  if (summary.campaignCompletionSeen && routeEventsSeen < requiredRouteEvents) {
    blockers.push(`Bot saw only ${routeEventsSeen}/${requiredRouteEvents} Act II route events.`);
  }
  if (summary.campaignCompletionSeen && routeEventsResolved < requiredRouteEvents) {
    blockers.push(`Bot resolved only ${routeEventsResolved}/${requiredRouteEvents} Act II route events.`);
  }
  if (summary.campaignCompletionSeen && routeEventsPersistent < requiredRouteEvents) {
    blockers.push(`Bot proved persistent route-event ledger for only ${routeEventsPersistent}/${requiredRouteEvents} route events.`);
  }
  if (summary.campaignCompletionSeen && routeEventCombatProofs < Math.min(2, requiredRouteEvents)) {
    blockers.push(`Bot recorded route-event combat proof for only ${routeEventCombatProofs}/2 next-station route effects.`);
  }
  if (summary.campaignCompletionSeen && !summary.actTwoMiniBossLockedBeforeAllContractsSeen) {
    blockers.push("Bot did not see the Act II mini-boss locked before all required contracts were completed.");
  }
  if (summary.campaignCompletionSeen && !summary.actTwoMiniBossLockedBeforeRouteEventsSeen) {
    blockers.push("Bot did not see the Act II mini-boss locked after contracts but before route events were complete.");
  }
  if (summary.campaignCompletionSeen && (!summary.actTwoMiniBossUnlockProof?.enabled || summary.actTwoMiniBossUnlockProof.completedContractsCount < requiredActTwoContracts)) {
    blockers.push("Bot did not prove the Act II mini-boss unlocked only after the required contracts and ledger were complete.");
  }
  if (summary.campaignCompletionSeen && (summary.actTwoMiniBossUnlockProof?.routeEventCount ?? 0) < requiredRouteEvents) {
    blockers.push("Bot did not prove the Act II mini-boss unlock waited for all route events.");
  }
  if (summary.campaignCompletionSeen && !summary.actTwoMiniBossCombatProof) {
    blockers.push("Bot did not enter a live Act II mini-boss fight.");
  }
  if (summary.actTwoMiniBossCombatProof && summary.actTwoMiniBossCombatProof.prepLedgerCount < requiredActTwoContracts) {
    blockers.push(`Act II mini-boss combat saw only ${summary.actTwoMiniBossCombatProof.prepLedgerCount}/${requiredActTwoContracts} route ledger entries.`);
  }
  if (summary.actTwoMiniBossCombatProof && summary.actTwoMiniBossCombatProof.routeEventCount < requiredRouteEvents) {
    blockers.push(`Act II mini-boss combat saw only ${summary.actTwoMiniBossCombatProof.routeEventCount}/${requiredRouteEvents} route-event entries.`);
  }
  if (summary.campaignCompletionSeen && miniBossPhasesSeen < 3) {
    blockers.push(`Bot observed only ${miniBossPhasesSeen}/3 live Act II mini-boss phases.`);
  }
  if (summary.campaignCompletionSeen && summary.actTwoMiniBossResolvedIds.length === 0) {
    blockers.push("Bot did not resolve the Act II mini-boss after combat victory.");
  }
  if (summary.campaignCompletionSeen && !summary.actTwoMiniBossRewardProof) {
    blockers.push("Bot did not prove the Act II mini-boss reward screen.");
  }
  if (summary.campaignCompletionSeen && !summary.actTwoMiniBossAftermathSeen) {
    blockers.push("Bot did not see the Act II mini-boss aftermath scene.");
  }
  if (summary.actThreeUnlockedBeforeArbiterSeen) {
    blockers.push("Act III panel was unlocked before the Act II Arbiter was resolved.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && summary.actThreePanelsSeen === 0) {
    blockers.push("Bot did not see the Act III panel after the Act II Arbiter.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeGateAfterArbiterProof?.panelUnlocked) {
    blockers.push("Bot did not prove the Act III gate unlocked after the Act II Arbiter.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && (summary.actThreeGateAfterArbiterProof?.nodeCount ?? 0) < requiredActThreeDives) {
    blockers.push(`Act III panel exposed only ${summary.actThreeGateAfterArbiterProof?.nodeCount ?? 0}/${requiredActThreeDives} required mini-location dives.`);
  }
  if (summary.actThreeUnlockedBeforePreviousDiveSeen) {
    blockers.push("Act III route unlocked a later dive before its required previous dive was resolved.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeNodesSeen < requiredActThreeDives) {
    blockers.push(`Bot saw only ${actThreeNodesSeen}/${requiredActThreeDives} Act III dive nodes after the Act II Arbiter.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeNodesStarted < requiredActThreeDives) {
    blockers.push(`Bot started only ${actThreeNodesStarted}/${requiredActThreeDives} Act III dives from user-visible controls.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeCombatNodesSeen < requiredActThreeDives) {
    blockers.push(`Bot entered live combat for only ${actThreeCombatNodesSeen}/${requiredActThreeDives} Act III dives.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeCombatRulesSeen < Math.min(3, requiredActThreeDives)) {
    blockers.push(`Bot saw only ${actThreeCombatRulesSeen}/${Math.min(3, requiredActThreeDives)} unique Act III combat rules.`);
  }
  if (summary.actThreeCombatProof.length > 0 && summary.actThreeCombatProof.some((entry) => entry.enemyId === "sky_railway_arbiter")) {
    blockers.push("Act III fight reused the Act II Arbiter enemy.");
  }
  const requiredActThreeRules = ["pressure-tide", "oxygen-debt", "focus-echo"].slice(0, requiredActThreeDives);
  for (const ruleId of requiredActThreeRules) {
    if (!summary.actThreeCombatProof.some((entry) => entry.ruleId === ruleId)) {
      blockers.push(`Act III combat proof did not include rule ${ruleId}.`);
    }
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && summary.actThreeCardsPlayed < requiredActThreeDives * 2) {
    blockers.push(`Bot played only ${summary.actThreeCardsPlayed}/${requiredActThreeDives * 2} cards inside Act III live combat.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && summary.actThreeTurnsEnded < requiredActThreeDives) {
    blockers.push(`Bot ended only ${summary.actThreeTurnsEnded}/${requiredActThreeDives} turns inside Act III live combat.`);
  }
  for (const [nodeId, hpProof] of Object.entries(summary.actThreeEnemyHpByNode ?? {})) {
    if (hpProof.start != null && hpProof.min != null && hpProof.min >= hpProof.start) {
      blockers.push(`Bot did not reduce Act III enemy HP during live combat for ${nodeId}.`);
    }
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && Object.keys(summary.actThreeEnemyHpByNode ?? {}).length < requiredActThreeDives) {
    blockers.push(`Bot recorded enemy HP proof for only ${Object.keys(summary.actThreeEnemyHpByNode ?? {}).length}/${requiredActThreeDives} Act III dives.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && contractCoverageCount(summary.actThreeRuleDeltaProof.map((entry) => entry.ruleId)) < Math.min(3, requiredActThreeDives)) {
    blockers.push("Bot did not record numeric before/after proof for all required Act III rules.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeNodesResolved < requiredActThreeDives) {
    blockers.push(`Bot resolved only ${actThreeNodesResolved}/${requiredActThreeDives} Act III dives after combat victory.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && contractCoverageCount((summary.actThreeRewardProofs ?? []).map((entry) => entry.nodeId)) < requiredActThreeDives) {
    blockers.push(`Bot proved reward screens for only ${contractCoverageCount((summary.actThreeRewardProofs ?? []).map((entry) => entry.nodeId))}/${requiredActThreeDives} Act III dives.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeAftermathSeen < requiredActThreeDives) {
    blockers.push(`Bot saw aftermath scenes for only ${actThreeAftermathSeen}/${requiredActThreeDives} Act III dives.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeRouteEventsSeen < 1) {
    blockers.push("Bot did not see the Act III Lower Dome route event after all dives.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeRouteEventsResolved < 1) {
    blockers.push("Bot did not resolve the Act III route event from a user-visible choice.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeRouteEventsPersistent < 1) {
    blockers.push("Bot did not prove persistent Act III route-event ledger state.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeBossLockedBeforeDivesSeen) {
    blockers.push("Bot did not see the Act III final boss locked before all dives were complete.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeBossLockedBeforeRouteEventSeen) {
    blockers.push("Bot did not see the Act III final boss locked after dives but before the route event.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && (!summary.actThreeBossUnlockProof?.enabled || summary.actThreeBossUnlockProof.routeEventCount < 1)) {
    blockers.push("Bot did not prove the Act III final boss unlocked after the Lower Dome route event.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeBossCombatProof) {
    blockers.push("Bot did not enter live combat for the Act III final boss.");
  }
  if (summary.actThreeBossCombatProof && summary.actThreeBossCombatProof.enemyId !== "drowned_star_heart") {
    blockers.push("Act III final boss combat used the wrong enemy.");
  }
  if (summary.actThreeBossCombatProof && summary.actThreeBossCombatProof.routeEventCount < 1) {
    blockers.push("Act III final boss combat did not include the selected route-event effect.");
  }
  if (summary.actThreeBossCombatProof && !/boss-weak|player-breath|boss-shield-break/.test(summary.actThreeBossCombatProof.routeEffects || "")) {
    blockers.push("Act III final boss combat did not expose a concrete route-effect id.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && actThreeBossPhasesSeen < 3) {
    blockers.push(`Bot observed only ${actThreeBossPhasesSeen}/3 live Act III final-boss phases.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && summary.actThreeBossCardsPlayed < 2) {
    blockers.push(`Bot played only ${summary.actThreeBossCardsPlayed}/2 cards inside Act III final-boss combat.`);
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && summary.actThreeBossResolvedIds.length === 0) {
    blockers.push("Bot did not resolve the Act III final boss after combat victory.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeBossRewardProof) {
    blockers.push("Bot did not prove the Act III final-boss reward screen.");
  }
  if (summary.actTwoMiniBossResolvedIds.length > 0 && !summary.actThreeBossAftermathSeen) {
    blockers.push("Bot did not see the Act III final-boss aftermath scene.");
  }
  if (summary.actFourUnlockedBeforeActThreeBossSeen) {
    blockers.push("Act IV panel was unlocked before the Act III final boss was resolved.");
  }
  if (summary.actThreeBossResolvedIds.length > 0 && summary.actFourPanelsSeen === 0) {
    blockers.push("Bot did not see the Act IV Comet Edge panel after the Act III finale.");
  }
  if (summary.actThreeBossResolvedIds.length > 0 && !summary.actFourGateAfterActThreeProof?.panelUnlocked) {
    blockers.push("Bot did not prove Act IV unlocked after the Act III finale.");
  }
  if (summary.actThreeBossResolvedIds.length > 0 && (summary.actFourGateAfterActThreeProof?.nodeCount ?? 0) < requiredActFourNodes) {
    blockers.push(`Act IV panel exposed only ${summary.actFourGateAfterActThreeProof?.nodeCount ?? 0}/${requiredActFourNodes} required Comet Edge routes.`);
  }
  if (summary.actFourUnlockedBeforePreviousNodeSeen) {
    blockers.push("Act IV route unlocked a later route before its required previous route was resolved.");
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourNodesSeen < requiredActFourNodes) {
    blockers.push(`Bot saw only ${actFourNodesSeen}/${requiredActFourNodes} Act IV route nodes after the Act III finale.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourNodesStarted < requiredActFourNodes) {
    blockers.push(`Bot started only ${actFourNodesStarted}/${requiredActFourNodes} Act IV routes from user-visible controls.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourCombatNodesSeen < requiredActFourNodes) {
    blockers.push(`Bot entered live combat for only ${actFourCombatNodesSeen}/${requiredActFourNodes} Act IV routes.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourCombatRulesSeen < Math.min(2, requiredActFourNodes)) {
    blockers.push(`Bot saw only ${actFourCombatRulesSeen}/${Math.min(2, requiredActFourNodes)} unique Act IV combat rules.`);
  }
  const requiredActFourRules = ["meteor-countdown", "tailwind-burn"].slice(0, requiredActFourNodes);
  for (const ruleId of requiredActFourRules) {
    if (!summary.actFourCombatProof.some((entry) => entry.ruleId === ruleId)) {
      blockers.push(`Act IV combat proof did not include rule ${ruleId}.`);
    }
  }
  if (summary.actThreeBossResolvedIds.length > 0 && summary.actFourCardsPlayed < requiredActFourNodes * 2) {
    blockers.push(`Bot played only ${summary.actFourCardsPlayed}/${requiredActFourNodes * 2} cards inside Act IV live route combat.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && summary.actFourTurnsEnded < requiredActFourNodes) {
    blockers.push(`Bot ended only ${summary.actFourTurnsEnded}/${requiredActFourNodes} turns inside Act IV live route combat.`);
  }
  for (const [nodeId, hpProof] of Object.entries(summary.actFourEnemyHpByNode ?? {})) {
    if (hpProof.start != null && hpProof.min != null && hpProof.min >= hpProof.start) {
      blockers.push(`Bot did not reduce Act IV enemy HP during live combat for ${nodeId}.`);
    }
  }
  if (summary.actThreeBossResolvedIds.length > 0 && Object.keys(summary.actFourEnemyHpByNode ?? {}).length < requiredActFourNodes) {
    blockers.push(`Bot recorded enemy HP proof for only ${Object.keys(summary.actFourEnemyHpByNode ?? {}).length}/${requiredActFourNodes} Act IV routes.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && contractCoverageCount(summary.actFourRuleDeltaProof.map((entry) => entry.ruleId)) < Math.min(2, requiredActFourNodes)) {
    blockers.push("Bot did not record numeric before/after proof for all required Act IV rules.");
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourNodesResolved < requiredActFourNodes) {
    blockers.push(`Bot resolved only ${actFourNodesResolved}/${requiredActFourNodes} Act IV routes after combat victory.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && contractCoverageCount((summary.actFourRewardProofs ?? []).map((entry) => entry.nodeId)) < requiredActFourNodes) {
    blockers.push(`Bot proved reward screens for only ${contractCoverageCount((summary.actFourRewardProofs ?? []).map((entry) => entry.nodeId))}/${requiredActFourNodes} Act IV routes.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && actFourAftermathSeen < requiredActFourNodes) {
    blockers.push(`Bot saw aftermath scenes for only ${actFourAftermathSeen}/${requiredActFourNodes} Act IV routes.`);
  }
  if (summary.actThreeBossResolvedIds.length > 0 && !summary.actFourBossLockedBeforeNodesSeen) {
    blockers.push("Bot did not see the Act IV final boss locked before all comet routes were complete.");
  }
  if (actFourNodesResolved >= requiredActFourNodes && (!summary.actFourBossUnlockProof?.enabled || summary.actFourBossUnlockProof.completedNodes < requiredActFourNodes)) {
    blockers.push("Bot did not prove the Act IV final boss unlocked after all comet routes.");
  }
  if (actFourNodesResolved >= requiredActFourNodes && !summary.actFourBossCombatProof) {
    blockers.push("Bot did not enter live combat for the Act IV final boss.");
  }
  if (summary.actFourBossCombatProof && summary.actFourBossCombatProof.enemyId !== "comet_sister_finale") {
    blockers.push("Act IV final boss combat used the wrong enemy.");
  }
  if (actFourNodesResolved >= requiredActFourNodes && actFourBossPhasesSeen < 3) {
    blockers.push(`Bot observed only ${actFourBossPhasesSeen}/3 live Act IV final-boss phases.`);
  }
  if (actFourNodesResolved >= requiredActFourNodes && summary.actFourBossCardsPlayed < 2) {
    blockers.push(`Bot played only ${summary.actFourBossCardsPlayed}/2 cards inside Act IV final-boss combat.`);
  }
  if (actFourNodesResolved >= requiredActFourNodes && summary.actFourBossResolvedIds.length === 0) {
    blockers.push("Bot did not resolve the Act IV final boss after combat victory.");
  }
  if (actFourNodesResolved >= requiredActFourNodes && !summary.actFourBossRewardProof) {
    blockers.push("Bot did not prove the Act IV final-boss reward screen.");
  }
  if (actFourNodesResolved >= requiredActFourNodes && !summary.actFourBossAftermathSeen) {
    blockers.push("Bot did not see the Act IV final-boss aftermath scene.");
  }
  const prepEffectBlockers = validatePrepEffects(summary);
  blockers.push(...prepEffectBlockers);
  blockers.push(...validateRouteEventEffects(summary));
  blockers.push(...validateMiniBossEffects(summary, requiredActTwoContracts));
  blockers.push(...validateActThreeEffects(summary));
  blockers.push(...validateActThreeBossEffects(summary));
  blockers.push(...validateActFourEffects(summary));
  blockers.push(...validateActFourBossEffects(summary));
  if (summary.guidedCoachSeen === 0) {
    blockers.push("Guided onboarding coach was not visible during user-mode play.");
  }
  if (summary.economyPlannerSeen === 0) {
    blockers.push("Economy planner was not inspected after campaign progress.");
  }
  if (summary.economyPlannerSeen > 0 && summary.summonPanelsSeen === 0) {
    blockers.push("Summon panel was not inspected after economy planner.");
  }
  if (summary.economyPlannerSeen > 0 && !summary.summonRatesSeenBeforeRoll) {
    blockers.push("Bot did not open summon rates, pity, pool, and rules before spending resources.");
  }
  if (summary.economyPlannerSeen > 0 && summary.summonRollsStarted === 0) {
    blockers.push("Bot did not perform a user-visible summon roll after rates disclosure.");
  }
  if (summary.summonRollsStarted > 0 && !summary.summonResultProof) {
    blockers.push("Bot clicked summon but did not see a visible summon result.");
  }
  if (summary.summonResultProof && !summary.summonResultProof.hasArt) {
    blockers.push("Summon result did not include visible heroine art.");
  }
  if (summary.summonResultProof && summary.summonResultProof.resultCount < requiredSummonResults) {
    blockers.push(`Summon result showed only ${summary.summonResultProof.resultCount}/${requiredSummonResults} required pull results.`);
  }
  if (summary.summonResultProof && summary.summonResultProof.ledgerCount < summary.summonResultProof.resultCount) {
    blockers.push(`Summon ledger showed only ${summary.summonResultProof.ledgerCount}/${summary.summonResultProof.resultCount} pull results.`);
  }
  if (summary.summonResultProof && !summary.summonHistorySeen) {
    blockers.push("Summon history counter did not update after the pull.");
  }
  if (summary.summonResultProof && (!summary.summonResourceDeltaProof || (summary.summonResourceDeltaProof.ticketsSpent + summary.summonResourceDeltaProof.crystalsSpent <= 0))) {
    blockers.push("Summon resource delta proof did not show ticket or crystal spending.");
  }
  if (summary.summonResultProof && !summary.summonPityDeltaProof?.changed) {
    blockers.push("Summon pity/ten-counter proof did not change after the pull.");
  }
  if (summary.summonResultProof && summary.summonAnimationNamesSeen.length === 0) {
    blockers.push("Bot did not observe active summon reveal animations in the user-mode summon flow.");
  }
  if (summary.supportValueProofSeen === 0) {
    blockers.push("Support value proof was not inspected after economy planner.");
  }
  if (summary.actFourBossResolvedIds.length > 0 && summary.operationPanelSeen === 0) {
    blockers.push("Post-Act-IV operations panel was not inspected after campaign completion.");
  }
  if (summary.actFourBossResolvedIds.length > 0 && contractCoverageCount(summary.endgameOperationsSeenIds) < 1) {
    blockers.push("Bot did not see any post-Act-IV endgame operation.");
  }
  if (summary.actFourBossResolvedIds.length > 0 && !summary.endgameOperationUnlockProof) {
    blockers.push("Bot did not prove an unlocked post-Act-IV endgame operation after Act IV finale.");
  }
  if (summary.endgameOperationUnlockProof && summary.endgameOperationUnlockProof.gate !== "actFourBoss") {
    blockers.push(`Unlocked endgame operation proof used ${summary.endgameOperationUnlockProof.gate || "unknown"} gate instead of actFourBoss.`);
  }
  if (summary.actFourBossResolvedIds.length > 0 && summary.operationRunsStarted === 0) {
    blockers.push("Bot did not start a user-visible operation after Act IV finale.");
  }
  if (summary.actFourBossResolvedIds.length > 0 && !summary.operationPayoffProof) {
    blockers.push("Bot did not see operation payoff after starting operation.");
  }
  if (summary.operationPayoffProof && !summary.operationPayoffProof.endgame) {
    blockers.push("Operation payoff was not from an endgame operation.");
  }
  if (summary.operationPayoffProof && summary.operationPayoffProof.gate !== "actFourBoss") {
    blockers.push(`Operation payoff used ${summary.operationPayoffProof.gate || "unknown"} gate instead of actFourBoss.`);
  }
  if (summary.operationPayoffProof && summary.operationPayoffProof.rank < 1) {
    blockers.push("Operation payoff did not expose mastery rank.");
  }
  if (summary.battlesStarted > 0 && summary.rewardsClaimed === 0 && summary.rewardScreensSeen === 0) {
    notes.push("No reward screen was observed in this run; increase steps or inspect balance if this persists.");
  }
  if (summary.combatOverflowSteps > 0) {
    notes.push(`Combat document overflow was observed on ${summary.combatOverflowSteps} sampled steps; verify that required controls remain visible and clickable.`);
  }
  if (summary.animationNamesSeen.length === 0) {
    notes.push("No active CSS animations were observed in sampled states.");
  }
  return {
    passed: blockers.length === 0,
    blockers,
    notes,
    thresholds: {
      noFatal: !summary.fatal,
      allHandCardsVisible: summary.offscreenHandSnapshots === 0,
      combatCardsHaveArt: summary.cardArtMissingSnapshots === 0,
      criticalActionsClickable: summary.obscuredCriticalActionSnapshots === 0,
      noEarlyLoss: summary.retries === 0 && summary.lostScreensSeen === 0 && summary.minPlayerHp !== 0,
      actTwoContractStarted: uniqueStarted >= requiredActTwoContracts,
      actTwoContractResolved: uniqueResolved >= requiredActTwoContracts,
      actTwoCombatScreensSeen: uniqueCombatScreens >= requiredActTwoContracts,
      actTwoPrepChoicesSeen: summary.actTwoPrepChoicesSeenIds.length >= 3,
      actTwoPrepChoicesSelected: uniquePrepSelected >= Math.min(3, requiredActTwoContracts),
      actTwoPrepCombatProof: uniquePrepCombatProof >= requiredActTwoContracts,
      actTwoPrepRewardProof: uniquePrepRewardProof >= requiredActTwoContracts,
      actTwoStoryScenesSeen: briefingScenes.length >= requiredActTwoContracts && aftermathScenes.length >= requiredActTwoContracts,
      actTwoPrepPersistenceProof: persistentPrepContracts >= requiredActTwoContracts,
      actTwoRouteEventsSeen: routeEventsSeen >= requiredRouteEvents,
      actTwoRouteEventsResolved: routeEventsResolved >= requiredRouteEvents,
      actTwoRouteEventPersistenceProof: routeEventsPersistent >= requiredRouteEvents,
      actTwoMiniBossLocked: summary.actTwoMiniBossLockedBeforeAllContractsSeen,
      actTwoMiniBossLockedBeforeRouteEvents: summary.actTwoMiniBossLockedBeforeRouteEventsSeen,
      actTwoMiniBossUnlocked: Boolean(summary.actTwoMiniBossUnlockProof?.enabled),
      actTwoMiniBossCombatProof: Boolean(summary.actTwoMiniBossCombatProof),
      actTwoMiniBossPhaseProof: miniBossPhasesSeen >= 3,
      actTwoMiniBossRewardProof: Boolean(summary.actTwoMiniBossRewardProof),
      actTwoMiniBossAftermathSeen: summary.actTwoMiniBossAftermathSeen,
      actThreeGateUnlocked: Boolean(summary.actThreeGateAfterArbiterProof?.panelUnlocked),
      actThreeMiniLocationNodeCount: (summary.actThreeGateAfterArbiterProof?.nodeCount ?? 0) >= requiredActThreeDives,
      actThreeRouteGateProof: !summary.actThreeUnlockedBeforePreviousDiveSeen && summary.actThreeRouteGateProof.length >= Math.max(0, requiredActThreeDives - 1),
      actThreeNodeSeen: actThreeNodesSeen >= requiredActThreeDives,
      actThreeNodeStarted: actThreeNodesStarted >= requiredActThreeDives,
      actThreeLiveCombatProof: actThreeCombatNodesSeen >= requiredActThreeDives && actThreeCombatRulesSeen >= Math.min(3, requiredActThreeDives),
      actThreeCardsPlayed: summary.actThreeCardsPlayed >= requiredActThreeDives * 2,
      actThreeTurnEnded: summary.actThreeTurnsEnded >= requiredActThreeDives,
      actThreeRuleDeltaProof: contractCoverageCount(summary.actThreeRuleDeltaProof.map((entry) => entry.ruleId)) >= Math.min(3, requiredActThreeDives),
      actThreeRewardProof: contractCoverageCount((summary.actThreeRewardProofs ?? []).map((entry) => entry.nodeId)) >= requiredActThreeDives,
      actThreeAftermathSeen: actThreeAftermathSeen >= requiredActThreeDives,
      actThreeRouteEventSeen: actThreeRouteEventsSeen >= 1,
      actThreeRouteEventResolved: actThreeRouteEventsResolved >= 1,
      actThreeRouteEventPersistenceProof: actThreeRouteEventsPersistent >= 1,
      actThreeBossLockedBeforeDives: summary.actThreeBossLockedBeforeDivesSeen,
      actThreeBossLockedBeforeRouteEvent: summary.actThreeBossLockedBeforeRouteEventSeen,
      actThreeBossUnlocked: Boolean(summary.actThreeBossUnlockProof?.enabled),
      actThreeBossCombatProof: Boolean(summary.actThreeBossCombatProof),
      actThreeBossPhaseProof: actThreeBossPhasesSeen >= 3,
      actThreeBossRewardProof: Boolean(summary.actThreeBossRewardProof),
      actThreeBossAftermathSeen: summary.actThreeBossAftermathSeen,
      actFourGateUnlocked: Boolean(summary.actFourGateAfterActThreeProof?.panelUnlocked),
      actFourRouteNodeCount: (summary.actFourGateAfterActThreeProof?.nodeCount ?? 0) >= requiredActFourNodes,
      actFourRouteGateProof: !summary.actFourUnlockedBeforePreviousNodeSeen && summary.actFourRouteGateProof.length >= Math.max(0, requiredActFourNodes - 1),
      actFourNodeSeen: actFourNodesSeen >= requiredActFourNodes,
      actFourNodeStarted: actFourNodesStarted >= requiredActFourNodes,
      actFourLiveCombatProof: actFourCombatNodesSeen >= requiredActFourNodes && actFourCombatRulesSeen >= Math.min(2, requiredActFourNodes),
      actFourCardsPlayed: summary.actFourCardsPlayed >= requiredActFourNodes * 2,
      actFourTurnEnded: summary.actFourTurnsEnded >= requiredActFourNodes,
      actFourRuleDeltaProof: contractCoverageCount(summary.actFourRuleDeltaProof.map((entry) => entry.ruleId)) >= Math.min(2, requiredActFourNodes),
      actFourRewardProof: contractCoverageCount((summary.actFourRewardProofs ?? []).map((entry) => entry.nodeId)) >= requiredActFourNodes,
      actFourAftermathSeen: actFourAftermathSeen >= requiredActFourNodes,
      actFourBossLockedBeforeNodes: summary.actFourBossLockedBeforeNodesSeen,
      actFourBossUnlocked: Boolean(summary.actFourBossUnlockProof?.enabled),
      actFourBossCombatProof: Boolean(summary.actFourBossCombatProof),
      actFourBossPhaseProof: actFourBossPhasesSeen >= 3,
      actFourBossRewardProof: Boolean(summary.actFourBossRewardProof),
      actFourBossAftermathSeen: summary.actFourBossAftermathSeen,
      guidedCoachSeen: summary.guidedCoachSeen > 0,
      economyPlannerSeen: summary.economyPlannerSeen > 0,
      summonPanelSeen: summary.summonPanelsSeen > 0,
      summonRatesBeforeRoll: summary.summonRatesSeenBeforeRoll,
      summonResultSeen: Boolean(summary.summonResultProof),
      summonLedgerProof: Boolean(summary.summonResultProof) && summary.summonResultProof.ledgerCount >= summary.summonResultProof.resultCount,
      summonResourceDeltaProof: Boolean(summary.summonResourceDeltaProof) && summary.summonResourceDeltaProof.ticketsSpent + summary.summonResourceDeltaProof.crystalsSpent > 0,
      summonPityDeltaProof: Boolean(summary.summonPityDeltaProof?.changed),
      summonAnimationsObserved: summary.summonAnimationNamesSeen.length > 0,
      supportValueProofSeen: summary.supportValueProofSeen > 0,
      operationPanelSeen: summary.operationPanelSeen > 0,
      endgameOperationUnlocked: summary.endgameOperationUnlockProof?.gate === "actFourBoss",
      operationStarted: summary.operationRunsStarted > 0,
      operationPayoffSeen: Boolean(summary.operationPayoffProof),
      endgameOperationResolved: summary.endgameOperationResolvedIds.length > 0 && summary.operationPayoffProof?.gate === "actFourBoss"
    }
  };
}

function validatePrepEffects(summary) {
  const blockers = [];
  const byPrep = new Map(summary.actTwoPrepCombatProof.map((entry) => [entry.prepChoiceId, entry]));
  const rewardByPrep = new Map(summary.actTwoPrepRewardProof.map((entry) => [entry.prepChoiceId, entry]));
  const safe = byPrep.get("safe-route");
  if (safe && !((safe.playerHp?.max ?? 0) >= 60 && safe.shield >= 8)) {
    blockers.push("Safe-route prep did not prove +HP and starting shield in combat.");
  }
  const express = byPrep.get("express-route");
  if (express && !((express.energy?.max ?? 0) >= 4 && express.enemyShield >= 6)) {
    blockers.push("Express-route prep did not prove +energy and enemy starting shield in combat.");
  }
  const memory = byPrep.get("memory-wager");
  if (memory && !((memory.energy?.max ?? 0) >= 4 && (memory.playerHp?.max ?? 99) <= 50)) {
    blockers.push("Memory-wager prep did not prove lower max HP and extra energy in combat.");
  }
  const expressReward = rewardByPrep.get("express-route");
  if (expressReward && !/(120\s*кристалл|96\s*опыт)/i.test(expressReward.text)) {
    blockers.push("Express-route reward proof did not show boosted crystals or experience.");
  }
  const memoryReward = rewardByPrep.get("memory-wager");
  if (memoryReward && !/(28\s*сигил)/i.test(memoryReward.text)) {
    blockers.push("Memory-wager reward proof did not show +10 memory sigils.");
  }
  return blockers;
}

function validateRouteEventEffects(summary) {
  const blockers = [];
  const byContract = new Map(summary.actTwoRouteEventCombatProof.map((entry) => [entry.contractId, entry]));
  const hunter = byContract.get("act2_ticket_hunter");
  if (hunter && !(hunter.shield >= 7 && /next-shield|Проверенная стрелка|проверенная/i.test(hunter.routeEventEffects || hunter.text || ""))) {
    blockers.push("Route event switchyard did not prove +7 starting shield in the next station combat.");
  }
  const conductor = byContract.get("act2_conductor_oath");
  if (conductor && !((conductor.enemyWeak ?? 0) >= 1 && /next-weak|Спасенные пассажиры|слаб/i.test(conductor.routeEventEffects || conductor.text || ""))) {
    blockers.push("Route event echo car did not prove starting enemy Weak in the next station combat.");
  }
  return blockers;
}

function validateMiniBossEffects(summary, requiredActTwoContracts) {
  const blockers = [];
  const proof = summary.actTwoMiniBossCombatProof;
  if (!proof) {
    return blockers;
  }
  if (proof.bossId !== "sky_railway_arbiter") {
    blockers.push(`Act II mini-boss combat used unexpected boss id: ${proof.bossId || "missing"}.`);
  }
  if ((proof.prepLedgerCount ?? 0) < requiredActTwoContracts) {
    blockers.push("Act II mini-boss combat did not include the full route ledger.");
  }
  if ((proof.routeEventCount ?? 0) < requiredActTwoContracts) {
    blockers.push("Act II mini-boss combat did not include the full route-event ledger.");
  }
  for (const prepId of ["safe-route", "express-route", "memory-wager"]) {
    if (!proof.prepChoiceIds?.includes(prepId)) {
      blockers.push(`Act II mini-boss combat did not carry prep choice ${prepId}.`);
    }
  }
  for (const phrase of ["Печати", "Жар", "Долг"]) {
    if (!String(proof.routeEffects || proof.text || "").includes(phrase)) {
      blockers.push(`Act II mini-boss combat did not expose route effect "${phrase}".`);
    }
  }
  if (!String(proof.routeEventEffects || proof.text || "").includes("Потраченный долг")) {
    blockers.push("Act II mini-boss combat did not expose the route-event effect from the final debt gate.");
  }
  if (!((proof.playerHp?.max ?? 0) >= 58 && (proof.energy?.max ?? 0) >= 6 && proof.shield >= 6 && proof.enemyShield >= 14 && proof.focus >= 2)) {
    blockers.push("Act II mini-boss route effects were not numerically visible in starting combat state.");
  }
  const phaseIds = new Set(summary.actTwoMiniBossPhaseProof.map((entry) => entry.phaseId));
  for (const phaseId of ["opening", "verdict", "derailment"]) {
    if (!phaseIds.has(phaseId)) {
      blockers.push(`Act II mini-boss phase "${phaseId}" was not observed in live combat.`);
    }
  }
  return blockers;
}

function validateActThreeEffects(summary) {
  const blockers = [];
  const pressureProof = summary.actThreeCombatProof.find((entry) => entry.enemyId === "abyss_scribe" && entry.ruleId === "pressure-tide");
  if (!pressureProof) {
    blockers.push("Act III mini-location did not prove the pressure-tide dive against abyss_scribe.");
  } else if ((pressureProof.energy?.max ?? 0) < 4) {
    blockers.push("Act III pressure dive did not prove +1 max energy in live combat.");
  }
  if (pressureProof && (pressureProof.startingShield ?? 0) < 4 && (pressureProof.shield ?? 0) < 4) {
    blockers.push("Act III pressure dive did not prove starting shield.");
  }
  if (pressureProof && !/Давление глубины|-3 HP|щит/i.test(`${pressureProof.text} ${pressureProof.combatLogText}`)) {
    blockers.push("Act III pressure dive did not expose pressure rule text in combat.");
  }
  const hasPressureDelta = summary.actThreeRuleDeltaProof.some(
    (entry) =>
      entry.ruleId === "pressure-tide" &&
      (entry.pressureLogSeen || entry.ruleLogSeen) &&
      (
        (entry.before?.playerHp?.current ?? 0) !== (entry.after?.playerHp?.current ?? 0) ||
        (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0)
      )
  );
  if (!hasPressureDelta) {
    blockers.push("Act III pressure dive did not record a before/after HP or turn delta with pressure log.");
  }

  const oxygenProof = summary.actThreeCombatProof.find((entry) => entry.enemyId === "oxygen_warden" && entry.ruleId === "oxygen-debt");
  if (!oxygenProof) {
    blockers.push("Act III mini-location did not prove the oxygen-debt dive against oxygen_warden.");
  } else {
    if ((oxygenProof.oxygenShield ?? 0) < 5) {
      blockers.push("Act III oxygen dive did not expose the +5 enemy shield rule.");
    }
    if (!/Кислородный долг|энерг|щит/i.test(`${oxygenProof.text} ${oxygenProof.combatLogText}`)) {
      blockers.push("Act III oxygen dive did not expose oxygen-debt rule text in combat.");
    }
  }
  const hasOxygenDelta = summary.actThreeRuleDeltaProof.some(
    (entry) =>
      entry.ruleId === "oxygen-debt" &&
      entry.ruleLogSeen &&
      (
        (entry.before?.enemyShield ?? 0) !== (entry.after?.enemyShield ?? 0) ||
        (entry.before?.focus ?? 0) !== (entry.after?.focus ?? 0) ||
        (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0)
      )
  );
  if (!hasOxygenDelta) {
    blockers.push("Act III oxygen dive did not record a before/after energy, shield, focus, or turn delta with rule log.");
  }

  const focusProof = summary.actThreeCombatProof.find((entry) => entry.enemyId === "echo_reef_siren" && entry.ruleId === "focus-echo");
  if (!focusProof) {
    blockers.push("Act III mini-location did not prove the focus-echo dive against echo_reef_siren.");
  } else {
    if ((focusProof.focusEchoDamage ?? 0) < 6 || (focusProof.focusThreshold ?? 0) < 2) {
      blockers.push("Act III focus dive did not expose the echo damage and focus threshold.");
    }
    if (!/Эхо Фокуса|Фокус|энерг/i.test(`${focusProof.text} ${focusProof.combatLogText}`)) {
      blockers.push("Act III focus dive did not expose focus-echo rule text in combat.");
    }
  }
  const hasFocusDelta = summary.actThreeRuleDeltaProof.some(
    (entry) =>
      entry.ruleId === "focus-echo" &&
      entry.ruleLogSeen &&
      (
        (entry.before?.enemyHp?.current ?? 0) !== (entry.after?.enemyHp?.current ?? 0) ||
        (entry.before?.energy?.current ?? 0) !== (entry.after?.energy?.current ?? 0) ||
        (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0)
      )
  );
  if (!hasFocusDelta) {
    blockers.push("Act III focus dive did not record a before/after enemy HP, energy, or turn delta with rule log.");
  }
  return blockers;
}

function validateActThreeBossEffects(summary) {
  const blockers = [];
  const proof = summary.actThreeBossCombatProof;
  if (!proof) {
    return blockers;
  }
  if (proof.enemyId !== "drowned_star_heart") {
    blockers.push("Act III final boss proof did not use drowned_star_heart.");
  }
  if ((proof.routeEventCount ?? 0) < 1 || !/boss-weak|player-breath|boss-shield-break/.test(`${proof.routeEffects} ${proof.routeEffectText}`)) {
    blockers.push("Act III final boss proof did not include the Lower Dome route effect.");
  }
  const phases = new Set(summary.actThreeBossPhaseProof.map((entry) => entry.phaseId));
  for (const phaseId of ["descent", "heart", "breach"]) {
    if (!phases.has(phaseId)) {
      blockers.push(`Act III final boss phase "${phaseId}" was not observed in live combat.`);
    }
  }
  if (!summary.actThreeBossRewardProof || !/Сердце|120|260|36/.test(summary.actThreeBossRewardProof.text || "")) {
    blockers.push("Act III final boss reward proof did not show the chapter-finale reward.");
  }
  return blockers;
}

function validateActFourEffects(summary) {
  const blockers = [];
  if ((summary.actThreeBossResolvedIds ?? []).length === 0) {
    return blockers;
  }
  const meteorProof = summary.actFourCombatProof.find((entry) => entry.enemyId === "comet_cartographer" && entry.ruleId === "meteor-countdown");
  if (!meteorProof) {
    blockers.push("Act IV Comet Edge did not prove the meteor-countdown route against comet_cartographer.");
  } else {
    if ((meteorProof.startingShield ?? 0) < 5 || (meteorProof.startingEnergy ?? 0) < 1) {
      blockers.push("Act IV meteor route did not expose starting shield and energy in live combat.");
    }
    if ((meteorProof.meteorDamage ?? 0) < 5 || (meteorProof.meteorShield ?? 0) < 4) {
      blockers.push("Act IV meteor route did not expose meteor damage and no-burn shield values.");
    }
    if (!/Метеорный отсчет|Горение|щит/i.test(`${meteorProof.text} ${meteorProof.combatLogText}`)) {
      blockers.push("Act IV meteor route did not expose meteor-countdown rule text in combat.");
    }
  }
  const hasMeteorDelta = summary.actFourRuleDeltaProof.some(
    (entry) =>
      entry.ruleId === "meteor-countdown" &&
      entry.ruleLogSeen &&
      (
        (entry.before?.enemyHp?.current ?? 0) !== (entry.after?.enemyHp?.current ?? 0) ||
        (entry.before?.enemyShield ?? 0) !== (entry.after?.enemyShield ?? 0) ||
        (entry.before?.enemyBurn ?? 0) !== (entry.after?.enemyBurn ?? 0) ||
        (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0)
      )
  );
  if (!hasMeteorDelta) {
    blockers.push("Act IV meteor route did not record a before/after enemy HP, shield, burn, or turn delta with rule log.");
  }

  const tailwindProof = summary.actFourCombatProof.find((entry) => entry.enemyId === "perihelion_dancer" && entry.ruleId === "tailwind-burn");
  if (!tailwindProof) {
    blockers.push("Act IV Comet Edge did not prove the tailwind-burn route against perihelion_dancer.");
  } else {
    if ((tailwindProof.tailwindBurn ?? 0) < 2 || (tailwindProof.tailwindFocus ?? 0) < 1) {
      blockers.push("Act IV tailwind route did not expose burn and focus rule values.");
    }
    if (!/Попутный жар|Горение|Фокус|энерг/i.test(`${tailwindProof.text} ${tailwindProof.combatLogText}`)) {
      blockers.push("Act IV tailwind route did not expose tailwind-burn rule text in combat.");
    }
  }
  const hasTailwindDelta = summary.actFourRuleDeltaProof.some(
    (entry) =>
      entry.ruleId === "tailwind-burn" &&
      entry.ruleLogSeen &&
      (
        (entry.before?.enemyBurn ?? 0) !== (entry.after?.enemyBurn ?? 0) ||
        (entry.before?.focus ?? 0) !== (entry.after?.focus ?? 0) ||
        (entry.before?.energy?.current ?? 0) !== (entry.after?.energy?.current ?? 0) ||
        (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0)
      )
  );
  if (!hasTailwindDelta) {
    blockers.push("Act IV tailwind route did not record a before/after burn, focus, energy, or turn delta with rule log.");
  }
  return blockers;
}

function validateActFourBossEffects(summary) {
  const blockers = [];
  if (contractCoverageCount(summary.actFourNodesResolvedIds) < requiredActFourNodes) {
    return blockers;
  }
  const proof = summary.actFourBossCombatProof;
  if (!proof) {
    return blockers;
  }
  if (proof.enemyId !== "comet_sister_finale") {
    blockers.push("Act IV final boss proof did not use comet_sister_finale.");
  }
  if ((proof.startingShield ?? 0) < 12 || (proof.startingBurn ?? 0) < 2) {
    blockers.push("Act IV final boss did not expose starting comet shield and burn.");
  }
  const phases = new Set(summary.actFourBossPhaseProof.map((entry) => entry.phaseId));
  for (const phaseId of ["approach", "perihelion", "impact"]) {
    if (!phases.has(phaseId)) {
      blockers.push(`Act IV final boss phase "${phaseId}" was not observed in live combat.`);
    }
  }
  if (!summary.actFourBossRewardProof || !/Сестра|140|300|44/.test(summary.actFourBossRewardProof.text || "")) {
    blockers.push("Act IV final boss reward proof did not show the Comet Sister finale reward.");
  }
  return blockers;
}

async function captureHealthScreenshot(page, fileName, label) {
  const filePath = path.join(outDir, fileName);
  await page.screenshot({ path: filePath, fullPage: false });
  const pixels = await analyzeScreenshot(filePath);
  await log("screenshot", { label, filePath, pixels });
  return pixels;
}

async function analyzeScreenshot(filePath) {
  const { data, info } = await sharp(filePath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let brightPixels = 0;
  const buckets = new Set();
  for (let index = 0; index < data.length; index += info.channels) {
    const red = data[index];
    const green = data[index + 1];
    const blue = data[index + 2];
    if (red + green + blue > 150) brightPixels += 1;
    buckets.add(`${red >> 4},${green >> 4},${blue >> 4}`);
  }
  return { width: info.width, height: info.height, brightPixels, colorBuckets: buckets.size };
}

function stateSignature(state) {
  return [
    state.activeTab,
    state.currentScene?.title,
    state.visualNovel?.sceneId,
    state.visualNovel?.beat,
    state.visualNovel?.totalBeats,
    state.tutorial?.step,
    state.inCombat ? "combat" : "map",
    state.actTwoRouteEvent?.id,
    state.actTwoMiniBossCombat?.bossPhase,
    state.actThreeCombat?.id,
    state.actThreeCombat?.turn,
    state.actThreeRouteEvent?.id,
    state.actThreeBoss?.id,
    state.actThreeBoss?.unlocked,
    state.actThreeBossCombat?.bossPhase,
    state.actThreeAftermath?.id,
    state.actThreeBossAftermath?.id,
    state.actFourPanel?.completedNodes,
    state.actFourCombat?.id,
    state.actFourCombat?.turn,
    state.actFourBoss?.id,
    state.actFourBoss?.unlocked,
    state.actFourBossCombat?.bossPhase,
    state.actFourAftermath?.id,
    state.actFourBossAftermath?.id,
    state.playerHp?.current,
    state.enemyHp?.current,
    state.energy?.current,
    state.rewardVisible,
    state.visibleButtons.map((button) => button.text).join("|")
  ].join("::");
}

async function log(event, payload) {
  const line = JSON.stringify({ at: new Date().toISOString(), event, ...payload });
  await fs.appendFile(logPath, `${line}\n`);
}

function weightedPick(entries) {
  if (!entries || entries.length === 0) return null;
  const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  let cursor = rng() * total;
  for (const entry of entries) {
    cursor -= Math.max(0, entry.weight);
    if (cursor <= 0) return entry.item;
  }
  return entries[entries.length - 1].item;
}

function toRect(box) {
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    width: Math.round(box.width),
    height: Math.round(box.height),
    centerX: Math.round(box.x + box.width / 2),
    centerY: Math.round(box.y + box.height / 2)
  };
}

function randInt(min, max) {
  return Math.floor(min + rng() * (max - min + 1));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function mulberry32(value) {
  let seedValue = value >>> 0;
  return function random() {
    seedValue += 0x6d2b79f5;
    let next = seedValue;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

main();
