const fs = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const botRoot = path.join(root, "test-results", "user-mode-bot");
const criticRoot = path.join(root, "test-results", "user-aligned-critic");
const runStamp = new Date().toISOString().replace(/[:.]/g, "-");

async function main() {
  const botDir = process.env.STARLIT_CRITIC_BOT_DIR
    ? path.resolve(root, process.env.STARLIT_CRITIC_BOT_DIR)
    : await latestRunDir(botRoot);
  const summary = JSON.parse(await fs.readFile(path.join(botDir, "summary.json"), "utf8"));
  const logText = await fs.readFile(path.join(botDir, "playtest.jsonl"), "utf8").catch(() => "");
  const evidenceText = extractVisibleText(logText, summary);
  const sourceProbe = await inspectSource();

  const report = scoreBuild(summary, evidenceText, sourceProbe, botDir);
  const outDir = path.join(criticRoot, runStamp);
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(path.join(outDir, "critic.json"), `${JSON.stringify(report, null, 2)}\n`);
  await fs.writeFile(path.join(outDir, "critic.md"), renderMarkdown(report));
  console.log(`User-aligned critic: ${report.gate.passed ? "PASS" : "FAIL"}`);
  console.log(`Bot evidence: ${botDir}`);
  console.log(`Report: ${path.join(outDir, "critic.md")}`);
  if (!report.gate.passed && process.env.STARLIT_CRITIC_STRICT === "1") {
    process.exitCode = 1;
  }
}

async function latestRunDir(rootDir) {
  const entries = await fs.readdir(rootDir, { withFileTypes: true });
  const dirs = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (dirs.length === 0) {
    throw new Error(`No bot runs found under ${rootDir}`);
  }
  return path.join(rootDir, dirs[dirs.length - 1]);
}

function extractVisibleText(logText, summary) {
  const parts = [];
  for (const line of logText.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const entry = JSON.parse(line);
      if (entry.event === "state" && entry.state?.bodyTextSample) {
        parts.push(entry.state.bodyTextSample);
      }
      if (entry.event === "state" && entry.state?.visualNovel?.visible) {
        parts.push(
          entry.state.visualNovel.title,
          entry.state.visualNovel.speaker,
          entry.state.visualNovel.beatText,
          entry.state.visualNovel.text
        );
      }
    } catch {
      // Ignore partial lines; the summary is still authoritative for verdicts.
    }
  }
  if (summary.lastState?.bodyTextSample) {
    parts.push(summary.lastState.bodyTextSample);
  }
  if (summary.lastState?.visualNovel?.visible) {
    parts.push(
      summary.lastState.visualNovel.title,
      summary.lastState.visualNovel.speaker,
      summary.lastState.visualNovel.beatText,
      summary.lastState.visualNovel.text
    );
  }
  return parts.join("\n").toLowerCase();
}

async function inspectSource() {
  const app = await readSourceBundle([
    "src/App.tsx",
    "src/components/HeroineCard.tsx",
    "src/features/archive/ArchiveView.tsx",
    "src/features/collection/CollectionView.tsx",
    "src/features/shop/ShopView.tsx",
    "src/features/summon/RatesModal.tsx",
    "src/features/summon/SummonView.tsx",
    "src/features/story/VisualNovelScene.tsx"
  ]);
  const css = await readSourceBundle([
    "src/styles.css",
    "src/components/heroine-card.css",
    "src/features/archive/archive.css",
    "src/features/collection/collection.css",
    "src/features/shop/shop.css",
    "src/features/summon/summon.css",
    "src/features/story/visual-novel-scene.css"
  ]);
  const gameData = await fs.readFile(path.join(root, "src", "data", "gameData.ts"), "utf8");
  const actThree = await fs.readFile(path.join(root, "src", "data", "actThree.ts"), "utf8").catch(() => "");
  const actThreeCombat = await fs.readFile(path.join(root, "src", "game", "actThreeCombat.ts"), "utf8").catch(() => "");
  const actFour = await fs.readFile(path.join(root, "src", "data", "actFour.ts"), "utf8").catch(() => "");
  const actFourCombat = await fs.readFile(path.join(root, "src", "game", "actFourCombat.ts"), "utf8").catch(() => "");
  const actTwo = await fs.readFile(path.join(root, "src", "data", "actTwo.ts"), "utf8").catch(() => "");
  const actTwoCombat = await fs.readFile(path.join(root, "src", "game", "actTwoCombat.ts"), "utf8").catch(() => "");
  const progression = await fs.readFile(path.join(root, "src", "game", "progression.ts"), "utf8").catch(() => "");
  const save = await readSourceBundle(["src/game/save.ts", "src/game/saveSchema.ts"]);
  const types = await fs.readFile(path.join(root, "src", "game", "types.ts"), "utf8").catch(() => "");
  const onboarding = await fs.readFile(path.join(root, "src", "data", "onboarding.ts"), "utf8").catch(() => "");
  const storyScenes = await fs.readFile(path.join(root, "src", "data", "storyScenes.ts"), "utf8").catch(() => "");
  const cardDir = path.join(root, "public", "assets", "cards");
  const cardArtFiles = await fs.readdir(cardDir).catch(() => []);
  const summonChamberPath = path.join(root, "public", "assets", "generated", "starlit-covenant-summon-chamber-codex.png");
  const hasSummonChamberAsset = await fs.access(summonChamberPath).then(() => true, () => false);
  const cometEdgePath = path.join(root, "public", "assets", "generated", "starlit-covenant-comet-edge-codex.png");
  const hasCometEdgeAsset = await fs.access(cometEdgePath).then(() => true, () => false);
  const signatureCardArtCount = (gameData.match(/art:\s*"assets\/cards\//g) ?? []).length;
  const actTwoContractsBlock = (actTwo.match(/export const actTwoContracts[\s\S]*?export const actTwoRouteEvents/) ?? [""])[0];
  const actTwoContractCount = (actTwoContractsBlock.match(/id:\s*"act2_/g) ?? []).length;
  const actThreeDivesBlock = (actThree.match(/export const actThreeDives[\s\S]*?export const actThreeRouteEvent/) ?? [""])[0];
  const actThreeDiveCount = (actThreeDivesBlock.match(/id:\s*"act3_/g) ?? []).length;
  const actFourNodesBlock = (actFour.match(/export const actFourNodes[\s\S]*?export const actFourBoss/) ?? [""])[0];
  const actFourNodeCount = (actFourNodesBlock.match(/id:\s*"act4_/g) ?? []).length;
  return {
    hasCardArt: /combat-card-art/.test(app) && /reward-card-art/.test(app) && /deck-row-art/.test(app),
    signatureCardArtCount,
    hasSignatureCardArtSet: signatureCardArtCount >= 12 && cardArtFiles.filter((file) => file.endsWith(".png")).length >= 12,
    hasRewardAnimations: /reward-pop/.test(css) && /card-play-burst/.test(css) && /enemy-hit-shake/.test(css),
    hasRouteAndPhaseAnimations: /route-event-arrival/.test(css) && /phase-rule-flash/.test(css),
    hasActThreeAnimations: /act-three-dive-rise/.test(css) && /pressure-pulse/.test(css) && /act-three-current/.test(css),
    hasVictoryRewardStage:
      /victory-reward-stage/.test(app) &&
      /victory-cascade/.test(css) &&
      /reward-orbit/.test(css) &&
      /card-acquire-glow/.test(css),
    hasSummonRevealFlow:
      /data-summon-view/.test(app) &&
      /data-summon-result/.test(app) &&
      /data-summon-roll/.test(app) &&
      /summon-reveal-ledger/.test(app) &&
      /summon-result-summary/.test(app),
    hasSummonRevealAnimations:
      /summon-contract-cut-in/.test(css) &&
      /summon-chamber-pulse/.test(css) &&
      /summon-floating-card/.test(css) &&
      /summon-rarity-flare/.test(css) &&
      /summon-ledger-pop/.test(css),
    hasSummonChamberAsset: hasSummonChamberAsset && /--asset-summon-chamber/.test(app) && /var\(--asset-summon-chamber\)/.test(css),
    actTwoContractCount,
    hasActTwoContracts: /actTwoContracts/.test(actTwo) && actTwoContractCount >= 3,
    hasActTwoUI:
      /act-two-panel/.test(app) &&
      /act-two-combat-brief/.test(app) &&
      /Подготовить рейс/.test(app) &&
      /Начать рейс/.test(app) &&
      /createActTwoCombat/.test(app) &&
      /completeActTwoContract/.test(app) &&
      /applyActTwoAfterEndTurn/.test(actTwoCombat),
    hasActTwoPrep:
      /actTwoPrepChoices/.test(actTwo) &&
      /briefing/.test(actTwo) &&
      /aftermath/.test(actTwo) &&
      /ActTwoPrepPanel/.test(app) &&
      /ActTwoAftermathPanel/.test(app) &&
      /getActTwoReward/.test(app) &&
      /createActTwoCombat\(contract,\s*account,\s*prepChoice\)/.test(app) &&
      /getActTwoReward/.test(actTwoCombat),
    hasActTwoMiniBoss:
      /actTwoMiniBoss/.test(actTwo) &&
      /ActTwoMiniBossPanel/.test(app) &&
      /ActTwoRouteLedgerPanel/.test(app) &&
      /ActTwoMiniBossCombatBrief/.test(app) &&
      /createActTwoMiniBossCombat/.test(app) &&
      /summarizeActTwoRouteConsequences/.test(actTwoCombat) &&
      /applyActTwoRouteConsequences/.test(actTwoCombat) &&
      /canStartActTwoMiniBoss/.test(progression) &&
      /completeActTwoMiniBoss/.test(progression) &&
      /sky_railway_arbiter/.test(gameData),
    hasActTwoRouteEvents:
      /actTwoRouteEvents/.test(actTwo) &&
      /ActTwoRouteEventPanel/.test(app) &&
      /completeActTwoRouteEvent/.test(progression) &&
      /canStartActTwoContract/.test(progression) &&
      /applyActTwoRouteEventEffects/.test(actTwoCombat),
    hasActTwoBossPhases:
      /phaseRules/.test(actTwo) &&
      /applyActTwoMiniBossPhaseRules/.test(actTwoCombat) &&
      /data-boss-phase/.test(app) &&
      /bossPhaseTriggeredIds/.test(actTwoCombat),
    actThreeDiveCount,
    hasActThreeFirstDive:
      /actThreeDives/.test(actThree) &&
      actThreeDiveCount >= 1 &&
      /Подводный архив/.test(actThree) &&
      /pressure-tide/.test(actThree) &&
      /abyss_scribe/.test(gameData) &&
      /ActThreePanel/.test(app) &&
      /ActThreeDiveCombatBrief/.test(app) &&
      /act-three-combat-brief/.test(app) &&
      /createActThreeDiveCombat/.test(app) &&
      /applyActThreeAfterEndTurn/.test(app) &&
      /completeActThreeDive/.test(progression) &&
      /canStartActThreeDive/.test(progression) &&
      /completedActThreeDives/.test(save) &&
      /ACT_THREE_PRESSURE_DAMAGE/.test(actThreeCombat),
    hasActThreeMiniLocation:
      /actThreeDives/.test(actThree) &&
      actThreeDiveCount >= 3 &&
      /pressure-tide/.test(actThree) &&
      /oxygen-debt/.test(actThree) &&
      /focus-echo/.test(actThree) &&
      /abyss_scribe/.test(gameData) &&
      /oxygen_warden/.test(gameData) &&
      /echo_reef_siren/.test(gameData) &&
      /requiredDiveId/.test(actThree) &&
      /combatRule/.test(actThree) &&
      /ACT_THREE_OXYGEN_SHIELD/.test(actThreeCombat) &&
      /ACT_THREE_FOCUS_ECHO_DAMAGE/.test(actThreeCombat),
    hasActThreeChapterFinale:
      /actThreeRouteEvent/.test(actThree) &&
      /actThreeBoss/.test(actThree) &&
      /drowned_star_heart/.test(gameData) &&
      /ActThreeRouteEventPanel/.test(app) &&
      /ActThreeRouteLedgerPanel/.test(app) &&
      /ActThreeBossPanel/.test(app) &&
      /ActThreeBossCombatBrief/.test(app) &&
      /ActThreeBossAftermathPanel/.test(app) &&
      /createActThreeBossCombat/.test(actThreeCombat) &&
      /applyActThreeBossPhaseRules/.test(actThreeCombat) &&
      /canStartActThreeBoss/.test(progression) &&
      /completeActThreeBoss/.test(progression) &&
      /actThreeRouteEventLedger/.test(save) &&
      /actThreeBossDefeated/.test(save),
    actFourNodeCount,
    hasActFourFirstLocation:
      /actFourNodes/.test(actFour) &&
      actFourNodeCount >= 2 &&
      /Кометный край/.test(actFour) &&
      /meteor-countdown/.test(actFour) &&
      /tailwind-burn/.test(actFour) &&
      /comet_cartographer/.test(gameData) &&
      /perihelion_dancer/.test(gameData) &&
      /ActFourPanel/.test(app) &&
      /ActFourCombatBrief/.test(app) &&
      /act-four-combat-brief/.test(app) &&
      /createActFourCombat/.test(app) &&
      /applyActFourAfterEndTurn/.test(app) &&
      /completeActFourNode/.test(progression) &&
      /canStartActFourNode/.test(progression) &&
      /completedActFourNodes/.test(save) &&
      /ACT_FOUR_METEOR_DAMAGE/.test(actFourCombat) &&
      /ACT_FOUR_TAILWIND_BURN/.test(actFourCombat),
    hasActFourRegionFinale:
      /actFourBoss/.test(actFour) &&
      /comet_sister_finale/.test(gameData) &&
      /ActFourBossPanel/.test(app) &&
      /ActFourBossCombatBrief/.test(app) &&
      /ActFourBossAftermathPanel/.test(app) &&
      /createActFourBossCombat/.test(actFourCombat) &&
      /applyActFourBossPhaseRules/.test(actFourCombat) &&
      /canStartActFourBoss/.test(progression) &&
      /completeActFourBoss/.test(progression) &&
      /actFourBossDefeated/.test(save) &&
      /Элиан/.test(actFour) &&
      /Пустая Звезда/.test(`${actFour}\n${storyScenes}\n${gameData}`),
    hasActFourAnimations:
      /act-four-comet-sweep/.test(css) &&
      /comet-current/.test(css) &&
      /comet-flare/.test(css),
    hasCometEdgeAsset: hasCometEdgeAsset && /--asset-comet-edge/.test(app) && /var\(--asset-comet-edge\)/.test(css),
    hasGuidedCoach: /guided-coach-panel/.test(app) && /Куратор ведет/.test(app),
    hasEconomyPlanner: /economy-planner-panel/.test(app) && /План валют/.test(app),
    hasSupportValueProof: /support-value-ledger/.test(app) && /0 силы/.test(app),
    hasOperationMastery:
      /data-operations-panel/.test(app) &&
      /data-operation-payoff/.test(app) &&
      /data-operation-gate/.test(app) &&
      /OperationUnlockGate/.test(types) &&
      /completedOperations/.test(save) &&
      /operationRanks/.test(save) &&
      /isOperationUnlocked/.test(progression) &&
      /operationMasteryRank/.test(progression) &&
      /firstClearReward/.test(gameData) &&
      /op_comet_tail_salvage|op_elian_trace/.test(gameData),
    hasLoreModule: /worldBriefing/.test(onboarding) && /campaignRoadmap/.test(onboarding),
    hasCurrencyGuide: /currencyGuide/.test(onboarding) && /Стеллы/.test(onboarding),
    hasVisualNovelPresentation:
      /VisualNovelScene/.test(app) &&
      /data-scene-id/.test(app) &&
      /vn-scene__dialog/.test(app) &&
      /vn-dialogue-arrive/.test(css) &&
      /introScene/.test(storyScenes) &&
      /preBattleScenes/.test(storyScenes)
  };
}

async function readSourceBundle(relativePaths) {
  const sources = await Promise.all(
    relativePaths.map((relativePath) => fs.readFile(path.join(root, relativePath), "utf8").catch(() => ""))
  );
  return sources.join("\n");
}

function scoreBuild(summary, text, sourceProbe, botDir) {
  const verdict = summary.verdict ?? { passed: false, blockers: ["Bot summary has no verdict."], notes: [] };
  const has = (pattern) => pattern.test(text);
  const storySignals = [
    /куратор/,
    /астре/,
    /ночной архив/,
    /пустая звезда/,
    /сердц[еу] башни|полярн/,
    /элиан|первый куратор/,
    /кометн/
  ].filter(has).length;
  const economySignals = [/стелл/, /кристалл/, /билет/, /сигил/].filter(has).length;
  const contentSignals = [/акт i|акт 1/, /акт ii|акт 2/, /акт iii|акт 3|подводный архив/, /act iv|акт iv|кометный край|край кометы/, /10 узлов|первый акт|не вся игра/, /небесный вокзал|подводный архив|край кометы|нижний купол|сердце утонувшей звезды|ядро кометы/].filter(has).length;
  const tutorialSignals = [/обучение/, /hp/, /энерг/, /рук[аи]/, /щищ|щит|намерение|карты/.source].filter((pattern) => {
    const regexp = pattern instanceof RegExp ? pattern : new RegExp(pattern);
    return regexp.test(text);
  }).length;

  const hardPlayabilityCap = !verdict.passed ? 4 : 10;
  const noViewportBlocker = summary.offscreenHandSnapshots === 0 && (summary.obscuredCriticalActionSnapshots ?? 0) === 0;
  const noMissingCardArt = summary.cardArtMissingSnapshots === 0 && sourceProbe.hasCardArt;
  const observedReward = summary.rewardScreensSeen > 0 || summary.rewardsClaimed > 0;
  const observedLoss = summary.retries > 0 || summary.lostScreensSeen > 0 || summary.minPlayerHp === 0;
  const observedAnimations = summary.animationNamesSeen?.length > 0 || sourceProbe.hasRewardAnimations;
  const observedCombatAndRewardAnimations =
    Array.isArray(summary.animationNamesSeen) &&
    ["reward-pop", "enemy-hit-shake", "impact-pulse"].every((name) => summary.animationNamesSeen.includes(name));
  const observedVictoryRewardStage =
    Array.isArray(summary.animationNamesSeen) &&
    ["victory-cascade", "reward-orbit", "card-acquire-glow"].every((name) => summary.animationNamesSeen.includes(name));
  const requiredActTwoContracts = Math.max(2, Math.min(sourceProbe.actTwoContractCount || 3, summary.actTwoContractsRequired ?? sourceProbe.actTwoContractCount ?? 3));
  const actTwoStartedUnique = contractCoverageCount(summary.actTwoContractsStartedIds);
  const actTwoResolvedUnique = contractCoverageCount(summary.actTwoContractsResolvedIds);
  const actTwoCombatUnique = contractCoverageCount(summary.actTwoCombatContractsSeen);
  const actTwoRulesUnique = contractCoverageCount(summary.actTwoCombatRulesSeen);
  const prepSelectedUnique = contractCoverageCount(summary.actTwoPrepChoicesSelectedIds);
  const prepCombatUnique = contractCoverageCount((summary.actTwoPrepCombatProof ?? []).map((entry) => `${entry.contractId}:${entry.prepChoiceId}`));
  const prepRewardUnique = contractCoverageCount((summary.actTwoPrepRewardProof ?? []).map((entry) => `${entry.contractId}:${entry.prepChoiceId}`));
  const briefingUnique = contractCoverageCount((summary.actTwoStoryScenesSeen ?? []).filter((entry) => entry.phase === "briefing").map((entry) => entry.contractId));
  const aftermathUnique = contractCoverageCount((summary.actTwoStoryScenesSeen ?? []).filter((entry) => entry.phase === "aftermath").map((entry) => entry.contractId));
  const persistentPrepUnique = contractCoverageCount((summary.actTwoPrepPersistenceProof ?? []).map((entry) => entry.contractId));
  const routeConsequenceUnique = contractCoverageCount((summary.actTwoRouteConsequencesSeen ?? []).map((entry) => entry.consequenceId));
  const routeEventsRequired = requiredActTwoContracts;
  const routeEventsSeenUnique = contractCoverageCount(summary.actTwoRouteEventsSeenIds);
  const routeEventsResolvedUnique = contractCoverageCount(summary.actTwoRouteEventsResolvedIds);
  const routeEventsPersistentUnique = contractCoverageCount((summary.actTwoRouteEventPersistenceProof ?? []).map((entry) => entry.eventId));
  const routeEventCombatUnique = contractCoverageCount((summary.actTwoRouteEventCombatProof ?? []).map((entry) => entry.contractId));
  const miniBossPhaseUnique = contractCoverageCount((summary.actTwoMiniBossPhaseProof ?? []).map((entry) => entry.phaseId));
  const miniBossProof = summary.actTwoMiniBossCombatProof ?? null;
  const requiredActThreeDives = Math.max(1, Math.min(sourceProbe.actThreeDiveCount || 3, summary.actThreeDivesRequired ?? sourceProbe.actThreeDiveCount ?? 3));
  const actThreeNodesSeen = contractCoverageCount(summary.actThreeNodesSeenIds);
  const actThreeNodesStarted = contractCoverageCount(summary.actThreeNodesStartedIds);
  const actThreeNodesResolved = contractCoverageCount(summary.actThreeNodesResolvedIds);
  const actThreeCombatNodesSeen = contractCoverageCount(summary.actThreeCombatNodesSeen);
  const actThreeCombatRulesSeen = contractCoverageCount(summary.actThreeCombatRulesSeen);
  const actThreeAftermathSeen = contractCoverageCount(summary.actThreeAftermathSeenIds);
  const actThreeRewardProofUnique = contractCoverageCount((summary.actThreeRewardProofs ?? []).map((entry) => entry.nodeId));
  const actThreeRuleDeltaUnique = contractCoverageCount((summary.actThreeRuleDeltaProof ?? []).map((entry) => entry.ruleId));
  const actThreeRouteEventsSeenUnique = contractCoverageCount(summary.actThreeRouteEventsSeenIds);
  const actThreeRouteEventsResolvedUnique = contractCoverageCount(summary.actThreeRouteEventsResolvedIds);
  const actThreeRouteEventsPersistentUnique = contractCoverageCount((summary.actThreeRouteEventPersistenceProof ?? []).map((entry) => entry.eventId));
  const actThreeBossPhaseUnique = contractCoverageCount((summary.actThreeBossPhaseProof ?? []).map((entry) => entry.phaseId));
  const requiredActFourNodes = Math.max(1, Math.min(sourceProbe.actFourNodeCount || 2, summary.actFourNodesRequired ?? sourceProbe.actFourNodeCount ?? 2));
  const actFourNodesSeen = contractCoverageCount(summary.actFourNodesSeenIds);
  const actFourNodesStarted = contractCoverageCount(summary.actFourNodesStartedIds);
  const actFourNodesResolved = contractCoverageCount(summary.actFourNodesResolvedIds);
  const actFourCombatNodesSeen = contractCoverageCount(summary.actFourCombatNodesSeen);
  const actFourCombatRulesSeen = contractCoverageCount(summary.actFourCombatRulesSeen);
  const actFourAftermathSeen = contractCoverageCount(summary.actFourAftermathSeenIds);
  const actFourRewardProofUnique = contractCoverageCount((summary.actFourRewardProofs ?? []).map((entry) => entry.nodeId));
  const actFourRuleDeltaUnique = contractCoverageCount((summary.actFourRuleDeltaProof ?? []).map((entry) => entry.ruleId));
  const actFourBossPhaseUnique = contractCoverageCount((summary.actFourBossPhaseProof ?? []).map((entry) => entry.phaseId));
  const prepEffectsProven = sourceProbe.hasActTwoPrep && prepSelectedUnique >= Math.min(3, requiredActTwoContracts) && prepCombatUnique >= requiredActTwoContracts && prepRewardUnique >= requiredActTwoContracts;
  const actTwoStorySceneProven = briefingUnique >= requiredActTwoContracts && aftermathUnique >= requiredActTwoContracts;
  const routeEventsProven =
    sourceProbe.hasActTwoRouteEvents &&
    Boolean(summary.actTwoNextStationLockedBeforeRouteEventSeen) &&
    routeEventsSeenUnique >= routeEventsRequired &&
    routeEventsResolvedUnique >= routeEventsRequired &&
    routeEventsPersistentUnique >= routeEventsRequired &&
    routeEventCombatUnique >= Math.min(2, routeEventsRequired);
  const bossPhaseProven =
    sourceProbe.hasActTwoBossPhases &&
    miniBossPhaseUnique >= 3 &&
    ["opening", "verdict", "derailment"].every((phaseId) => (summary.actTwoMiniBossPhaseProof ?? []).some((entry) => entry.phaseId === phaseId));
  const actTwoMiniBossProven =
    sourceProbe.hasActTwoMiniBoss &&
    persistentPrepUnique >= requiredActTwoContracts &&
    routeConsequenceUnique >= Math.min(3, requiredActTwoContracts) &&
    Boolean(summary.actTwoMiniBossLockedBeforeAllContractsSeen) &&
    Boolean(summary.actTwoMiniBossLockedBeforeRouteEventsSeen) &&
    Boolean(summary.actTwoMiniBossUnlockProof?.enabled) &&
    (summary.actTwoMiniBossUnlockProof?.routeEventCount ?? 0) >= routeEventsRequired &&
    Boolean(miniBossProof) &&
    miniBossProof?.bossId === "sky_railway_arbiter" &&
    (miniBossProof?.prepLedgerCount ?? 0) >= requiredActTwoContracts &&
    (miniBossProof?.routeEventCount ?? 0) >= routeEventsRequired &&
    bossPhaseProven &&
    (summary.actTwoMiniBossResolvedIds?.length ?? 0) > 0 &&
    Boolean(summary.actTwoMiniBossRewardProof) &&
    Boolean(summary.actTwoMiniBossAftermathSeen);
  const actTwoProven =
    sourceProbe.hasActTwoContracts &&
    sourceProbe.hasActTwoUI &&
    (summary.actTwoPanelsSeen ?? 0) > 0 &&
    (summary.maxActTwoContractsVisible ?? 0) >= requiredActTwoContracts &&
    actTwoStartedUnique >= requiredActTwoContracts &&
    actTwoResolvedUnique >= requiredActTwoContracts &&
    actTwoCombatUnique >= requiredActTwoContracts &&
    actTwoRulesUnique >= requiredActTwoContracts &&
    prepEffectsProven &&
    routeEventsProven &&
    actTwoStorySceneProven &&
    actTwoMiniBossProven;
  const expectedActThreeProofs = [
    { enemyId: "abyss_scribe", ruleId: "pressure-tide", text: /Давление глубины|-3 HP|щит/i },
    { enemyId: "oxygen_warden", ruleId: "oxygen-debt", text: /Кислородный долг|энерг|щит/i },
    { enemyId: "echo_reef_siren", ruleId: "focus-echo", text: /Эхо Фокуса|Фокус|энерг/i }
  ].slice(0, requiredActThreeDives);
  const actThreeLiveProof = expectedActThreeProofs.every((expected) =>
    (summary.actThreeCombatProof ?? []).some(
      (entry) =>
        entry.enemyId === expected.enemyId &&
        entry.ruleId === expected.ruleId &&
        (entry.energy?.max ?? 0) >= 4 &&
        expected.text.test(`${entry.text ?? ""} ${entry.combatLogText ?? ""}`)
    )
  );
  const actThreeRuleDeltaProven =
    actThreeRuleDeltaUnique >= Math.min(3, requiredActThreeDives) &&
    expectedActThreeProofs.every((expected) =>
      (summary.actThreeRuleDeltaProof ?? []).some(
        (entry) =>
          entry.ruleId === expected.ruleId &&
          (entry.ruleLogSeen || entry.pressureLogSeen) &&
          (
            (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0) ||
            (entry.before?.playerHp?.current ?? 0) !== (entry.after?.playerHp?.current ?? 0) ||
            (entry.before?.enemyHp?.current ?? 0) !== (entry.after?.enemyHp?.current ?? 0) ||
            (entry.before?.enemyShield ?? 0) !== (entry.after?.enemyShield ?? 0) ||
            (entry.before?.focus ?? 0) !== (entry.after?.focus ?? 0)
          )
      )
    );
  const actThreeProven =
    sourceProbe.hasActThreeMiniLocation &&
    actTwoMiniBossProven &&
    Boolean(summary.actThreeGateAfterArbiterProof?.panelUnlocked) &&
    !summary.actThreeUnlockedBeforeArbiterSeen &&
    !summary.actThreeUnlockedBeforePreviousDiveSeen &&
    (summary.actThreeGateAfterArbiterProof?.nodeCount ?? 0) >= requiredActThreeDives &&
    actThreeNodesSeen >= requiredActThreeDives &&
    actThreeNodesStarted >= requiredActThreeDives &&
    actThreeNodesResolved >= requiredActThreeDives &&
    actThreeCombatNodesSeen >= requiredActThreeDives &&
    actThreeCombatRulesSeen >= Math.min(3, requiredActThreeDives) &&
    actThreeLiveProof &&
    (summary.actThreeCardsPlayed ?? 0) >= requiredActThreeDives * 2 &&
    (summary.actThreeTurnsEnded ?? 0) >= requiredActThreeDives &&
    actThreeRuleDeltaProven &&
    actThreeRewardProofUnique >= requiredActThreeDives &&
    actThreeAftermathSeen >= requiredActThreeDives;
  const actThreeFinaleProven =
    sourceProbe.hasActThreeChapterFinale &&
    actThreeProven &&
    actThreeRouteEventsSeenUnique >= 1 &&
    actThreeRouteEventsResolvedUnique >= 1 &&
    actThreeRouteEventsPersistentUnique >= 1 &&
    Boolean(summary.actThreeBossLockedBeforeDivesSeen) &&
    Boolean(summary.actThreeBossLockedBeforeRouteEventSeen) &&
    Boolean(summary.actThreeBossUnlockProof?.enabled) &&
    (summary.actThreeBossUnlockProof?.routeEventCount ?? 0) >= 1 &&
    Boolean(summary.actThreeBossCombatProof) &&
    summary.actThreeBossCombatProof?.enemyId === "drowned_star_heart" &&
    (summary.actThreeBossCombatProof?.routeEventCount ?? 0) >= 1 &&
    /boss-weak|player-breath|boss-shield-break/.test(`${summary.actThreeBossCombatProof?.routeEffects ?? ""} ${summary.actThreeBossCombatProof?.routeEffectText ?? ""}`) &&
    actThreeBossPhaseUnique >= 3 &&
    ["descent", "heart", "breach"].every((phaseId) => (summary.actThreeBossPhaseProof ?? []).some((entry) => entry.phaseId === phaseId)) &&
    (summary.actThreeBossResolvedIds?.length ?? 0) > 0 &&
    Boolean(summary.actThreeBossRewardProof) &&
    Boolean(summary.actThreeBossAftermathSeen);
  const expectedActFourProofs = [
    { enemyId: "comet_cartographer", ruleId: "meteor-countdown", text: /Метеорный отсчет|Горение|щит/i },
    { enemyId: "perihelion_dancer", ruleId: "tailwind-burn", text: /Попутный жар|Горение|Фокус|энерг/i }
  ].slice(0, requiredActFourNodes);
  const actFourLiveProof = expectedActFourProofs.every((expected) =>
    (summary.actFourCombatProof ?? []).some(
      (entry) =>
        entry.enemyId === expected.enemyId &&
        entry.ruleId === expected.ruleId &&
        (entry.startingShield ?? 0) >= 5 &&
        (entry.startingEnergy ?? 0) >= 1 &&
        expected.text.test(`${entry.text ?? ""} ${entry.combatLogText ?? ""}`)
    )
  );
  const actFourRuleDeltaProven =
    actFourRuleDeltaUnique >= Math.min(2, requiredActFourNodes) &&
    expectedActFourProofs.every((expected) =>
      (summary.actFourRuleDeltaProof ?? []).some(
        (entry) =>
          entry.ruleId === expected.ruleId &&
          entry.ruleLogSeen &&
          (
            (entry.before?.turn ?? 0) !== (entry.after?.turn ?? 0) ||
            (entry.before?.enemyHp?.current ?? 0) !== (entry.after?.enemyHp?.current ?? 0) ||
            (entry.before?.enemyShield ?? 0) !== (entry.after?.enemyShield ?? 0) ||
            (entry.before?.enemyBurn ?? 0) !== (entry.after?.enemyBurn ?? 0) ||
            (entry.before?.focus ?? 0) !== (entry.after?.focus ?? 0)
          )
      )
    );
  const actFourProven =
    sourceProbe.hasActFourFirstLocation &&
    actThreeFinaleProven &&
    Boolean(summary.actFourGateAfterActThreeProof?.panelUnlocked) &&
    !summary.actFourUnlockedBeforeActThreeBossSeen &&
    !summary.actFourUnlockedBeforePreviousNodeSeen &&
    (summary.actFourGateAfterActThreeProof?.nodeCount ?? 0) >= requiredActFourNodes &&
    actFourNodesSeen >= requiredActFourNodes &&
    actFourNodesStarted >= requiredActFourNodes &&
    actFourNodesResolved >= requiredActFourNodes &&
    actFourCombatNodesSeen >= requiredActFourNodes &&
    actFourCombatRulesSeen >= Math.min(2, requiredActFourNodes) &&
    actFourLiveProof &&
    (summary.actFourCardsPlayed ?? 0) >= requiredActFourNodes * 2 &&
    (summary.actFourTurnsEnded ?? 0) >= requiredActFourNodes &&
    actFourRuleDeltaProven &&
    actFourRewardProofUnique >= requiredActFourNodes &&
    actFourAftermathSeen >= requiredActFourNodes;
  const actFourFinaleProven =
    sourceProbe.hasActFourRegionFinale &&
    actFourProven &&
    Boolean(summary.actFourBossLockedBeforeNodesSeen) &&
    Boolean(summary.actFourBossUnlockProof?.enabled) &&
    (summary.actFourBossUnlockProof?.completedNodes ?? 0) >= requiredActFourNodes &&
    Boolean(summary.actFourBossCombatProof) &&
    summary.actFourBossCombatProof?.enemyId === "comet_sister_finale" &&
    (summary.actFourBossCombatProof?.startingShield ?? 0) >= 12 &&
    (summary.actFourBossCombatProof?.startingBurn ?? 0) >= 2 &&
    actFourBossPhaseUnique >= 3 &&
    ["approach", "perihelion", "impact"].every((phaseId) => (summary.actFourBossPhaseProof ?? []).some((entry) => entry.phaseId === phaseId)) &&
    (summary.actFourBossResolvedIds?.length ?? 0) > 0 &&
    Boolean(summary.actFourBossRewardProof) &&
    Boolean(summary.actFourBossAftermathSeen);
  const guidedCoachProven = sourceProbe.hasGuidedCoach && (summary.guidedCoachSeen ?? 0) > 0;
  const visualNovelProven =
    sourceProbe.hasVisualNovelPresentation &&
    (summary.visualNovelScenesSeen?.length ?? 0) > 0 &&
    (summary.visualNovelScenesCompleted ?? 0) > 0;
  const economyPlannerProven = sourceProbe.hasEconomyPlanner && (summary.economyPlannerSeen ?? 0) > 0;
  const supportValueProven = sourceProbe.hasSupportValueProof && (summary.supportValueProofSeen ?? 0) > 0;
  const operationMasteryProven =
    sourceProbe.hasOperationMastery &&
    (summary.operationPanelSeen ?? 0) > 0 &&
    (summary.endgameOperationsSeenIds?.length ?? 0) > 0 &&
    Boolean(summary.endgameOperationUnlockProof) &&
    summary.endgameOperationUnlockProof?.gate === "actFourBoss" &&
    (summary.operationRunsStarted ?? 0) > 0 &&
    Boolean(summary.operationPayoffProof?.endgame) &&
    summary.operationPayoffProof?.gate === "actFourBoss" &&
    (summary.operationPayoffProof?.rank ?? 0) >= 1 &&
    (summary.endgameOperationResolvedIds?.length ?? 0) > 0;
  const summonProven =
    sourceProbe.hasSummonRevealFlow &&
    sourceProbe.hasSummonRevealAnimations &&
    sourceProbe.hasSummonChamberAsset &&
    (summary.summonPanelsSeen ?? 0) > 0 &&
    Boolean(summary.summonRatesSeenBeforeRoll) &&
    (summary.summonRollsStarted ?? 0) > 0 &&
    Boolean(summary.summonResultProof?.hasArt) &&
    (summary.summonResultProof?.resultCount ?? 0) >= Math.max(1, summary.summonResultsRequired ?? 1) &&
    (summary.summonResultProof?.ledgerCount ?? 0) >= (summary.summonResultProof?.resultCount ?? 1) &&
    Boolean(summary.summonHistorySeen) &&
    Boolean(summary.summonResourceDeltaProof) &&
    ((summary.summonResourceDeltaProof?.ticketsSpent ?? 0) + (summary.summonResourceDeltaProof?.crystalsSpent ?? 0)) > 0 &&
    Boolean(summary.summonPityDeltaProof?.changed) &&
    (summary.summonAnimationNamesSeen?.length ?? 0) > 0;
  const coreProven =
    verdict.passed &&
    storySignals >= 6 &&
    actTwoProven &&
    actThreeFinaleProven &&
    actFourFinaleProven &&
    guidedCoachProven &&
    economyPlannerProven &&
    summonProven &&
    supportValueProven &&
    operationMasteryProven &&
    noViewportBlocker &&
    noMissingCardArt &&
    sourceProbe.hasRewardAnimations &&
    sourceProbe.hasRouteAndPhaseAnimations &&
    sourceProbe.hasActThreeAnimations &&
    sourceProbe.hasActFourAnimations &&
    sourceProbe.hasCometEdgeAsset &&
    observedReward &&
    !observedLoss;

  const scores = [
    criterion(
      "Визуал и gacha appeal",
      clamp(
        4 +
          (noMissingCardArt ? 1 : 0) +
          (sourceProbe.hasRewardAnimations && sourceProbe.hasRouteAndPhaseAnimations ? 1 : 0) +
          (sourceProbe.hasActThreeAnimations ? 1 : 0) +
          (sourceProbe.hasActFourAnimations ? 1 : 0) +
          (sourceProbe.hasCometEdgeAsset ? 1 : 0) +
          (storySignals >= 5 ? 1 : 0) +
          (sourceProbe.hasSignatureCardArtSet ? 1 : 0) +
          (summonProven ? 1 : 0),
        1,
        10
      ),
      noMissingCardArt
        ? [
            "Карты получили видимый art-slot в бою/наградах/колоде.",
            sourceProbe.hasSignatureCardArtSet ? `Найдено ${sourceProbe.signatureCardArtCount} отдельных signature-card art файлов.` : "",
            sourceProbe.hasCometEdgeAsset ? "Найден отдельный Comet Edge background asset." : "",
            summonProven ? `Бот доказал summon reveal: result=${summary.summonResultProof?.resultCount}, ledger=${summary.summonResultProof?.ledgerCount}, animations=${summary.summonAnimationNamesSeen?.join(", ")}.` : ""
          ]
        : ["Карты все еще не доказали наличие арта в пользовательском бою."],
      sourceProbe.hasSignatureCardArtSet && summonProven
        ? []
        : ["Gacha appeal нельзя ставить высоко без user-mode призыва: rates до траты, roll click, крупный reveal, полный ledger, art, history/resource/pity delta и активные summon-анимации."]
    ),
    criterion(
      "Анимации и feedback",
      clamp(
        2 +
          (sourceProbe.hasRewardAnimations ? 3 : 0) +
          (sourceProbe.hasRouteAndPhaseAnimations ? 1 : 0) +
          (sourceProbe.hasActThreeAnimations ? 1 : 0) +
          (sourceProbe.hasActFourAnimations ? 1 : 0) +
          (observedAnimations ? 1 : 0) +
          (observedCombatAndRewardAnimations ? 1 : 0) +
          (sourceProbe.hasVictoryRewardStage && observedVictoryRewardStage ? 1 : 0) +
          (sourceProbe.hasSummonRevealAnimations && (summary.summonAnimationNamesSeen?.length ?? 0) > 0 ? 1 : 0),
        1,
        9
      ),
      sourceProbe.hasRewardAnimations
        ? [
            "В коде есть анимации карт, удара, фазы и наград.",
            sourceProbe.hasActFourAnimations ? "Act IV добавил отдельные comet/flare/current animations." : "",
            observedVictoryRewardStage ? "Бот увидел victory reward stage animations в реальном reward-состоянии." : "",
            summonProven ? "Бот увидел активные summon reveal animations в реальном пользовательском призыве." : ""
          ]
        : [],
      observedVictoryRewardStage && summonProven
        ? []
        : ["Нужно поймать активные победные и summon-анимации ботом во время получения награды/призыва, не только видеть keyframes в CSS."]
    ),
    criterion(
      "Сюжетная ясность",
      clamp(storySignals >= 6 && actFourFinaleProven ? 9 : storySignals >= 6 && actThreeFinaleProven ? 8 : storySignals >= 5 && actTwoProven && actThreeProven ? 7 : storySignals >= 5 && actTwoProven ? 6 : storySignals >= 4 ? 5 : storySignals >= 3 ? 4 : 2, 1, 9),
      [
        `Найдено ${storySignals}/7 базовых сюжетных сигналов в пользовательском тексте.`,
        visualNovelProven ? `Бот прошел ${summary.visualNovelScenesCompleted} VN-сцен; scenes=${summary.visualNovelScenesSeen.join(", ")}.` : "",
        actTwoProven ? `Бот дошел до Act II и закрыл ${actTwoResolvedUnique}/${requiredActTwoContracts} разных контрактов.` : "",
        routeEventsProven ? `Бот доказал ${routeEventsResolvedUnique}/${routeEventsRequired} route events между станциями и перед Арбитром.` : "",
        actTwoStorySceneProven ? `Бот видел briefing/aftermath сцены для ${briefingUnique}/${aftermathUnique} контрактов.` : "",
        actTwoMiniBossProven ? "Бот доказал Act II финал: locked mini-boss, unlock после контрактов/route events, фазы, отдельный бой, reward и aftermath." : "",
        actThreeProven ? `Бот доказал Act III mini-location: ${requiredActThreeDives} dive, route gate, pressure/oxygen/focus rules, live fights, rewards и aftermath.` : "",
        actThreeFinaleProven ? `Бот доказал финал Act III: Lower Dome route event, persistent ledger, drowned_star_heart, phases=${actThreeBossPhaseUnique}/3, reward и aftermath.` : "",
        actFourFinaleProven ? `Бот доказал Act IV: Кометный край, ${actFourNodesResolved}/${requiredActFourNodes} маршрута, comet_sister_finale phases=${actFourBossPhaseUnique}/3, reward и aftermath с ответом про Элиана.` : ""
      ],
      storySignals >= 6 && actFourFinaleProven ? [] : ["Сюжет нельзя оценивать высоко без user-mode доказанного Act IV: Кометный край должен явно отвечать, кто такая Пустая Звезда до легенды, зачем команда идет дальше, и почему Элиан меняет цель сезона."]
    ),
    criterion(
      "Обучение и первое понимание",
      clamp(tutorialSignals >= 5 && economySignals >= 4 ? 7 + (guidedCoachProven ? 1 : 0) : tutorialSignals >= 4 ? 5 : 3, 1, 8),
      [
        `Найдено ${tutorialSignals} обучающих сигналов и ${economySignals}/4 валютных сигналов.`,
        visualNovelProven ? "Бот прошел стартовую/предбоевую VN-подачу через доступные controls, не кликая под overlay." : "",
        guidedCoachProven ? "Бот видел пошагового куратора в пользовательском режиме." : ""
      ],
      tutorialSignals >= 5 && economySignals >= 4 && guidedCoachProven
        ? []
        : ["Обучение должно вести через первый бой, показывать текущий следующий шаг и объяснять валюты до открытия баннера."]
    ),
    criterion(
      "Геймплей, темп и проходимость",
      Math.min(hardPlayabilityCap, clamp(3 + (noViewportBlocker ? 2 : 0) + (observedReward ? 1 : 0) + (!observedLoss ? 1 : 0) + (actTwoProven ? 1 : 0) + (actThreeFinaleProven ? 1 : 0) + (actFourFinaleProven ? 1 : 0) + (summonProven ? 1 : 0), 1, 10)),
      [
        `Бот: actions=${summary.actions}, battlesStarted=${summary.battlesStarted}, rewardsClaimed=${summary.rewardsClaimed}.`,
        `campaignCompletionSeen=${Boolean(summary.campaignCompletionSeen)}, actTwoContractsStarted=${actTwoStartedUnique}/${requiredActTwoContracts}, actTwoContractsResolved=${actTwoResolvedUnique}/${requiredActTwoContracts}, actTwoCombatScreens=${actTwoCombatUnique}/${requiredActTwoContracts}.`,
        prepEffectsProven ? `Prep choices selected=${prepSelectedUnique}, combatProof=${prepCombatUnique}, rewardProof=${prepRewardUnique}.` : "",
        routeEventsProven ? `Route events resolved=${routeEventsResolvedUnique}/${routeEventsRequired}, persistence=${routeEventsPersistentUnique}, next-station combat proof=${routeEventCombatUnique}.` : "",
        bossPhaseProven ? `Mini-boss phases observed=${miniBossPhaseUnique}/3.` : "",
        actTwoMiniBossProven ? `Mini-boss proof: boss=${miniBossProof?.bossId}, prepLedger=${miniBossProof?.prepLedgerCount}, routeEvents=${miniBossProof?.routeEventCount}, resolved=${summary.actTwoMiniBossResolvedIds?.length ?? 0}.` : "",
        summonProven ? `Summon proof: rolls=${summary.summonRollsStarted}, result=${summary.summonResultProof?.resultCount}, ledger=${summary.summonResultProof?.ledgerCount}.` : "",
        actThreeProven ? `Act III proof: nodesStarted=${actThreeNodesStarted}, combat=${actThreeCombatNodesSeen}, rules=${actThreeCombatRulesSeen}, cards=${summary.actThreeCardsPlayed}, turns=${summary.actThreeTurnsEnded}, ruleDelta=${summary.actThreeRuleDeltaProof?.length ?? 0}.` : "",
        actThreeFinaleProven ? `Act III finale proof: routeEvents=${actThreeRouteEventsResolvedUnique}, boss=${summary.actThreeBossCombatProof?.enemyId}, phases=${actThreeBossPhaseUnique}/3, bossCards=${summary.actThreeBossCardsPlayed}, reward=${Boolean(summary.actThreeBossRewardProof)}.` : "",
        actFourProven ? `Act IV proof: nodesStarted=${actFourNodesStarted}, combat=${actFourCombatNodesSeen}, rules=${actFourCombatRulesSeen}, cards=${summary.actFourCardsPlayed}, turns=${summary.actFourTurnsEnded}, ruleDelta=${summary.actFourRuleDeltaProof?.length ?? 0}.` : "",
        actFourFinaleProven ? `Act IV finale proof: boss=${summary.actFourBossCombatProof?.enemyId}, phases=${actFourBossPhaseUnique}/3, bossCards=${summary.actFourBossCardsPlayed}, reward=${Boolean(summary.actFourBossRewardProof)}.` : "",
        operationMasteryProven ? `Post-Act-IV operation proof: started=${summary.operationRunsStarted}, payoff=${summary.operationPayoffProof?.id}, rank=${summary.operationPayoffProof?.rank}, endgame=${summary.operationPayoffProof?.endgame}.` : ""
      ],
      verdict.blockers.length > 0 ? verdict.blockers : observedReward && actTwoProven && actThreeFinaleProven && actFourFinaleProven && summonProven && operationMasteryProven ? [] : [`Бот должен стабильно видеть победы/награды, закрыть ${requiredActTwoContracts} Act II контрактов, ${requiredActThreeDives} Act III dives, ${requiredActFourNodes} Act IV routes, Act III/IV final bosses, summon-flow и post-Act-IV endgame-операцию без retries.`]
    ),
    criterion(
      "Карты: доступность, читаемость, изображения",
      Math.min(hardPlayabilityCap, clamp(2 + (noViewportBlocker ? 2 : 0) + (noMissingCardArt ? 3 : 0) + (sourceProbe.hasSignatureCardArtSet ? 1 : 0), 1, 8)),
      [
        `minVisibleHandCards=${summary.minVisibleHandCards}, maxHandCards=${summary.maxHandCards}, cardArtMissingSnapshots=${summary.cardArtMissingSnapshots}.`,
        sourceProbe.hasSignatureCardArtSet ? `Signature card art files=${sourceProbe.signatureCardArtCount}.` : ""
      ],
      noViewportBlocker && noMissingCardArt && sourceProbe.hasSignatureCardArtSet
        ? []
        : ["Все карты руки должны быть видимы, кликабельны и иметь картинку в DOM; signature-карты должны иметь отдельный art."]
    ),
    criterion(
      "Экономика понятна",
      clamp(economySignals >= 4 && sourceProbe.hasCurrencyGuide ? 7 + (economyPlannerProven ? 1 : 0) : economySignals >= 3 ? 5 : 3, 1, 8),
      [
        `Найдено ${economySignals}/4 валют: стеллы, кристаллы, билеты, сигилы.`,
        economyPlannerProven ? "Бот видел план валют с текущими ресурсами и действиями." : "",
        summonProven ? `Бот доказал трату ресурсов и pity/history delta в призыве: ticketsSpent=${summary.summonResourceDeltaProof?.ticketsSpent}, crystalsSpent=${summary.summonResourceDeltaProof?.crystalsSpent}.` : "",
        operationMasteryProven ? `Бот доказал повторяемый заработок после Act IV: operation=${summary.operationPayoffProof?.id}, rank=${summary.operationPayoffProof?.rank}.` : ""
      ],
      economySignals >= 4 && economyPlannerProven && summonProven && operationMasteryProven
        ? []
        : ["Нужно объяснить назначение каждой валюты до момента траты, показать конкретные действия с текущим балансом, доказать summon resource/history/pity delta и post-Act-IV источник повторяемого заработка ботом."]
    ),
    criterion(
      "Объем контента",
      clamp(contentSignals >= 5 && actFourFinaleProven && operationMasteryProven ? 9 : contentSignals >= 5 && actFourFinaleProven ? 8 : contentSignals >= 4 && actThreeFinaleProven ? 8 : contentSignals >= 3 && actTwoProven && actThreeProven ? 7 : contentSignals >= 3 && actTwoProven ? 6 : contentSignals >= 2 ? 5 : 3, 1, 9),
      [
        `Найдено ${contentSignals} сигналов, что 10 узлов - первый акт, а не вся игра.`,
        sourceProbe.hasActTwoContracts ? `В данных есть ${sourceProbe.actTwoContractCount} Act II контракта; бот видел ${actTwoCombatUnique} live Act II боев, ${actTwoRulesUnique} правил и ${prepSelectedUnique} prep choices.` : "",
        routeEventsProven ? `Route events=${routeEventsResolvedUnique}/${routeEventsRequired}, route-event combat proof=${routeEventCombatUnique}.` : "",
        actTwoMiniBossProven ? `Persistent ledger=${persistentPrepUnique}, route consequence types=${routeConsequenceUnique}, mini-boss phases=${miniBossPhaseUnique}, reward/aftermath proven.` : "",
        actThreeProven ? `Act III mini-location proven: source nodes=${sourceProbe.actThreeDiveCount}, bot nodes=${actThreeNodesResolved}, rules=${actThreeCombatRulesSeen}, aftermath=${actThreeAftermathSeen}.` : "",
        actThreeFinaleProven ? `Act III finale proven: Lower Dome route event, boss phases=${actThreeBossPhaseUnique}, reward/aftermath proven.` : "",
        actFourFinaleProven ? `Act IV region proven: source nodes=${sourceProbe.actFourNodeCount}, bot nodes=${actFourNodesResolved}, rules=${actFourCombatRulesSeen}, boss phases=${actFourBossPhaseUnique}, reward/aftermath proven.` : "",
        operationMasteryProven ? `Endgame operations proven: seen=${summary.endgameOperationsSeenIds?.length ?? 0}, resolved=${summary.endgameOperationResolvedIds?.length ?? 0}, payoff rank=${summary.operationPayoffProof?.rank}.` : ""
      ],
      contentSignals >= 5 && actFourFinaleProven && operationMasteryProven ? [] : [`Покажи будущие локации, явно подпиши, что Сады памяти/10 узлов - первый акт, и докажи ботом ${requiredActTwoContracts} Act II контрактов, Act III финал, ${requiredActFourNodes} playable Act IV routes, финального босса Кометного края и хотя бы одну endgame-операцию после финала.`]
    ),
    criterion(
      "Скачал бы F2P",
      Math.min(hardPlayabilityCap === 4 ? 5 : 9, clamp(4 + (verdict.passed ? 2 : 0) + (storySignals >= 6 ? 1 : 0) + (actFourFinaleProven ? 1 : 0) + (guidedCoachProven && economyPlannerProven && summonProven && operationMasteryProven ? 1 : 0), 1, 9)),
      [],
      verdict.passed && actFourFinaleProven && operationMasteryProven ? [] : ["F2P willingness не может быть высоким, пока бот видит playability-блокеры, не доказан Act IV финал или не доказан post-Act-IV loop."]
    ),
    criterion(
      "Купил бы за реальные деньги",
      coreProven ? 8 : Math.min(5, clamp(2 + (verdict.passed ? 1 : 0) + (storySignals >= 5 ? 1 : 0) + (sourceProbe.hasRewardAnimations ? 1 : 0), 1, 5)),
      [
        supportValueProven ? "Бот видел proof-панель: косметика, медиа, 0 боевой силы, preview-лимит." : "",
        operationMasteryProven ? `Бот доказал, что после финала есть повторяемая endgame-операция с mastery rank=${summary.operationPayoffProof?.rank}.` : ""
      ],
      coreProven ? [] : ["Деньги нельзя оценивать выше 5/10, пока core loop, сюжет, обучение, экономика, Act IV финал, post-Act-IV loop и support-value proof не проходят в пользовательском режиме."]
    )
  ];

  const passed = scores.every((entry) => entry.score >= 7) && verdict.passed && summonProven && actFourFinaleProven && operationMasteryProven;
  return {
    generatedAt: new Date().toISOString(),
    botDir,
    botVerdict: verdict,
    sourceProbe,
    scores,
    gate: {
      passed,
      minScore: Math.min(...scores.map((entry) => entry.score)),
      requiredMinScore: 7
    }
  };
}

function contractCoverageCount(value) {
  if (!Array.isArray(value)) {
    return 0;
  }
  return new Set(value.filter(Boolean)).size;
}

function criterion(name, score, evidence, fixes) {
  return {
    name,
    score,
    evidence: evidence.filter(Boolean),
    fixes: fixes.filter(Boolean)
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function renderMarkdown(report) {
  const rows = report.scores
    .map((entry) => `| ${entry.name} | ${entry.score}/10 | ${entry.fixes.length === 0 ? "Порог закрыт текущими доказательствами." : entry.fixes.join(" ")} |`)
    .join("\n");
  return `# User-Aligned Critic

Bot evidence: \`${report.botDir}\`

Gate: **${report.gate.passed ? "PASS" : "FAIL"}**. Minimum score: ${report.gate.minScore}/10.

| Criterion | Score | Required fixes |
|---|---:|---|
${rows}

## Bot Verdict

Passed: ${report.botVerdict.passed ? "yes" : "no"}

Blockers:
${report.botVerdict.blockers.length > 0 ? report.botVerdict.blockers.map((item) => `- ${item}`).join("\n") : "- none"}

Notes:
${report.botVerdict.notes.length > 0 ? report.botVerdict.notes.map((item) => `- ${item}`).join("\n") : "- none"}
`;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
