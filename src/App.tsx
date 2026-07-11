import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Archive,
  CalendarCheck,
  CheckCircle2,
  Gift,
  HeartPulse,
  Layers,
  RotateCcw,
  ScrollText,
  Settings,
  Shield,
  SlidersHorizontal,
  ShoppingBag,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  Wallet,
  X,
  Zap,
  type LucideIcon
} from "lucide-react";
import { Header } from "./components/Header";
import { CurrencyGuide } from "./components/CurrencyGuide";
import { Meter } from "./components/Meter";
import { SaveManagementPanel, SaveStatusBanner } from "./components/SaveManagement";
import { SettingsView } from "./components/SettingsView";
import { CombatPresentationOverlay, buildCombatPresentationEvents } from "./features/combat-presentation";
import { actFourBoss, actFourNodes } from "./data/actFour";
import { actThreeBoss, actThreeDives, actThreeRouteEvent } from "./data/actThree";
import { actTwoContracts, actTwoMiniBoss, actTwoPrepChoices, actTwoRouteEvents } from "./data/actTwo";
import { campaignNodes, cards, dailyLoginRewards, dailyQuestDefinitions, heroines, operationDefinitions, questDefinitions, seasonPassMilestones } from "./data/gameData";
import { campaignRoadmap, tutorialSteps, worldBriefing, type TutorialTabId } from "./data/onboarding";
import {
  ACT_THREE_FOCUS_ECHO_DAMAGE,
  ACT_THREE_FOCUS_THRESHOLD,
  ACT_THREE_OXYGEN_SHIELD,
  ACT_THREE_PRESSURE_DAMAGE,
  ACT_THREE_STARTING_SHIELD,
  applyActThreeAfterEndTurn,
  applyActThreeBossPhaseRules,
  createActThreeBossCombat,
  createActThreeDiveCombat,
  getActThreeReward,
  summarizeActThreeRouteEffects
} from "./game/actThreeCombat";
import {
  ACT_FOUR_BOSS_STARTING_BURN,
  ACT_FOUR_BOSS_STARTING_SHIELD,
  ACT_FOUR_METEOR_DAMAGE,
  ACT_FOUR_METEOR_SHIELD,
  ACT_FOUR_STARTING_ENERGY,
  ACT_FOUR_STARTING_SHIELD,
  ACT_FOUR_TAILWIND_BURN,
  ACT_FOUR_TAILWIND_FOCUS,
  applyActFourAfterEndTurn,
  applyActFourBossPhaseRules,
  createActFourBossCombat,
  createActFourCombat,
  getActFourReward
} from "./game/actFourCombat";
import {
  applyActTwoAfterEndTurn,
  applyActTwoMiniBossPhaseRules,
  applyActTwoStartOfTurn,
  createActTwoCombat,
  createActTwoMiniBossCombat,
  getActTwoReward,
  summarizeActTwoRouteConsequences,
  summarizeActTwoRouteEventEffects
} from "./game/actTwoCombat";
import { finishPlayerTurn, getCard, getCardCost, getEnemy, getIntent, playCard, resolveEnemyTurn } from "./game/combat";
import { summarizeCombatMoment, type CombatMoment } from "./game/combatPresentation";
import { applyTutorialBattleWin, applyTutorialEvent, getTutorialProgress, restoreTutorialSession, skipTutorial, type TutorialCtaTarget } from "./game/tutorial";
import { rollMany, ROLL_COST } from "./game/gacha";
import {
  addCardToDeck,
  awardCardToLibrary,
  awardReward,
  canClaimDailyLogin,
  canClaimDailyQuest,
  canClaimQuest,
  canClaimSeasonReward,
  canResolveActThreeRouteEvent,
  canStartActFourBoss,
  canStartActFourNode,
  canResolveActTwoRouteEvent,
  canStartActThreeBoss,
  canStartActThreeDive,
  canStartActTwoContract,
  canStartActTwoMiniBoss,
  claimDailyLogin,
  claimDailyQuest,
  claimQuest,
  claimSeasonReward,
  completeActTwoContract,
  completeActTwoMiniBoss,
  completeActTwoRouteEvent,
  completeActThreeBoss,
  completeActThreeDive,
  completeActFourBoss,
  completeActFourNode,
  completeOperation,
  currentDailyLoginReward,
  dailyQuestProgress,
  enableSeasonPremiumPreview,
  heroUpgradeCost,
  isOperationUnlocked,
  operationMasteryRank,
  operationReadiness,
  operationScore,
  operationUnlockLabel,
  questProgress,
  refreshDailyState,
  removeCardFromDeck,
  resolveActThreeRouteEvent as completeActThreeRouteEvent,
  rosterPower,
  seasonPassProgress,
  upgradeHero
} from "./game/progression";
import { backupAccountBeforeReset, clearResetBackup, importAccount, loadAccountWithStatus, loadResetBackup, resetAccount, saveAccount, type SaveAccountError, type SaveRecoveryMetadata } from "./game/save";
import { createAccountCombat } from "./game/rosterCombat";
import { useDialogFocus } from "./hooks/useDialogFocus";
import { setI18nLanguage, syncDocumentLanguage } from "./i18n/domTranslation";
import { ambientStars, floatingCards, floatingCardStyle, particleStyle } from "./ui/ambientEffects";
import { assetPath, cssAssetUrl } from "./ui/assets";
import { accentStyle, archetypeLabels, cardArtSrc, cardTypeLabels, formatIntent, formatReward, heroinePortraitSrc, metricLabel } from "./ui/viewHelpers";
import type {
  AccountState,
  ActThreeDive,
  ActThreeBossDefinition,
  ActThreeRouteEvent,
  ActFourBossDefinition,
  ActFourNode,
  ActTwoContract,
  ActTwoMiniBossDefinition,
  ActTwoPrepChoice,
  ActTwoRouteEvent,
  CampaignNode,
  CardDefinition,
  CombatState,
  OperationHistoryEntry,
  OperationDefinition,
  PullResult,
  RewardBundle,
  SeasonPassMilestone,
  SeasonRewardTrack,
  ShopProduct,
  AppLanguage,
  UserSettings
} from "./game/types";

const ArchiveView = lazy(() => import("./features/archive/ArchiveView"));
const CollectionView = lazy(() => import("./features/collection/CollectionView"));
const RatesModal = lazy(() => import("./features/summon/RatesModal"));
const ShopView = lazy(() => import("./features/shop/ShopView"));
const SummonView = lazy(() => import("./features/summon/SummonView"));
const NarrativeOverlay = lazy(() => import("./features/story/NarrativeOverlay"));

type TabId = TutorialTabId;
type BattleOrigin =
  | { kind: "campaign" }
  | { kind: "actTwo"; contractId: string; prepChoiceId: string }
  | { kind: "actTwoMiniBoss" }
  | { kind: "actThree"; diveId: string }
  | { kind: "actThreeBoss" }
  | { kind: "actFour"; nodeId: string }
  | { kind: "actFourBoss" };

interface PendingNarrativeScene {
  sceneId: string;
  launch: () => void;
}

const tabs: Array<{ id: TabId; labels: Record<AppLanguage, string>; icon: LucideIcon }> = [
  { id: "campaign", labels: { ru: "Кампания", en: "Campaign" }, icon: Swords },
  { id: "summon", labels: { ru: "Призыв", en: "Summon" }, icon: Sparkles },
  { id: "missions", labels: { ru: "Задания", en: "Missions" }, icon: Trophy },
  { id: "operations", labels: { ru: "Операции", en: "Operations" }, icon: SlidersHorizontal },
  { id: "season", labels: { ru: "Сезон", en: "Season" }, icon: ScrollText },
  { id: "collection", labels: { ru: "Коллекция", en: "Collection" }, icon: Layers },
  { id: "archive", labels: { ru: "Архив", en: "Archive" }, icon: Archive },
  { id: "shop", labels: { ru: "Магазин", en: "Shop" }, icon: ShoppingBag },
  { id: "settings", labels: { ru: "Настройки", en: "Settings" }, icon: Settings }
];

const menuCopy: Record<
  AppLanguage,
  {
    navAria: string;
    languageAria: string;
    languageTitle: string;
    reset: string;
    resetTitle: string;
  }
> = {
  ru: {
    navAria: "Основные разделы",
    languageAria: "Язык интерфейса",
    languageTitle: "Переключить язык",
    reset: "Сброс",
    resetTitle: "Сбросить сохранение"
  },
  en: {
    navAria: "Primary sections",
    languageAria: "Interface language",
    languageTitle: "Switch language",
    reset: "Reset",
    resetTitle: "Reset save"
  }
};

const languageOptions: AppLanguage[] = ["ru", "en"];

const rewardPool = [
  "thunder_sting",
  "sleepy_herbarium",
  "northern_watch",
  "small_satellite",
  "seven_strings",
  "ash_march",
  "comet_encore",
  "mist_seal",
  "golden_barrier"
];

// Production values are consumed by CSS chunks in dist/assets/, so their
// relative URLs step back before entering the runtime assets directory.
const stylesheetAssetBase = import.meta.env.PROD ? "../" : "./";
const appAssetVars = {
  "--asset-key-art": cssAssetUrl("assets/key-art.png", stylesheetAssetBase),
  "--asset-portrait-pattern": cssAssetUrl("assets/portrait-pattern.png", stylesheetAssetBase),
  "--asset-codex-key-art": cssAssetUrl("assets/generated/starlit-covenant-key-art-codex.png", stylesheetAssetBase),
  "--asset-codex-enemy-sheet": cssAssetUrl("assets/generated/starlit-covenant-enemy-sheet-codex.png", stylesheetAssetBase),
  "--asset-summon-chamber": cssAssetUrl("assets/generated/starlit-covenant-summon-chamber-codex.png", stylesheetAssetBase),
  "--asset-comet-edge": cssAssetUrl("assets/generated/starlit-covenant-comet-edge-codex.png", stylesheetAssetBase),
  "--asset-heroine-iris": cssAssetUrl("assets/heroines/iris.png", stylesheetAssetBase),
  "--asset-heroine-mira": cssAssetUrl("assets/heroines/mira.png", stylesheetAssetBase),
  "--asset-enemy-void-queen": cssAssetUrl("assets/enemies/void_queen.png", stylesheetAssetBase)
} as CSSProperties;

function App() {
  const [initialLoad] = useState(() => loadAccountWithStatus());
  const [account, setAccount] = useState<AccountState>(() => restoreTutorialSession(refreshDailyState(initialLoad.account)));
  setI18nLanguage(account.settings.language);
  useAmbientMusic(account.settings.musicVolume);
  const [activeTab, setActiveTab] = useState<TabId>("campaign");
  const [battle, setBattle] = useState<CombatState | null>(null);
  const [battleOrigin, setBattleOrigin] = useState<BattleOrigin | null>(null);
  const [pendingActTwoContractId, setPendingActTwoContractId] = useState<string | null>(null);
  const [recentActTwoResult, setRecentActTwoResult] = useState<{ contractId: string; prepChoiceId: string } | null>(null);
  const [recentActTwoMiniBossResult, setRecentActTwoMiniBossResult] = useState(false);
  const [recentActThreeDiveResult, setRecentActThreeDiveResult] = useState<string | null>(null);
  const [recentActThreeBossResult, setRecentActThreeBossResult] = useState(false);
  const [recentActFourNodeResult, setRecentActFourNodeResult] = useState<string | null>(null);
  const [recentActFourBossResult, setRecentActFourBossResult] = useState(false);
  const [combatMoment, setCombatMoment] = useState<CombatMoment | null>(null);
  const [lastPulls, setLastPulls] = useState<PullResult[]>([]);
  const [summonRevealId, setSummonRevealId] = useState(0);
  const [showRates, setShowRates] = useState(false);
  const [showIntroScene, setShowIntroScene] = useState(
    () => !account.seenStoryScenes.includes("intro") && !account.tutorialCompleted && account.tutorialStep === 0
  );
  const [showFinaleScene, setShowFinaleScene] = useState(
    () => account.actFourBossDefeated && !account.seenStoryScenes.includes("finale")
  );
  const [pendingNarrativeScene, setPendingNarrativeScene] = useState<PendingNarrativeScene | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetUndoAccount, setResetUndoAccount] = useState<AccountState | null>(() => loadResetBackup()?.account ?? null);
  const [saveError, setSaveError] = useState<SaveAccountError | null>(null);
  const [recoveryNotice, setRecoveryNotice] = useState<SaveRecoveryMetadata | null>(() =>
    initialLoad.status === "fresh" || initialLoad.status === "loaded" ? null : initialLoad.recovery
  );
  const [saveWriteBlocked, setSaveWriteBlocked] = useState(() =>
    initialLoad.recovery.reason === "invalid-json" ||
    initialLoad.recovery.reason === "invalid-shape" ||
    initialLoad.recovery.reason === "unsupported-version"
  );

  useEffect(() => {
    if (saveWriteBlocked) {
      return;
    }
    const result = saveAccount(account);
    setSaveError(result.ok ? null : result.error);
  }, [account, saveWriteBlocked]);

  useEffect(() => {
    syncDocumentLanguage(account.settings.language);
  }, [account.settings.language]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pendingActTwoContractId, recentActTwoResult?.contractId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAccount((previous) => refreshDailyState(previous));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const currentNode = campaignNodes[Math.min(account.campaignIndex, campaignNodes.length - 1)];
  const currentEnemy = currentNode.enemyId ? getEnemy(currentNode.enemyId) : null;
  const activeActTwoContract =
    battleOrigin?.kind === "actTwo"
      ? actTwoContracts.find((contract) => contract.id === battleOrigin.contractId) ?? null
      : null;
  const activeActTwoPrepChoice =
    battleOrigin?.kind === "actTwo"
      ? actTwoPrepChoices.find((choice) => choice.id === battleOrigin.prepChoiceId) ?? actTwoPrepChoices[0]
      : null;
  const activeActTwoMiniBoss = battleOrigin?.kind === "actTwoMiniBoss" ? actTwoMiniBoss : null;
  const activeActThreeDive =
    battleOrigin?.kind === "actThree"
      ? actThreeDives.find((dive) => dive.id === battleOrigin.diveId) ?? null
      : null;
  const activeActThreeBoss = battleOrigin?.kind === "actThreeBoss" ? actThreeBoss : null;
  const activeActFourNode =
    battleOrigin?.kind === "actFour"
      ? actFourNodes.find((node) => node.id === battleOrigin.nodeId) ?? null
      : null;
  const activeActFourBoss = battleOrigin?.kind === "actFourBoss" ? actFourBoss : null;
  const pendingActTwoContract = pendingActTwoContractId ? actTwoContracts.find((contract) => contract.id === pendingActTwoContractId) ?? null : null;
  const recentActTwoContract = recentActTwoResult ? actTwoContracts.find((contract) => contract.id === recentActTwoResult.contractId) ?? null : null;
  const recentActTwoPrepChoice = recentActTwoResult ? actTwoPrepChoices.find((choice) => choice.id === recentActTwoResult.prepChoiceId) ?? null : null;
  const actTwoRouteConsequences = summarizeActTwoRouteConsequences(account.actTwoPrepLedger);
  const actTwoRouteEventEffects = summarizeActTwoRouteEventEffects(account.actTwoRouteEventLedger);
  const pendingActTwoRouteEvent =
    actTwoRouteEvents.find((event) => canResolveActTwoRouteEvent(account, event)) ?? null;
  const actTwoMiniBossUnlocked = canStartActTwoMiniBoss(account, actTwoMiniBoss, actTwoRouteEvents.length);
  const recentActThreeDive = recentActThreeDiveResult
    ? actThreeDives.find((dive) => dive.id === recentActThreeDiveResult) ?? null
    : null;
  const pendingActThreeRouteEvent = canResolveActThreeRouteEvent(account, actThreeRouteEvent) ? actThreeRouteEvent : null;
  const actThreeRouteEffects = summarizeActThreeRouteEffects(account, actThreeRouteEvent.id);
  const actThreeBossUnlocked = canStartActThreeBoss(account, actThreeBoss);
  const recentActFourNode = recentActFourNodeResult
    ? actFourNodes.find((node) => node.id === recentActFourNodeResult) ?? null
    : null;
  const actFourBossUnlocked = canStartActFourBoss(account, actFourBoss);
  const ownedCount = Object.keys(account.collection).length;
  const deckSize = account.deck.reduce((sum, entry) => sum + entry.count, 0);

  function completeTutorial() {
    setAccount((previous) => skipTutorial(previous));
  }

  function finishIntroScene() {
    setShowIntroScene(false);
    setAccount((previous) => applyTutorialEvent({
      ...previous,
      seenStoryScenes: previous.seenStoryScenes.includes("intro")
        ? previous.seenStoryScenes
        : [...previous.seenStoryScenes, "intro"]
    }, { type: "story-completed", sceneId: "intro" }));
  }

  function finishFinaleScene() {
    setShowFinaleScene(false);
    setAccount((previous) => previous.seenStoryScenes.includes("finale")
      ? previous
      : { ...previous, seenStoryScenes: [...previous.seenStoryScenes, "finale"] });
  }

  function queuePreBattleScene(sceneId: string, launch: () => void) {
    setPendingNarrativeScene({ sceneId, launch });
  }

  function finishPreBattleScene() {
    const pending = pendingNarrativeScene;
    if (!pending) {
      return;
    }
    setPendingNarrativeScene(null);
    pending.launch();
  }

  function handleTabChange(tab: TabId) {
    setActiveTab(tab);
    setAccount((previous) => applyTutorialEvent(previous, { type: "tab-opened", tab }));
    playSfx(account.settings, "tap");
  }

  function handleTutorialCta(tab: TabId, target: TutorialCtaTarget) {
    handleTabChange(tab);
    const focusTarget = () => {
      const element = document.querySelector<HTMLElement>(`[data-tutorial-target="${target}"]`);
      element?.scrollIntoView?.({ behavior: account.settings.reducedMotion ? "auto" : "smooth", block: "center" });
      element?.focus?.({ preventScroll: true });
    };
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(focusTarget);
    } else {
      focusTarget();
    }
  }

  function startBattle() {
    if (!currentEnemy) {
      return;
    }
    queuePreBattleScene(currentNode.id, launchCampaignBattle);
  }

  function launchCampaignBattle() {
    if (!currentEnemy) {
      return;
    }
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "campaign" });
    setBattle(createAccountCombat(currentEnemy.id, account, account.campaignIndex + 1));
    setAccount((previous) => applyTutorialEvent(previous, { type: "battle-started", origin: "campaign" }));
  }

  function startActTwoContract(contractId: string) {
    const contract = actTwoContracts.find((entry) => entry.id === contractId);
    if (!contract || !canStartActTwoContract(account, contract, actTwoRouteEvents)) {
      return;
    }
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setPendingActTwoContractId(contract.id);
  }

  function beginActTwoContract(contractId: string, prepChoiceId: string) {
    const contract = actTwoContracts.find((entry) => entry.id === contractId);
    const prepChoice = actTwoPrepChoices.find((choice) => choice.id === prepChoiceId);
    if (!contract || !prepChoice || !canStartActTwoContract(account, contract, actTwoRouteEvents)) {
      return;
    }
    queuePreBattleScene(contract.id, () => launchActTwoContract(contract, prepChoice));
  }

  function launchActTwoContract(contract: ActTwoContract, prepChoice: ActTwoPrepChoice) {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setPendingActTwoContractId(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actTwo", contractId: contract.id, prepChoiceId: prepChoice.id });
    setBattle(createActTwoCombat(contract, account, prepChoice));
  }

  function startActTwoMiniBoss() {
    if (!canStartActTwoMiniBoss(account, actTwoMiniBoss, actTwoRouteEvents.length)) {
      return;
    }
    queuePreBattleScene(actTwoMiniBoss.id, launchActTwoMiniBoss);
  }

  function launchActTwoMiniBoss() {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actTwoMiniBoss" });
    setBattle(createActTwoMiniBossCombat(actTwoMiniBoss, account));
  }

  function startActThreeDive(diveId: string) {
    const dive = actThreeDives.find((entry) => entry.id === diveId);
    if (!dive || !canStartActThreeDive(account, dive)) {
      return;
    }
    queuePreBattleScene(dive.id, () => launchActThreeDive(dive));
  }

  function launchActThreeDive(dive: ActThreeDive) {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actThree", diveId: dive.id });
    setBattle(createActThreeDiveCombat(dive, account));
  }

  function resolveActThreeRouteEvent(eventId: string, choiceId: string) {
    const event = eventId === actThreeRouteEvent.id ? actThreeRouteEvent : null;
    const choice = event?.choices.find((entry) => entry.id === choiceId);
    if (!event || !choice || !canResolveActThreeRouteEvent(account, event)) {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => completeActThreeRouteEvent(previous, event, choice));
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
  }

  function startActThreeBoss() {
    if (!canStartActThreeBoss(account, actThreeBoss)) {
      return;
    }
    queuePreBattleScene(actThreeBoss.id, launchActThreeBoss);
  }

  function launchActThreeBoss() {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actThreeBoss" });
    setBattle(createActThreeBossCombat(actThreeBoss, account));
  }

  function startActFourNode(nodeId: string) {
    const node = actFourNodes.find((entry) => entry.id === nodeId);
    if (!node || !canStartActFourNode(account, node)) {
      return;
    }
    queuePreBattleScene(node.id, () => launchActFourNode(node));
  }

  function launchActFourNode(node: ActFourNode) {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actFour", nodeId: node.id });
    setBattle(createActFourCombat(node, account));
  }

  function startActFourBoss() {
    if (!canStartActFourBoss(account, actFourBoss)) {
      return;
    }
    queuePreBattleScene(actFourBoss.id, launchActFourBoss);
  }

  function launchActFourBoss() {
    playSfx(account.settings, "start");
    setCombatMoment(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setBattleOrigin({ kind: "actFourBoss" });
    setBattle(createActFourBossCombat(actFourBoss, account));
  }

  function resolveActTwoRouteEvent(eventId: string, choiceId: string) {
    const event = actTwoRouteEvents.find((entry) => entry.id === eventId);
    const choice = event?.choices.find((entry) => entry.id === choiceId);
    if (!event || !choice || !canResolveActTwoRouteEvent(account, event)) {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => completeActTwoRouteEvent(previous, event, choice));
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
  }

  function handlePlayCard(instanceId: string) {
    if (!battle) {
      return;
    }
    const combatCard = battle.hand.find((card) => card.instanceId === instanceId);
    const cardDefinition = combatCard ? getCard(combatCard.cardId) : null;
    const playedBattle = playCard(battle, instanceId);
    const actTwoPhasedBattle = activeActTwoMiniBoss ? applyActTwoMiniBossPhaseRules(activeActTwoMiniBoss, battle, playedBattle) : playedBattle;
    const actThreePhasedBattle = activeActThreeBoss ? applyActThreeBossPhaseRules(activeActThreeBoss, battle, actTwoPhasedBattle) : actTwoPhasedBattle;
    const nextBattle = activeActFourBoss ? applyActFourBossPhaseRules(activeActFourBoss, battle, actThreePhasedBattle) : actThreePhasedBattle;
    const cardWasPlayed = !playedBattle.hand.some((card) => card.instanceId === instanceId);
    if (cardWasPlayed) {
      const nextMoment = summarizeCombatMoment(battle, nextBattle, instanceId, combatMoment?.chain ?? []);
      playSfx(account.settings, "card");
      setCombatMoment(nextMoment);
      setAccount((previous) => {
        const counted = {
          ...previous,
          stats: {
            ...previous.stats,
            cardsPlayed: previous.stats.cardsPlayed + 1
          }
        };
        const afterCard = cardDefinition
          ? applyTutorialEvent(counted, {
              type: "card-played",
              cardType: cardDefinition.type,
              attack: cardDefinition.attack,
              block: cardDefinition.block,
              heal: cardDefinition.heal,
              weak: cardDefinition.weak,
              burn: cardDefinition.burn
            })
          : counted;
        return battleOrigin?.kind === "campaign" && battle.phase !== "won" && nextBattle.phase === "won"
          ? applyTutorialBattleWin(afterCard, "campaign")
          : afterCard;
      });
    }
    setBattle(nextBattle);
  }

  function handleEndTurn() {
    if (!battle) {
      return;
    }
    const playerEndedBattle = finishPlayerTurn(battle);
    const actTwoBattle = applyActTwoAfterEndTurn(activeActTwoContract, battle, playerEndedBattle);
    const actTwoBossBattle = activeActTwoMiniBoss ? applyActTwoMiniBossPhaseRules(activeActTwoMiniBoss, battle, actTwoBattle) : actTwoBattle;
    const actThreeDiveBattle = applyActThreeAfterEndTurn(activeActThreeDive, battle, actTwoBossBattle);
    const actFourNodeBattle = applyActFourAfterEndTurn(activeActFourNode, battle, actThreeDiveBattle);
    const actThreeBossBattle = activeActThreeBoss ? applyActThreeBossPhaseRules(activeActThreeBoss, battle, actFourNodeBattle) : actFourNodeBattle;
    const actFourBossBattle = activeActFourBoss ? applyActFourBossPhaseRules(activeActFourBoss, battle, actThreeBossBattle) : actThreeBossBattle;
    const enemyResolvedBattle = resolveEnemyTurn(actFourBossBattle);
    const nextBattle = activeActTwoContract ? applyActTwoStartOfTurn(activeActTwoContract, enemyResolvedBattle) : enemyResolvedBattle;
    playSfx(account.settings, "tap");
    setCombatMoment(null);
    if (nextBattle.phase !== "lost") {
      setAccount((previous) => {
        const afterTurn = applyTutorialEvent(previous, { type: "turn-ended" });
        return battleOrigin?.kind === "campaign" && battle.phase !== "won" && nextBattle.phase === "won"
          ? applyTutorialBattleWin(afterTurn, "campaign")
          : afterTurn;
      });
    }
    if (battle.phase !== "lost" && nextBattle.phase === "lost") {
      setAccount((previous) => ({
        ...previous,
        stats: {
          ...previous.stats,
          battlesLost: previous.stats.battlesLost + 1
        }
      }));
    }
    setBattle(nextBattle);
  }

  function claimReward(cardId?: string) {
    if (!battle || battle.phase !== "won") {
      return;
    }
    if (battleOrigin?.kind === "actTwo") {
      const contract = actTwoContracts.find((entry) => entry.id === battleOrigin.contractId);
      if (!contract) {
        return;
      }
      playSfx(account.settings, "reward");
      const prepChoice = actTwoPrepChoices.find((choice) => choice.id === battleOrigin.prepChoiceId) ?? actTwoPrepChoices[0];
      setAccount((previous) => completeActTwoContract(previous, contract, cardId, getActTwoReward(contract, prepChoice), prepChoice));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult({ contractId: contract.id, prepChoiceId: prepChoice.id });
      setRecentActTwoMiniBossResult(false);
      setRecentActThreeBossResult(false);
      setRecentActFourNodeResult(null);
      setRecentActFourBossResult(false);
      return;
    }

    if (battleOrigin?.kind === "actTwoMiniBoss") {
      playSfx(account.settings, "reward");
      setAccount((previous) => completeActTwoMiniBoss(previous, actTwoMiniBoss, cardId));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult(null);
      setRecentActTwoMiniBossResult(true);
      setRecentActThreeDiveResult(null);
      setRecentActThreeBossResult(false);
      setRecentActFourNodeResult(null);
      setRecentActFourBossResult(false);
      return;
    }

    if (battleOrigin?.kind === "actThree") {
      const dive = actThreeDives.find((entry) => entry.id === battleOrigin.diveId);
      if (!dive) {
        return;
      }
      playSfx(account.settings, "reward");
      setAccount((previous) => completeActThreeDive(previous, dive, cardId));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult(null);
      setRecentActTwoMiniBossResult(false);
      setRecentActThreeDiveResult(dive.id);
      setRecentActThreeBossResult(false);
      setRecentActFourNodeResult(null);
      setRecentActFourBossResult(false);
      return;
    }

    if (battleOrigin?.kind === "actThreeBoss") {
      playSfx(account.settings, "reward");
      setAccount((previous) => completeActThreeBoss(previous, actThreeBoss, cardId));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult(null);
      setRecentActTwoMiniBossResult(false);
      setRecentActThreeDiveResult(null);
      setRecentActThreeBossResult(true);
      setRecentActFourNodeResult(null);
      setRecentActFourBossResult(false);
      return;
    }

    if (battleOrigin?.kind === "actFour") {
      const node = actFourNodes.find((entry) => entry.id === battleOrigin.nodeId);
      if (!node) {
        return;
      }
      playSfx(account.settings, "reward");
      setAccount((previous) => completeActFourNode(previous, node, cardId));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult(null);
      setRecentActTwoMiniBossResult(false);
      setRecentActThreeDiveResult(null);
      setRecentActThreeBossResult(false);
      setRecentActFourNodeResult(node.id);
      setRecentActFourBossResult(false);
      return;
    }

    if (battleOrigin?.kind === "actFourBoss") {
      playSfx(account.settings, "reward");
      setAccount((previous) => completeActFourBoss(previous, actFourBoss, cardId));
      setBattle(null);
      setBattleOrigin(null);
      setCombatMoment(null);
      setRecentActTwoResult(null);
      setRecentActTwoMiniBossResult(false);
      setRecentActThreeDiveResult(null);
      setRecentActThreeBossResult(false);
      setRecentActFourNodeResult(null);
      setRecentActFourBossResult(true);
      setShowFinaleScene(true);
      return;
    }

    const enemy = getEnemy(battle.enemyId);
    playSfx(account.settings, "reward");
    setAccount((previous) =>
      applyTutorialEvent(completeNode(previous, currentNode, enemy.type === "boss", cardId), {
        type: "reward-claimed",
        source: "battle"
      })
    );
    setBattle(null);
    setBattleOrigin(null);
    setCombatMoment(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
  }

  function resolveEvent(cardId?: string) {
    if (currentNode.kind !== "event") {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => completeNode(previous, currentNode, false, cardId));
  }

  function handleRetryBattle() {
    if (battleOrigin?.kind === "actTwo") {
      const contract = actTwoContracts.find((entry) => entry.id === battleOrigin.contractId);
      const prepChoice = actTwoPrepChoices.find((choice) => choice.id === battleOrigin.prepChoiceId);
      if (contract && prepChoice) {
        launchActTwoContract(contract, prepChoice);
      }
      return;
    }
    if (battleOrigin?.kind === "actTwoMiniBoss") {
      launchActTwoMiniBoss();
      return;
    }
    if (battleOrigin?.kind === "actThree") {
      const dive = actThreeDives.find((entry) => entry.id === battleOrigin.diveId);
      if (dive) {
        launchActThreeDive(dive);
      }
      return;
    }
    if (battleOrigin?.kind === "actThreeBoss") {
      launchActThreeBoss();
      return;
    }
    if (battleOrigin?.kind === "actFour") {
      const node = actFourNodes.find((entry) => entry.id === battleOrigin.nodeId);
      if (node) {
        launchActFourNode(node);
      }
      return;
    }
    if (battleOrigin?.kind === "actFourBoss") {
      launchActFourBoss();
      return;
    }
    launchCampaignBattle();
  }

  function handleRoll(count: number) {
    const result = rollMany(account, count);
    if (result.results.length === 0) {
      setLastPulls([]);
      return;
    }
    playSfx(account.settings, "summon");
    setAccount((previous) => ({
      ...result.account,
      tutorialStep: previous.tutorialStep,
      tutorialCompleted: previous.tutorialCompleted,
      seenStoryScenes: previous.seenStoryScenes
    }));
    setLastPulls(result.results);
    setSummonRevealId((value) => value + 1);
  }

  function handleClaimQuest(questId: string) {
    const quest = questDefinitions.find((entry) => entry.id === questId);
    if (!quest) {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => claimQuest(previous, quest));
  }

  function handleClaimDailyLogin() {
    if (!canClaimDailyLogin(account)) {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => claimDailyLogin(previous));
  }

  function handleClaimDailyQuest(questId: string) {
    const quest = dailyQuestDefinitions.find((entry) => entry.id === questId);
    if (!quest || !canClaimDailyQuest(account, quest)) {
      return;
    }
    playSfx(account.settings, "reward");
    setAccount((previous) => claimDailyQuest(previous, quest));
  }

  function handleClaimSeasonReward(milestone: SeasonPassMilestone, track: SeasonRewardTrack) {
    playSfx(account.settings, "reward");
    setAccount((previous) => claimSeasonReward(previous, milestone, track));
  }

  function handleCompleteOperation(operation: OperationDefinition) {
    playSfx(account.settings, "reward");
    setAccount((previous) => completeOperation(previous, operation));
  }

  function handlePreviewSeasonPremium() {
    playSfx(account.settings, "tap");
    setAccount((previous) => enableSeasonPremiumPreview(previous));
  }

  function handleUpgradeHero(heroineId: string) {
    playSfx(account.settings, "upgrade");
    setAccount((previous) => upgradeHero(previous, heroineId));
  }

  function handleAddDeckCard(cardId: string) {
    playSfx(account.settings, "tap");
    setAccount((previous) => addCardToDeck(previous, cardId));
  }

  function handleRemoveDeckCard(cardId: string) {
    playSfx(account.settings, "tap");
    setAccount((previous) => removeCardFromDeck(previous, cardId));
  }

  function handleSettingsChange(settings: UserSettings) {
    setAccount((previous) => ({
      ...previous,
      settings
    }));
  }

  function handleLanguageChange(language: AppLanguage) {
    if (account.settings.language === language) {
      return;
    }
    playSfx(account.settings, "tap");
    setAccount((previous) => ({
      ...previous,
      settings: {
        ...previous.settings,
        language
      }
    }));
  }

  function handleSpendLimitChange(limit: number) {
    setAccount((previous) => ({
      ...previous,
      spendLimitUsd: limit
    }));
  }

  function handlePreviewPurchase(product: ShopProduct) {
    playSfx(account.settings, "tap");
    setAccount((previous) => {
      const now = new Date();
      const previewWindowStart = now.getTime() - 30 * 24 * 60 * 60 * 1000;
      const activeHistory = previous.purchasePreviewHistory.filter((entry) => Date.parse(entry.at) >= previewWindowStart);
      return {
        ...(product.type === "pass" ? enableSeasonPremiumPreview(previous) : previous),
        purchasePreviewHistory: [
          {
            productId: product.id,
            title: product.title,
            priceUsd: product.priceUsd,
            at: now.toISOString(),
            mode: "preview" as const
          },
          ...activeHistory
        ].slice(0, 12)
      };
    });
  }

  function handleClearPurchasePreviewHistory() {
    setAccount((previous) => ({
      ...previous,
      purchasePreviewHistory: []
    }));
  }

  function handleReset() {
    const backupResult = backupAccountBeforeReset(account);
    if (!backupResult.ok) {
      setSaveError(backupResult.error);
      setShowResetConfirm(false);
      return;
    }
    setResetUndoAccount(account);
    const fresh = resetAccount();
    setSaveWriteBlocked(false);
    setRecoveryNotice(null);
    setAccount(fresh);
    setBattle(null);
    setBattleOrigin(null);
    setLastPulls([]);
    setCombatMoment(null);
    setPendingActTwoContractId(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setPendingNarrativeScene(null);
    setShowFinaleScene(false);
    setShowIntroScene(true);
    setActiveTab("campaign");
    setShowResetConfirm(false);
  }

  function handleUndoReset() {
    if (!resetUndoAccount) {
      return;
    }
    const restored = restoreTutorialSession(resetUndoAccount);
    const saveResult = saveAccount(restored);
    if (!saveResult.ok) {
      setSaveError(saveResult.error);
      return;
    }
    setSaveWriteBlocked(false);
    setSaveError(null);
    setRecoveryNotice(null);
    setAccount(restored);
    setBattle(null);
    setBattleOrigin(null);
    setCombatMoment(null);
    setPendingActTwoContractId(null);
    setLastPulls([]);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setShowIntroScene(!restored.seenStoryScenes.includes("intro") && !restored.tutorialCompleted && restored.tutorialStep === 0);
    setShowFinaleScene(restored.actFourBossDefeated && !restored.seenStoryScenes.includes("finale"));
    setPendingNarrativeScene(null);
    setActiveTab("campaign");
    setResetUndoAccount(null);
    clearResetBackup();
  }

  function handleImportSave(raw: string): { ok: boolean; message: string } {
    const decoded = importAccount(raw);
    if (
      decoded.recovery.reason === "invalid-json" ||
      decoded.recovery.reason === "invalid-shape" ||
      decoded.recovery.reason === "unsupported-version"
    ) {
      return { ok: false, message: "Файл не похож на поддерживаемое сохранение Starlit Covenant." };
    }

    const imported = restoreTutorialSession(refreshDailyState(decoded.account));
    setSaveWriteBlocked(false);
    setAccount(imported);
    setBattle(null);
    setBattleOrigin(null);
    setCombatMoment(null);
    setPendingNarrativeScene(null);
    setRecentActTwoResult(null);
    setRecentActTwoMiniBossResult(false);
    setRecentActThreeDiveResult(null);
    setRecentActThreeBossResult(false);
    setRecentActFourNodeResult(null);
    setRecentActFourBossResult(false);
    setShowFinaleScene(imported.actFourBossDefeated && !imported.seenStoryScenes.includes("finale"));
    setShowIntroScene(!imported.seenStoryScenes.includes("intro") && !imported.tutorialCompleted && imported.tutorialStep === 0);
    setLastPulls([]);
    setPendingActTwoContractId(null);
    setActiveTab("settings");
    setResetUndoAccount(null);
    clearResetBackup();
    setRecoveryNotice(decoded.status === "loaded" ? null : decoded.recovery);
    return {
      ok: true,
      message: decoded.recovery.repairedFields.length > 0
        ? `Сохранение импортировано и восстановлено: ${decoded.recovery.repairedFields.length} полей.`
        : "Сохранение импортировано."
    };
  }

  const language = account.settings.language;
  const copy = menuCopy[language];
  const runtimeStyle = {
    ...appAssetVars,
    "--effect-intensity": `${account.settings.effectIntensity / 100}`,
    "--story-text-duration": `${Math.max(0, 100 - account.settings.textSpeed) * 8}ms`
  } as CSSProperties;
  const combatPresentationEvents = battle
    ? buildCombatPresentationEvents(combatMoment, battle.phase)
    : [];
  const activeNarrativeSceneId = showIntroScene
    ? "intro"
    : pendingNarrativeScene?.sceneId ?? (showFinaleScene ? "finale" : null);
  const finishActiveNarrative = showIntroScene
    ? finishIntroScene
    : pendingNarrativeScene
      ? finishPreBattleScene
      : finishFinaleScene;
  const narrativeCompleteLabel = showIntroScene
    ? "Начать историю"
    : pendingNarrativeScene
      ? "В бой"
      : "Встретить рассвет";

  return (
    <div
      className={`app-shell ${activeTab === "campaign" && battle ? "combat-active-shell" : ""} ${account.settings.reducedMotion ? "settings-reduced-motion" : ""} ${account.settings.highContrast ? "settings-high-contrast" : ""}`}
      style={runtimeStyle}
    >
      <a className="skip-link" href="#main-content">К содержанию</a>
      <aside className="side-rail">
        <div className="brand-mark">
          <Sparkles size={24} aria-hidden />
          <span>Starlit Covenant</span>
        </div>
        <nav className="nav-stack" aria-label={copy.navAria}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const label = tab.labels[language];
            return (
              <button
                key={tab.id}
                className={activeTab === tab.id ? "nav-button active" : "nav-button"}
                onClick={() => handleTabChange(tab.id)}
                aria-current={activeTab === tab.id ? "page" : undefined}
                title={label}
                type="button"
              >
                <Icon size={18} aria-hidden />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
        <div className="language-switch" role="group" aria-label={copy.languageAria} title={copy.languageTitle}>
          {languageOptions.map((option) => (
            <button
              key={option}
              className={language === option ? "active" : ""}
              onClick={() => handleLanguageChange(option)}
              aria-pressed={language === option}
              type="button"
            >
              {option.toUpperCase()}
            </button>
          ))}
        </div>
        <button className="nav-button reset-button" onClick={() => setShowResetConfirm(true)} title={copy.resetTitle} type="button">
          <RotateCcw size={18} aria-hidden />
          <span>{copy.reset}</span>
        </button>
      </aside>

      <main id="main-content" className={`main-stage ${activeTab === "campaign" && battle ? "combat-active" : ""}`} tabIndex={-1} aria-label="Игровой экран">
        {(recoveryNotice || saveError) && (
          <SaveStatusBanner
            recovery={recoveryNotice}
            saveError={saveError}
            writeBlocked={saveWriteBlocked}
            onStartFresh={() => setShowResetConfirm(true)}
            onClose={() => { setRecoveryNotice(null); setSaveError(null); }}
          />
        )}
        <Header account={account} ownedCount={ownedCount} deckSize={deckSize} language={language} />
        {!account.tutorialCompleted && (
          <TutorialPanel
            step={account.tutorialStep}
            onOpenTarget={handleTutorialCta}
            onSkip={completeTutorial}
          />
        )}
        {activeTab === "campaign" && (
          <CampaignView
            account={account}
            battle={battle}
            activeActTwoContract={activeActTwoContract}
            activeActTwoPrepChoice={activeActTwoPrepChoice}
            activeActTwoMiniBoss={activeActTwoMiniBoss}
            activeActThreeDive={activeActThreeDive}
            activeActThreeBoss={activeActThreeBoss}
            activeActFourNode={activeActFourNode}
            activeActFourBoss={activeActFourBoss}
            pendingActTwoContract={pendingActTwoContract}
            pendingActTwoRouteEvent={pendingActTwoRouteEvent}
            pendingActThreeRouteEvent={pendingActThreeRouteEvent}
            recentActTwoContract={recentActTwoContract}
            recentActTwoPrepChoice={recentActTwoPrepChoice}
            recentActTwoMiniBossResult={recentActTwoMiniBossResult}
            recentActThreeDive={recentActThreeDive}
            recentActThreeBossResult={recentActThreeBossResult}
            recentActFourNode={recentActFourNode}
            recentActFourBossResult={recentActFourBossResult}
            actTwoRouteConsequences={actTwoRouteConsequences}
            actTwoRouteEventEffects={actTwoRouteEventEffects}
            actTwoMiniBossUnlocked={actTwoMiniBossUnlocked}
            actThreeRouteEffects={actThreeRouteEffects}
            actThreeBossUnlocked={actThreeBossUnlocked}
            actFourBossUnlocked={actFourBossUnlocked}
            currentNode={currentNode}
            combatMoment={combatMoment}
            onStart={startBattle}
            onPlayCard={handlePlayCard}
            onEndTurn={handleEndTurn}
            onClaimReward={claimReward}
            onResolveEvent={resolveEvent}
            onResolveActTwoContract={startActTwoContract}
            onResolveActTwoRouteEvent={resolveActTwoRouteEvent}
            onResolveActThreeRouteEvent={resolveActThreeRouteEvent}
            onBeginActTwoContract={beginActTwoContract}
            onStartActTwoMiniBoss={startActTwoMiniBoss}
            onStartActThreeDive={startActThreeDive}
            onStartActThreeBoss={startActThreeBoss}
            onStartActFourNode={startActFourNode}
            onStartActFourBoss={startActFourBoss}
            onCancelActTwoPrep={() => setPendingActTwoContractId(null)}
            onRetry={handleRetryBattle}
          />
        )}
        {activeTab === "summon" && (
          <Suspense fallback={<FeatureScreenFallback language={account.settings.language} />}>
            <SummonView account={account} pulls={lastPulls} revealId={summonRevealId} onRoll={handleRoll} onShowRates={() => setShowRates(true)} />
          </Suspense>
        )}
        {activeTab === "missions" && (
          <MissionsView
            account={account}
            onClaimDailyLogin={handleClaimDailyLogin}
            onClaimDailyQuest={handleClaimDailyQuest}
            onClaimQuest={handleClaimQuest}
            onOpenTab={handleTabChange}
          />
        )}
        {activeTab === "operations" && <OperationsView account={account} onCompleteOperation={handleCompleteOperation} />}
        {activeTab === "season" && (
          <SeasonView
            account={account}
            onClaimReward={handleClaimSeasonReward}
            onPreviewPremium={handlePreviewSeasonPremium}
          />
        )}
        {activeTab === "collection" && (
          <Suspense fallback={<FeatureScreenFallback language={account.settings.language} />}>
            <CollectionView
              account={account}
              onUpgradeHero={handleUpgradeHero}
              onAddDeckCard={handleAddDeckCard}
              onRemoveDeckCard={handleRemoveDeckCard}
            />
          </Suspense>
        )}
        {activeTab === "archive" && (
          <Suspense fallback={<FeatureScreenFallback language={account.settings.language} />}>
            <ArchiveView />
          </Suspense>
        )}
        {activeTab === "shop" && (
          <Suspense fallback={<FeatureScreenFallback language={account.settings.language} />}>
            <ShopView
              account={account}
              onSpendLimitChange={handleSpendLimitChange}
              onPreviewPurchase={handlePreviewPurchase}
              onClearPreviewHistory={handleClearPurchasePreviewHistory}
            />
          </Suspense>
        )}
        {activeTab === "settings" && (
          <>
            <SettingsView settings={account.settings} onChange={handleSettingsChange} />
            <SaveManagementPanel account={account} onImport={handleImportSave} />
          </>
        )}
      </main>
      {activeNarrativeSceneId && (
        <Suspense fallback={<NarrativeLoadingOverlay />}>
          <NarrativeOverlay
            sceneId={activeNarrativeSceneId}
            onComplete={finishActiveNarrative}
            reducedMotion={account.settings.reducedMotion}
            completeLabel={narrativeCompleteLabel}
          />
        </Suspense>
      )}
      {battle && combatPresentationEvents.length > 0 && (
        <CombatPresentationOverlay
          events={combatPresentationEvents}
          sequenceKey={`${battle.turn}-${account.stats.cardsPlayed}-${combatMoment?.cardName ?? battle.phase}`}
          reducedMotion={account.settings.reducedMotion}
          intensity={account.settings.effectIntensity}
        />
      )}
      {showRates && (
        <Suspense fallback={null}>
          <RatesModal account={account} onClose={() => setShowRates(false)} />
        </Suspense>
      )}
      {showResetConfirm && <ResetConfirmDialog onCancel={() => setShowResetConfirm(false)} onConfirm={handleReset} />}
      {resetUndoAccount && (
        <div className="undo-reset-toast" role="status">
          <span>Локальный прогресс сброшен.</span>
          <button className="secondary-action" type="button" onClick={handleUndoReset}>Отменить сброс</button>
          <button className="icon-button" type="button" aria-label="Закрыть" onClick={() => { setResetUndoAccount(null); clearResetBackup(); }}><X size={18} aria-hidden /></button>
        </div>
      )}
    </div>
  );
}

function FeatureScreenFallback({ language }: { language: AppLanguage }) {
  const copy = language === "en"
    ? { eyebrow: "Loading section", title: "The Archive is checking the record…" }
    : { eyebrow: "Загрузка раздела", title: "Архив сверяет запись…" };
  return (
    <section className="lore-panel" role="status" aria-live="polite">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h2>{copy.title}</h2>
    </section>
  );
}

function NarrativeLoadingOverlay() {
  return (
    <div className="narrative-loading-overlay" role="status" aria-live="polite">
      <Sparkles size={22} aria-hidden />
      <strong>Проявляем запись…</strong>
    </div>
  );
}

function TutorialPanel({
  step,
  onOpenTarget,
  onSkip
}: {
  step: number;
  onOpenTarget: (tab: TabId, target: TutorialCtaTarget) => void;
  onSkip: () => void;
}) {
  const current = tutorialSteps[Math.min(step, tutorialSteps.length - 1)];
  const progress = getTutorialProgress({ tutorialStep: step, tutorialCompleted: false });
  return (
    <section className="tutorial-panel" aria-label="Обучение" aria-live="polite" data-tutorial-step={current.id}>
      <div>
        <p className="eyebrow">Обучение {progress.current}/{progress.total} · {progress.label}</p>
        <h2>{current.title}</h2>
        <p>{current.text}</p>
        <strong className="tutorial-objective">Цель: {progress.objective}</strong>
        <div
          className="tutorial-progress"
          role="progressbar"
          aria-label="Прогресс обучения"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={Math.max(0, progress.current - 1)}
        >
          <span style={{ width: `${((progress.current - 1) / progress.total) * 100}%` }} />
        </div>
        <div className="tutorial-facts" aria-label="Ключевые подсказки">
          {current.facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
        </div>
      </div>
      <div className="tutorial-actions">
        <button className="primary-action" onClick={() => onOpenTarget(current.cta.tab, current.cta.target)} type="button">
          <Sparkles size={18} aria-hidden />
          {current.cta.label}
        </button>
        <button className="ghost-action" onClick={onSkip} type="button">
          Пропустить обучение
        </button>
      </div>
    </section>
  );
}

function CampaignView({
  account,
  battle,
  activeActTwoContract,
  activeActTwoPrepChoice,
  activeActTwoMiniBoss,
  activeActThreeDive,
  activeActThreeBoss,
  activeActFourNode,
  activeActFourBoss,
  pendingActTwoContract,
  pendingActTwoRouteEvent,
  pendingActThreeRouteEvent,
  recentActTwoContract,
  recentActTwoPrepChoice,
  recentActTwoMiniBossResult,
  recentActThreeDive,
  recentActThreeBossResult,
  recentActFourNode,
  recentActFourBossResult,
  actTwoRouteConsequences,
  actTwoRouteEventEffects,
  actTwoMiniBossUnlocked,
  actThreeRouteEffects,
  actThreeBossUnlocked,
  actFourBossUnlocked,
  currentNode,
  combatMoment,
  onStart,
  onPlayCard,
  onEndTurn,
  onClaimReward,
  onResolveEvent,
  onResolveActTwoContract,
  onResolveActTwoRouteEvent,
  onResolveActThreeRouteEvent,
  onBeginActTwoContract,
  onStartActTwoMiniBoss,
  onStartActThreeDive,
  onStartActThreeBoss,
  onStartActFourNode,
  onStartActFourBoss,
  onCancelActTwoPrep,
  onRetry
}: {
  account: AccountState;
  battle: CombatState | null;
  activeActTwoContract: ActTwoContract | null;
  activeActTwoPrepChoice: ActTwoPrepChoice | null;
  activeActTwoMiniBoss: ActTwoMiniBossDefinition | null;
  activeActThreeDive: ActThreeDive | null;
  activeActThreeBoss: ActThreeBossDefinition | null;
  activeActFourNode: ActFourNode | null;
  activeActFourBoss: ActFourBossDefinition | null;
  pendingActTwoContract: ActTwoContract | null;
  pendingActTwoRouteEvent: ActTwoRouteEvent | null;
  pendingActThreeRouteEvent: ActThreeRouteEvent | null;
  recentActTwoContract: ActTwoContract | null;
  recentActTwoPrepChoice: ActTwoPrepChoice | null;
  recentActTwoMiniBossResult: boolean;
  recentActThreeDive: ActThreeDive | null;
  recentActThreeBossResult: boolean;
  recentActFourNode: ActFourNode | null;
  recentActFourBossResult: boolean;
  actTwoRouteConsequences: ReturnType<typeof summarizeActTwoRouteConsequences>;
  actTwoRouteEventEffects: ReturnType<typeof summarizeActTwoRouteEventEffects>;
  actTwoMiniBossUnlocked: boolean;
  actThreeRouteEffects: ReturnType<typeof summarizeActThreeRouteEffects>;
  actThreeBossUnlocked: boolean;
  actFourBossUnlocked: boolean;
  currentNode: CampaignNode;
  combatMoment: CombatMoment | null;
  onStart: () => void;
  onPlayCard: (instanceId: string) => void;
  onEndTurn: () => void;
  onClaimReward: (cardId?: string) => void;
  onResolveEvent: (cardId?: string) => void;
  onResolveActTwoContract: (contractId: string) => void;
  onResolveActTwoRouteEvent: (eventId: string, choiceId: string) => void;
  onResolveActThreeRouteEvent: (eventId: string, choiceId: string) => void;
  onBeginActTwoContract: (contractId: string, prepChoiceId: string) => void;
  onStartActTwoMiniBoss: () => void;
  onStartActThreeDive: (diveId: string) => void;
  onStartActThreeBoss: () => void;
  onStartActFourNode: (nodeId: string) => void;
  onStartActFourBoss: () => void;
  onCancelActTwoPrep: () => void;
  onRetry: () => void;
}) {
  const enemy = battle ? getEnemy(battle.enemyId) : currentNode.enemyId ? getEnemy(currentNode.enemyId) : null;
  const intent = battle && battle.phase === "player" ? getIntent(battle) : null;
  const activeReward =
    activeActFourBoss
      ? activeActFourBoss.reward
      : activeActFourNode
        ? getActFourReward(activeActFourNode)
        : activeActThreeBoss
          ? activeActThreeBoss.reward
          : activeActThreeDive
            ? getActThreeReward(activeActThreeDive)
            : activeActTwoMiniBoss
              ? activeActTwoMiniBoss.reward
              : activeActTwoContract && activeActTwoPrepChoice
                ? getActTwoReward(activeActTwoContract, activeActTwoPrepChoice)
                : currentNode.reward;
  const rewardOptions =
    battle?.phase === "won" && activeReward.cardChoice ? getRewardOptions(account) : [];
  const eventRewardOptions =
    !battle && currentNode.kind === "event" && currentNode.reward.cardChoice ? getRewardOptions(account) : [];
  const actCleared = !battle && account.completedNodes.includes(campaignNodes[campaignNodes.length - 1].id);
  const sceneTitle =
    activeActFourBoss && battle
      ? activeActFourBoss.title
      : activeActFourNode && battle
        ? activeActFourNode.title
        : activeActThreeBoss && battle
          ? activeActThreeBoss.title
          : activeActThreeDive && battle
            ? activeActThreeDive.title
            : activeActTwoMiniBoss && battle
              ? activeActTwoMiniBoss.title
              : activeActTwoContract && battle
                ? activeActTwoContract.title
                : currentNode.title;
  const sceneDistrict =
    activeActFourBoss && battle
      ? activeActFourBoss.district
      : activeActFourNode && battle
        ? activeActFourNode.district
        : activeActThreeBoss && battle
          ? activeActThreeBoss.district
          : activeActThreeDive && battle
            ? activeActThreeDive.district
            : activeActTwoMiniBoss && battle
              ? activeActTwoMiniBoss.district
              : activeActTwoContract && battle
                ? activeActTwoContract.district
                : currentNode.district;
  const sceneType =
    activeActFourBoss && battle
      ? "Финал региона"
      : activeActFourNode && battle
        ? "Кометный маршрут"
        : activeActThreeBoss && battle
          ? "Финал главы"
          : activeActThreeDive && battle
            ? "Погружение"
            : activeActTwoMiniBoss && battle
              ? "Арбитраж"
              : activeActTwoContract && battle
                ? "Контракт"
                : currentNode.kind === "battle"
                  ? "Бой"
                  : currentNode.kind === "event"
                    ? "Событие"
                    : "Босс";
  const sceneKindClass =
    activeActFourBoss && battle
      ? "boss"
      : activeActFourNode && battle
        ? "comet"
        : activeActThreeBoss && battle
          ? "boss"
          : activeActThreeDive && battle
            ? "dive"
            : activeActTwoMiniBoss && battle
              ? "boss"
              : activeActTwoContract && battle
                ? "contract"
                : currentNode.kind;

  return (
    <section className="campaign-layout">
      <div className={`battlefield ${!battle && currentNode.kind === "boss" && !actCleared ? "confrontation-field" : ""}`}>
        <div className="key-art" aria-hidden />
        <div className="constellation-field" aria-hidden>
          {ambientStars.map((star) => (
            <span key={star} style={particleStyle(star, 43, 29)} />
          ))}
        </div>
        <div className="floating-card-field" aria-hidden>
          {floatingCards.map((card) => (
            <span key={card} style={floatingCardStyle(card)} />
          ))}
        </div>
        <div className="battle-topline">
          <div>
            <p className="eyebrow">{sceneDistrict}</p>
            <h2>{sceneTitle}</h2>
          </div>
          <div className={`rarity-chip ${sceneKindClass}`}>
            {sceneType}
          </div>
        </div>
        {!battle && actCleared && pendingActTwoContract ? (
          <ActTwoPrepPanel
            contract={pendingActTwoContract}
            onBegin={onBeginActTwoContract}
            onCancel={onCancelActTwoPrep}
          />
        ) : (
          !battle && actCleared && (
            <ActClearedPanel
              account={account}
              recentContract={recentActTwoContract}
              recentPrepChoice={recentActTwoPrepChoice}
              recentMiniBossResult={recentActTwoMiniBossResult}
              recentActThreeDive={recentActThreeDive}
              recentActThreeBossResult={recentActThreeBossResult}
              recentActFourNode={recentActFourNode}
              recentActFourBossResult={recentActFourBossResult}
              routeConsequences={actTwoRouteConsequences}
              routeEventEffects={actTwoRouteEventEffects}
              pendingRouteEvent={pendingActTwoRouteEvent}
              miniBossUnlocked={actTwoMiniBossUnlocked}
              pendingActThreeRouteEvent={pendingActThreeRouteEvent}
              actThreeRouteEffects={actThreeRouteEffects}
              actThreeBossUnlocked={actThreeBossUnlocked}
              actFourBossUnlocked={actFourBossUnlocked}
              onResolveActTwoContract={onResolveActTwoContract}
              onResolveActTwoRouteEvent={onResolveActTwoRouteEvent}
              onStartActTwoMiniBoss={onStartActTwoMiniBoss}
              onStartActThreeDive={onStartActThreeDive}
              onResolveActThreeRouteEvent={onResolveActThreeRouteEvent}
              onStartActThreeBoss={onStartActThreeBoss}
              onStartActFourNode={onStartActFourNode}
              onStartActFourBoss={onStartActFourBoss}
            />
          )
        )}

        {!battle && enemy && currentNode.kind === "boss" && !actCleared && (
          <ConfrontationScene node={currentNode} enemy={enemy} onStart={onStart} />
        )}

        {!battle && enemy && currentNode.kind !== "boss" && !actCleared && (
          <div className="pre-battle-panel" data-tutorial-target="battle" tabIndex={-1}>
            <StoryScenePanel node={currentNode} />
            <div className="enemy-preview" style={accentStyle(enemy.accent)}>
              <EnemyPortrait enemy={enemy} variant="preview" />
              <div>
                <strong>{enemy.special}</strong>
                <span>
                  ОЗ {enemy.hp} / броня {enemy.armor}
                </span>
              </div>
            </div>
            <button className="primary-action" onClick={onStart} type="button">
              <Swords size={18} aria-hidden />
              Начать бой
            </button>
          </div>
        )}

        {!battle && !enemy && !actCleared && (
          <div className="pre-battle-panel event-panel">
            <StoryScenePanel node={currentNode} />
            <div className="event-reward">
              <Sparkles size={18} aria-hidden />
              <div>
                <strong>Награда события</strong>
                <span>{formatReward(currentNode.reward)}</span>
              </div>
            </div>
            {eventRewardOptions.length > 0 ? (
              <div className="reward-options">
                {eventRewardOptions.map((card) => (
                  <RewardCardButton key={card.id} card={card} onChoose={() => onResolveEvent(card.id)} />
                ))}
              </div>
            ) : (
              <button className="primary-action" onClick={() => onResolveEvent()} type="button">
                <Wallet size={18} aria-hidden />
                Разобрать сигнал
              </button>
            )}
          </div>
        )}

        {!battle && account.campaignIndex === 0 && !actCleared && <WorldBriefingPanel />}
        {!battle && !actCleared && <GuidedCoachPanel account={account} currentNode={currentNode} />}
        {!battle && currentNode.kind !== "boss" && !actCleared && <RouteMap account={account} />}
        {!battle && currentNode.kind !== "boss" && !actCleared && <CampaignRoadmap currentIndex={account.campaignIndex} />}

        {!battle && currentNode.kind !== "boss" && !actCleared && <CampaignStoreSummary account={account} node={currentNode} enemy={enemy} />}

        {battle && enemy && (
          <div className={`combat-grid ${combatMoment ? "has-store-showcase" : ""}`}>
            {combatMoment && <CombatStoreShowcase battle={battle} enemy={enemy} intent={intent} moment={combatMoment} />}
            <div className={`enemy-panel ${combatMoment?.damage && combatMoment.damage >= 12 ? "phase-break" : ""}`} style={accentStyle(enemy.accent)}>
              <div className="enemy-avatar">
                <EnemyPortrait enemy={enemy} variant="combat" />
                {combatMoment?.damage && combatMoment.damage >= 12 ? <span className="phase-break-badge">СЛОМ ФАЗЫ</span> : null}
              </div>
              <div className="stat-line">
                <span>HP</span>
                <strong>
                  {battle.enemyHp}/{enemy.hp}
                </strong>
              </div>
              <Meter value={battle.enemyHp} max={enemy.hp} tone="danger" />
              <div className="enemy-status">
                <span>Броня {enemy.armor}</span>
                <span>Щит {battle.enemyShield}</span>
                <span>Слабость {battle.enemyWeak}</span>
                <span>Горение {battle.enemyBurn}</span>
              </div>
              {intent && (
                <div className="intent-card">
                  <Zap size={16} aria-hidden />
                  <div>
                    <strong>{intent.label}</strong>
                    <span>{formatIntent(intent)}</span>
                  </div>
                </div>
              )}
              {battle.phase === "player" && combatMoment && <CombatResultMoment moment={combatMoment} />}
            </div>

            <div className="player-panel">
              <div className="player-stats">
                <div className="stat-block">
                  <HeartPulse size={18} aria-hidden />
                  <span>HP</span>
                  <strong>
                    {battle.playerHp}/{battle.playerMaxHp}
                  </strong>
                </div>
                <div className="stat-block">
                  <Zap size={18} aria-hidden />
                  <span>Энергия</span>
                  <strong>
                    {battle.energy}/{battle.maxEnergy}
                  </strong>
                </div>
                <div className="stat-block">
                  <Shield size={18} aria-hidden />
                  <span>Щит</span>
                  <strong>{battle.shield}</strong>
                </div>
                <div className="stat-block">
                  <Sparkles size={18} aria-hidden />
                  <span>Фокус</span>
                  <strong>{battle.playerFocus}</strong>
                </div>
                <div className={`stat-block ${battle.playerWeak > 0 ? "status-danger" : ""}`}>
                  <Zap size={18} aria-hidden />
                  <span>Слабость</span>
                  <strong>{battle.playerWeak}</strong>
                </div>
                <div className={`stat-block ${battle.playerBurn > 0 ? "status-danger" : ""}`}>
                  <Sparkles size={18} aria-hidden />
                  <span>Горение</span>
                  <strong>{battle.playerBurn}</strong>
                </div>
              </div>
              <Meter value={battle.playerHp} max={battle.playerMaxHp} tone="ally" />

              {battle.passives.activeHeroineIds.length > 0 && (
                <div
                  className="combat-passive-strip"
                  data-active-passives={battle.passives.activeHeroineIds.join(",")}
                  data-triggered-passives={battle.passives.triggeredHeroineIds.join(",")}
                >
                  <strong>Пассивы отряда</strong>
                  <span>
                    {battle.passives.activeHeroineIds.map((heroineId) => heroines.find((heroine) => heroine.id === heroineId)?.name ?? heroineId).join(" · ")}
                  </span>
                  {battle.passives.triggeredHeroineIds.length > 0 && <small>Сработали: {battle.passives.triggeredHeroineIds.length}</small>}
                  {battle.passives.counterCharges > 0 && <small>Контратаки: {battle.passives.counterCharges}</small>}
                  {battle.passives.irisAdaptation && <small>Адаптация Ирис: {archetypeLabels[battle.passives.irisAdaptation]}</small>}
                </div>
              )}

              <div className="pile-row">
                <span>Колода {battle.drawPile.length}</span>
                <span>Сброс {battle.discardPile.length}</span>
                <span>Исчерпано {battle.exhausted.length}</span>
                <span>Ход {battle.turn}</span>
              </div>

              {activeActTwoContract && (
                <ActTwoCombatBrief
                  contract={activeActTwoContract}
                  prepChoice={activeActTwoPrepChoice}
                  reward={activeReward}
                  account={account}
                />
              )}
              {activeActTwoMiniBoss && (
                <ActTwoMiniBossCombatBrief
                  miniBoss={activeActTwoMiniBoss}
                  routeConsequences={actTwoRouteConsequences}
                  routeEventEffects={actTwoRouteEventEffects}
                  account={account}
                  battle={battle}
                />
              )}
              {activeActThreeDive && (
                <ActThreeDiveCombatBrief
                  dive={activeActThreeDive}
                  battle={battle}
                />
              )}
              {activeActThreeBoss && (
                <ActThreeBossCombatBrief
                  boss={activeActThreeBoss}
                  battle={battle}
                  routeEffects={actThreeRouteEffects}
                />
              )}
              {activeActFourNode && (
                <ActFourCombatBrief
                  node={activeActFourNode}
                  battle={battle}
                />
              )}
              {activeActFourBoss && (
                <ActFourBossCombatBrief
                  boss={activeActFourBoss}
                  battle={battle}
                />
              )}

              {battle.phase === "player" && combatMoment && <CombatClimaxPanel moment={combatMoment} />}

              {intent &&
                (combatMoment ? (
                  <CombatOutcomePanel battle={battle} moment={combatMoment} />
                ) : (
                  <CombatTacticsPanel battle={battle} intent={intent} enemy={enemy} />
                ))}

              <div className="combat-log" aria-live="polite">
                {battle.log.map((line, index) => (
                  <span key={`${line}-${index}`}>{line}</span>
                ))}
              </div>

              {battle.phase === "lost" && (
                <button className="primary-action" onClick={onRetry} type="button">
                  <RotateCcw size={18} aria-hidden />
                  Повторить бой
                </button>
              )}

              {battle.phase === "won" && (
                <div
                  className={`reward-panel ${activeActThreeDive ? "act-three-reward-panel" : ""} ${activeActThreeBoss ? "act-three-boss-reward-panel" : ""} ${activeActFourNode ? "act-four-reward-panel" : ""} ${activeActFourBoss ? "act-four-boss-reward-panel" : ""}`}
                  data-tutorial-target="reward"
                  tabIndex={-1}
                  data-act-three-node-id={activeActThreeDive?.id ?? ""}
                  data-act-three-dive-id={activeActThreeDive?.id ?? ""}
                  data-act-three-boss-id={activeActThreeBoss?.id ?? ""}
                  data-act-four-node-id={activeActFourNode?.id ?? ""}
                  data-act-four-boss-id={activeActFourBoss?.id ?? ""}
                  data-boss-id={activeActThreeBoss?.enemyId ?? ""}
                  data-act-four-boss-enemy-id={activeActFourBoss?.enemyId ?? ""}
                >
                  <VictoryRewardStage reward={activeReward} options={rewardOptions} />
                  <div>
                    <p className="eyebrow">Награда</p>
                    <strong>
                      {formatReward(activeReward)}
                    </strong>
                  </div>
                  {rewardOptions.length > 0 ? (
                    <div className="reward-options">
                      {rewardOptions.map((card) => (
                        <RewardCardButton key={card.id} card={card} onChoose={() => onClaimReward(card.id)} />
                      ))}
                    </div>
                  ) : (
                    <button className="primary-action" onClick={() => onClaimReward()} type="button">
                      <Wallet size={18} aria-hidden />
                      Забрать
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {battle && battle.phase === "player" && (
        <div className="hand-band" data-tutorial-target="hand" tabIndex={-1}>
          {battle.hand.map((combatCard) => {
            const card = getCard(combatCard.cardId);
            const cost = getCardCost(combatCard);
            const disabled = battle.phase !== "player" || cost > battle.energy;
            return (
              <button
                key={combatCard.instanceId}
                className={`combat-card ${card.rarity} ${disabled ? "disabled" : ""}`}
                onClick={() => onPlayCard(combatCard.instanceId)}
                disabled={disabled}
                data-card-type={card.type}
                data-tutorial-eligible={Boolean(card.type === "attack" || card.attack || card.burn || card.block || card.heal || card.weak)}
                type="button"
              >
                <img className="combat-card-art" src={cardArtSrc(card)} alt="" loading="lazy" />
                <span className="card-cost">{cost}</span>
                <span className="card-name">{card.name}</span>
                <span className="card-type">{cardTypeLabels[card.type]}</span>
                <span className="card-text">{card.text}</span>
              </button>
            );
          })}
          {battle.phase === "player" && (
            <button className="hand-action-button" onClick={onEndTurn} data-tutorial-target="end-turn" type="button">
              <Zap size={18} aria-hidden />
              <strong>Завершить ход</strong>
              <span>Ответ врага и новая рука</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function WorldBriefingPanel() {
  return (
    <section className="world-briefing-panel" aria-label="Кто мы и зачем сражаемся">
      {worldBriefing.map((item) => (
        <article key={item.label}>
          <strong>{item.label}</strong>
          <span>{item.text}</span>
        </article>
      ))}
    </section>
  );
}

function GuidedCoachPanel({ account, currentNode }: { account: AccountState; currentNode: CampaignNode }) {
  const hasPlayedCard = account.stats.cardsPlayed > 0;
  const hasWonBattle = account.stats.battlesWon > 0;
  const hasChosenReward = account.campaignIndex >= 3 || Object.keys(account.cardInventory).length > 5;
  const actComplete = account.completedNodes.includes(campaignNodes[campaignNodes.length - 1].id);
  const steps = [
    {
      title: "Понять ставку сцены",
      text: `${currentNode.district}: ${currentNode.scene.stakes}`,
      done: account.campaignIndex > 0 || hasWonBattle
    },
    {
      title: "Сыграть карту по намерению",
      text: "Смотри HP, энергию, щит и намерение врага перед кликом по карте.",
      done: hasPlayedCard
    },
    {
      title: "Забрать награду в колоду",
      text: "Новые карты меняют стиль боя; после выбора проверь их в коллекции.",
      done: hasChosenReward
    },
    {
      title: "Доказать маршрут Act I",
      text: "10 узлов - первый акт; после босса откроется Небесный вокзал.",
      done: actComplete
    }
  ];
  const activeIndex = Math.max(0, steps.findIndex((step) => !step.done));
  const nextStep = steps[activeIndex] ?? steps[steps.length - 1];

  return (
    <section className="guided-coach-panel" aria-label="Пошаговый куратор">
      <div className="coach-brief">
        <p className="eyebrow">Куратор ведет</p>
        <h3>{actComplete ? "Act I доказан. Следующий урок - экономика и Act II." : nextStep.title}</h3>
        <p>
          {actComplete
            ? "Теперь проверь, куда тратить валюты, какие награды честно ускоряют рост и что остается косметикой."
            : nextStep.text}
        </p>
      </div>
      <div className="coach-steps">
        {steps.map((step, index) => (
          <span key={step.title} className={`coach-step ${step.done ? "done" : index === activeIndex ? "active" : ""}`}>
            {step.done ? <CheckCircle2 size={18} aria-hidden /> : <span>{index + 1}</span>}
            <strong>{step.title}</strong>
          </span>
        ))}
      </div>
    </section>
  );
}

function CampaignRoadmap({ currentIndex }: { currentIndex: number }) {
  const activeAct = currentIndex < campaignNodes.length ? 0 : Math.min(campaignRoadmap.length - 1, Math.floor(currentIndex / campaignNodes.length));
  return (
    <section className="campaign-roadmap" aria-label="Дорожная карта кампании">
      {campaignRoadmap.map((act, index) => (
        <article key={act.title} className={index === activeAct ? "active" : ""}>
          <span>{act.title}</span>
          <strong>{act.location}</strong>
          <small>{act.detail}</small>
        </article>
      ))}
    </section>
  );
}

function ActClearedPanel({
  account,
  recentContract,
  recentPrepChoice,
  recentMiniBossResult,
  recentActThreeDive,
  recentActThreeBossResult,
  recentActFourNode,
  recentActFourBossResult,
  routeConsequences,
  routeEventEffects,
  pendingRouteEvent,
  miniBossUnlocked,
  pendingActThreeRouteEvent,
  actThreeRouteEffects,
  actThreeBossUnlocked,
  actFourBossUnlocked,
  onResolveActTwoContract,
  onResolveActTwoRouteEvent,
  onStartActTwoMiniBoss,
  onStartActThreeDive,
  onResolveActThreeRouteEvent,
  onStartActThreeBoss,
  onStartActFourNode,
  onStartActFourBoss
}: {
  account: AccountState;
  recentContract: ActTwoContract | null;
  recentPrepChoice: ActTwoPrepChoice | null;
  recentMiniBossResult: boolean;
  recentActThreeDive: ActThreeDive | null;
  recentActThreeBossResult: boolean;
  recentActFourNode: ActFourNode | null;
  recentActFourBossResult: boolean;
  routeConsequences: ReturnType<typeof summarizeActTwoRouteConsequences>;
  routeEventEffects: ReturnType<typeof summarizeActTwoRouteEventEffects>;
  pendingRouteEvent: ActTwoRouteEvent | null;
  miniBossUnlocked: boolean;
  pendingActThreeRouteEvent: ActThreeRouteEvent | null;
  actThreeRouteEffects: ReturnType<typeof summarizeActThreeRouteEffects>;
  actThreeBossUnlocked: boolean;
  actFourBossUnlocked: boolean;
  onResolveActTwoContract: (contractId: string) => void;
  onResolveActTwoRouteEvent: (eventId: string, choiceId: string) => void;
  onStartActTwoMiniBoss: () => void;
  onStartActThreeDive: (diveId: string) => void;
  onResolveActThreeRouteEvent: (eventId: string, choiceId: string) => void;
  onStartActThreeBoss: () => void;
  onStartActFourNode: (nodeId: string) => void;
  onStartActFourBoss: () => void;
}) {
  return (
    <section className="act-cleared-panel" aria-label="Акт завершен">
      <div className="act-cleared-copy">
        <p className="eyebrow">АКТ I ЗАВЕРШЕН</p>
        <h3>Сердце башни вернуло первые имена</h3>
        <p>
          Куратор и отряд удержали запись Астреи: Ночной Архив больше не может переписать победу в Садах памяти.
          Пустая Звезда открыла следующие маршруты, но Королева оставила в башне еще три закрытых контракта.
        </p>
      </div>
      <div className="act-cleared-stats">
        <span>
          Узлы <strong>{account.completedNodes.length}/{campaignNodes.length}</strong>
        </span>
        <span>
          Боссы <strong>{account.stats.bossesDefeated}</strong>
        </span>
        <span>
          Сигилы <strong>{account.memorySigils}</strong>
        </span>
      </div>
      {recentContract && recentPrepChoice && <ActTwoAftermathPanel contract={recentContract} prepChoice={recentPrepChoice} />}
      {recentMiniBossResult && <ActTwoMiniBossAftermathPanel />}
      {pendingRouteEvent && <ActTwoRouteEventPanel event={pendingRouteEvent} onChoose={onResolveActTwoRouteEvent} />}
      <ActTwoRouteLedgerPanel account={account} routeConsequences={routeConsequences} routeEventEffects={routeEventEffects} />
      <ActTwoContractsPanel account={account} onResolveContract={onResolveActTwoContract} />
      <ActTwoMiniBossPanel
        account={account}
        routeConsequences={routeConsequences}
        routeEventEffects={routeEventEffects}
        unlocked={miniBossUnlocked}
        onStart={onStartActTwoMiniBoss}
      />
      {recentActThreeDive && <ActThreeAftermathPanel dive={recentActThreeDive} />}
      <ActThreePanel account={account} onStartDive={onStartActThreeDive} />
      {pendingActThreeRouteEvent && <ActThreeRouteEventPanel event={pendingActThreeRouteEvent} onChoose={onResolveActThreeRouteEvent} />}
      <ActThreeRouteLedgerPanel account={account} routeEffects={actThreeRouteEffects} />
      <ActThreeBossPanel account={account} routeEffects={actThreeRouteEffects} unlocked={actThreeBossUnlocked} onStart={onStartActThreeBoss} />
      {recentActThreeBossResult && <ActThreeBossAftermathPanel boss={actThreeBoss} />}
      {recentActFourNode && <ActFourAftermathPanel node={recentActFourNode} />}
      <ActFourPanel account={account} onStartNode={onStartActFourNode} />
      <ActFourBossPanel account={account} unlocked={actFourBossUnlocked} onStart={onStartActFourBoss} />
      {recentActFourBossResult && <ActFourBossAftermathPanel boss={actFourBoss} />}
      <CampaignRoadmap
        currentIndex={
          campaignNodes.length *
          (account.actFourBossDefeated ? 4 : account.actThreeBossDefeated ? 3 : account.actTwoMiniBossDefeated ? 2 : 1)
        }
      />
    </section>
  );
}

function ActTwoRouteLedgerPanel({
  account,
  routeConsequences,
  routeEventEffects
}: {
  account: AccountState;
  routeConsequences: ReturnType<typeof summarizeActTwoRouteConsequences>;
  routeEventEffects: ReturnType<typeof summarizeActTwoRouteEventEffects>;
}) {
  return (
    <section
      className="act-two-route-ledger"
      data-ledger-count={account.actTwoPrepLedger.length}
      data-route-event-count={account.actTwoRouteEventLedger.length}
      aria-label="Ledger последствий Act II"
    >
      <div>
        <p className="eyebrow">Маршрутный ledger</p>
        <h3>Подготовки остаются в маршруте</h3>
      </div>
      <div className="act-two-ledger-grid">
        {account.actTwoPrepLedger.length === 0 ? (
          <span className="ledger-empty">Последствия появятся после первого закрытого рейса.</span>
        ) : (
          account.actTwoPrepLedger.map((entry) => {
            const contract = actTwoContracts.find((candidate) => candidate.id === entry.contractId);
            const prep = actTwoPrepChoices.find((choice) => choice.id === entry.prepChoiceId);
            return (
              <article
                key={`${entry.contractId}-${entry.prepChoiceId}`}
                className="act-two-ledger-entry"
                data-contract-id={entry.contractId}
                data-prep-choice-id={entry.prepChoiceId}
                data-consequence-id={entry.consequenceId}
              >
                <strong>{prep?.consequence.title ?? entry.title}</strong>
                <span>{contract?.district ?? "Станция"}: {entry.title}</span>
                <small>{prep?.consequence.combatEffect}</small>
              </article>
            );
          })
        )}
      </div>
      {routeConsequences.length > 0 && (
        <div className="act-two-route-effects">
          {routeConsequences.map((entry) => (
            <span key={entry.consequenceId} data-consequence-id={entry.consequenceId}>
              {entry.title} x{entry.count}: {entry.text}
            </span>
          ))}
        </div>
      )}
      <div className="act-two-ledger-grid">
        {account.actTwoRouteEventLedger.length === 0 ? (
          <span className="ledger-empty">Развилки между станциями появятся после закрытия первого рейса.</span>
        ) : (
          account.actTwoRouteEventLedger.map((entry) => {
            const event = actTwoRouteEvents.find((candidate) => candidate.id === entry.eventId);
            const choice = event?.choices.find((candidate) => candidate.id === entry.choiceId);
            return (
              <article
                key={`${entry.eventId}-${entry.choiceId}`}
                className="act-two-ledger-entry act-two-route-event-ledger-entry"
                data-route-event-id={entry.eventId}
                data-route-event-choice-id={entry.choiceId}
                data-route-event-effect-id={entry.effectId}
                data-target-id={entry.targetId}
              >
                <strong>{event?.title ?? "Развилка маршрута"}</strong>
                <span>{entry.title}</span>
                <small>{choice?.effectPreview}</small>
              </article>
            );
          })
        )}
      </div>
      {routeEventEffects.length > 0 && (
        <div className="act-two-route-effects act-two-route-event-effects">
          {routeEventEffects.map((entry) => (
            <span key={entry.effectId} data-route-event-effect-id={entry.effectId}>
              {entry.title} x{entry.count}: {entry.text}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function ActTwoRouteEventPanel({
  event,
  onChoose
}: {
  event: ActTwoRouteEvent;
  onChoose: (eventId: string, choiceId: string) => void;
}) {
  const heroine = heroines.find((entry) => entry.id === event.heroineId) ?? heroines[0];
  return (
    <section
      className="act-two-route-event-panel"
      data-route-event-id={event.id}
      data-after-contract-id={event.afterContractId}
      data-target-id={event.targetId}
      data-choice-count={event.choices.length}
      style={accentStyle(heroine.accent)}
      aria-label="Развилка маршрута Act II"
    >
      <div className="act-two-story-beat">
        <div className="story-portrait-frame">
          <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
          <span aria-hidden />
        </div>
        <div className="story-scene-copy">
          <p className="eyebrow">{event.mood}</p>
          <h3>{event.title}</h3>
          <blockquote>{event.line}</blockquote>
          <p>{event.stakes}</p>
        </div>
      </div>
      <div className="act-two-route-event-grid">
        {event.choices.map((choice) => (
          <article
            key={choice.id}
            className="act-two-route-event-choice"
            data-route-event-choice-id={choice.id}
            data-choice-id={choice.id}
            data-route-event-effect-id={choice.effectId}
            data-effect-id={choice.effectId}
            data-target-id={event.targetId}
          >
            <p className="eyebrow">{event.district}</p>
            <h4>{choice.title}</h4>
            <p>{choice.description}</p>
            <strong>{choice.effectPreview}</strong>
            <span>{formatReward(choice.reward)}</span>
            <button className="primary-action" type="button" onClick={() => onChoose(event.id, choice.id)}>
              <Ticket size={18} aria-hidden />
              Выбрать маршрут
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function ActTwoMiniBossPanel({
  account,
  routeConsequences,
  routeEventEffects,
  unlocked,
  onStart
}: {
  account: AccountState;
  routeConsequences: ReturnType<typeof summarizeActTwoRouteConsequences>;
  routeEventEffects: ReturnType<typeof summarizeActTwoRouteEventEffects>;
  unlocked: boolean;
  onStart: () => void;
}) {
  const heroine = heroines.find((entry) => entry.id === actTwoMiniBoss.heroineId) ?? heroines[0];
  const completedCount = new Set(account.completedActTwoContracts).size;
  const defeated = account.actTwoMiniBossDefeated;
  return (
    <section
      className={`act-two-mini-boss-panel ${unlocked ? "unlocked" : "locked"} ${defeated ? "completed" : ""}`}
      data-act-two-mini-boss-id={actTwoMiniBoss.id}
      data-enemy-id={actTwoMiniBoss.enemyId}
      data-unlocked={String(unlocked)}
      data-defeated={String(defeated)}
      data-completed-contracts={completedCount}
      data-required-contracts={actTwoMiniBoss.requiredContracts}
      data-ledger-count={account.actTwoPrepLedger.length}
      data-route-event-count={account.actTwoRouteEventLedger.length}
      data-required-route-events={actTwoRouteEvents.length}
      style={accentStyle(heroine.accent)}
      aria-label="Мини-босс Act II"
    >
      <div className="mini-boss-art">
        <EnemyPortrait enemy={getEnemy(actTwoMiniBoss.enemyId)} variant="preview" />
        <span aria-hidden />
      </div>
      <div className="mini-boss-copy">
        <p className="eyebrow">{actTwoMiniBoss.briefing.mood}</p>
        <h3>{actTwoMiniBoss.title}</h3>
        <blockquote>{actTwoMiniBoss.briefing.line}</blockquote>
        <p>{actTwoMiniBoss.briefing.stakes}</p>
        <div className="memory-rewrite-rule">
          <Ticket size={18} aria-hidden />
          <strong>{actTwoMiniBoss.modifier}</strong>
          <span>
            {routeConsequences.length > 0 ? routeConsequences.map((entry) => `${entry.title} x${entry.count}`).join(" / ") : "Ledger пуст: сначала закройте рейсы."}
            {routeEventEffects.length > 0 ? ` / Развилки: ${routeEventEffects.map((entry) => `${entry.title} x${entry.count}`).join(" / ")}` : ""}
          </span>
        </div>
      </div>
      <div className="mini-boss-action">
        <span>{formatReward(actTwoMiniBoss.reward)}</span>
        <button
          className={unlocked && !defeated ? "primary-action" : "disabled-action"}
          disabled={!unlocked || defeated}
          type="button"
          onClick={onStart}
        >
          <Swords size={18} aria-hidden />
          {defeated ? "Арбитр побежден" : unlocked ? "Начать арбитраж" : `Нужно ${actTwoMiniBoss.requiredContracts} печати и ${actTwoRouteEvents.length} развилки`}
        </button>
      </div>
    </section>
  );
}

function ActTwoMiniBossAftermathPanel() {
  const heroine = heroines.find((entry) => entry.id === actTwoMiniBoss.heroineId) ?? heroines[0];
  return (
    <section
      className="act-two-mini-boss-aftermath"
      data-act-two-mini-boss-id={actTwoMiniBoss.id}
      style={accentStyle(heroine.accent)}
      aria-label="Итог мини-босса Act II"
    >
      <EnemyPortrait enemy={getEnemy(actTwoMiniBoss.enemyId)} variant="preview" />
      <div>
        <p className="eyebrow">{actTwoMiniBoss.aftermath.mood}</p>
        <h3>{actTwoMiniBoss.title}</h3>
        <blockquote>{actTwoMiniBoss.aftermath.line}</blockquote>
        <p>{actTwoMiniBoss.aftermath.stakes}</p>
      </div>
    </section>
  );
}

function ActThreePanel({ account, onStartDive }: { account: AccountState; onStartDive: (diveId: string) => void }) {
  const unlocked = account.actTwoMiniBossDefeated;
  const completed = new Set(account.completedActThreeDives);
  return (
    <section
      className={`act-three-panel ${unlocked ? "unlocked" : "locked"}`}
      data-act-three-id="underwater_archive"
      data-unlocked={String(unlocked)}
      data-act-two-mini-boss-defeated={String(account.actTwoMiniBossDefeated)}
      data-required-boss-id={actTwoMiniBoss.id}
      data-node-count={actThreeDives.length}
      data-completed-dives={account.completedActThreeDives.length}
      aria-label="Act III Подводный архив"
    >
      <div className="act-three-heading">
        <div>
          <p className="eyebrow">ACT III: Подводный архив</p>
          <h3>{unlocked ? "Первый зал открыт после вердикта Арбитра" : "Курс вниз закрыт до финала Act II"}</h3>
          <p>
            Под Садами памяти лежит затонувший город записей. Здесь бой проверяет не только урон, но и способность удерживать купол
            щитом под давлением глубины.
          </p>
        </div>
        <span className="act-three-progress">
          {completed.size}/{actThreeDives.length} dives
        </span>
      </div>
      <div className="act-three-grid">
        {actThreeDives.map((dive) => {
          const heroine = heroines.find((entry) => entry.id === dive.heroineId) ?? heroines[0];
          const enemy = getEnemy(dive.enemyId);
          const isCompleted = completed.has(dive.id);
          const canStart = canStartActThreeDive(account, dive);
          const waitingForPreviousDive = Boolean(dive.requiredDiveId && !completed.has(dive.requiredDiveId));
          return (
            <article
              key={dive.id}
              className={`act-three-node act-three-dive-card ${isCompleted ? "completed" : ""} ${canStart ? "available" : "locked"}`}
              data-act-three-node-id={dive.id}
              data-act-three-dive-id={dive.id}
              data-enemy-id={dive.enemyId}
              data-rule-id={dive.rule}
              data-dive-rule={dive.rule}
              data-unlocked={String(canStart)}
              data-completed={String(isCompleted)}
              data-required-gate={actTwoMiniBoss.id}
              data-required-dive-id={dive.requiredDiveId ?? ""}
              style={accentStyle(heroine.accent)}
            >
              <div className="act-three-node-art">
                <EnemyPortrait enemy={enemy} variant="preview" />
                <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
              </div>
              <div className="act-three-node-copy">
                <p className="eyebrow">{dive.briefing.mood}</p>
                <h4>{dive.title}</h4>
                <blockquote>{dive.briefing.line}</blockquote>
                <p>{dive.premise}</p>
                <div className="memory-rewrite-rule act-three-rule">
                  <Shield size={18} aria-hidden />
                  <strong>{dive.combatRule.title}</strong>
                  <span>{dive.combatRule.effect}</span>
                </div>
              </div>
              <div className="act-three-node-footer">
                <span>{formatReward(dive.reward)}</span>
                {dive.requiredDiveId && !completed.has(dive.requiredDiveId) && (
                  <small>Сначала закрыть: {actThreeDives.find((entry) => entry.id === dive.requiredDiveId)?.title ?? dive.requiredDiveId}</small>
                )}
                <button
                  className={canStart ? "primary-action" : "disabled-action"}
                  disabled={!canStart}
                  type="button"
                  onClick={() => onStartDive(dive.id)}
                >
                  <Swords size={18} aria-hidden />
                  {isCompleted
                    ? "Погружение закрыто"
                    : canStart
                      ? "Начать погружение"
                      : waitingForPreviousDive
                        ? "Нужен предыдущий dive"
                        : "Нужен вердикт Арбитра"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ActThreeRouteEventPanel({
  event,
  onChoose
}: {
  event: ActThreeRouteEvent;
  onChoose: (eventId: string, choiceId: string) => void;
}) {
  const heroine = heroines.find((entry) => entry.id === event.heroineId) ?? heroines[0];
  return (
    <section
      className="act-three-route-event-panel"
      data-act-three-route-event-id={event.id}
      data-route-event-id={event.id}
      data-required-dives={event.requiredDiveIds.join(",")}
      data-choice-count={event.choices.length}
      style={accentStyle(heroine.accent)}
      aria-label="Развилка маршрута Act III"
    >
      <div className="act-three-route-story">
        <div className="story-portrait-frame">
          <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
          <span aria-hidden />
        </div>
        <div className="story-scene-copy">
          <p className="eyebrow">{event.mood}</p>
          <h3>{event.title}</h3>
          <blockquote>{event.line}</blockquote>
          <p>{event.stakes}</p>
        </div>
      </div>
      <div className="act-three-route-choice-grid">
        {event.choices.map((choice) => (
          <article
            key={choice.id}
            className="act-three-route-choice"
            data-act-three-route-choice-id={choice.id}
            data-route-event-choice-id={choice.id}
            data-choice-id={choice.id}
            data-act-three-route-effect-id={choice.effectId}
            data-route-event-effect-id={choice.effectId}
            data-effect-id={choice.effectId}
          >
            <p className="eyebrow">{event.district}</p>
            <h4>{choice.title}</h4>
            <p>{choice.description}</p>
            <strong>{choice.effectPreview}</strong>
            <span>{formatReward(choice.reward)}</span>
            <button className="primary-action" type="button" onClick={() => onChoose(event.id, choice.id)}>
              <Ticket size={18} aria-hidden />
              Выбрать правду
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function ActThreeRouteLedgerPanel({
  account,
  routeEffects
}: {
  account: AccountState;
  routeEffects: ReturnType<typeof summarizeActThreeRouteEffects>;
}) {
  return (
    <section
      className="act-three-route-ledger"
      data-route-event-count={account.actThreeRouteEventLedger.length}
      data-route-effects={routeEffects.map((entry) => entry.effectId).join(",")}
      aria-label="Ledger последствий Act III"
    >
      <div>
        <p className="eyebrow">Ledger Нижнего купола</p>
        <h3>Выбор финала сохраняется в маршруте</h3>
      </div>
      <div className="act-three-ledger-grid">
        {account.actThreeRouteEventLedger.length === 0 ? (
          <span className="ledger-empty">Финальная правда появится после трех погружений Подводного архива.</span>
        ) : (
          account.actThreeRouteEventLedger.map((entry) => {
            const choice = actThreeRouteEvent.choices.find((candidate) => candidate.id === entry.choiceId);
            return (
              <article
                key={`${entry.eventId}-${entry.choiceId}`}
                className="act-three-ledger-entry"
                data-act-three-route-event-id={entry.eventId}
                data-route-event-id={entry.eventId}
                data-act-three-route-choice-id={entry.choiceId}
                data-route-event-choice-id={entry.choiceId}
                data-act-three-route-effect-id={entry.effectId}
                data-route-event-effect-id={entry.effectId}
              >
                <strong>{entry.title}</strong>
                <span>{choice?.effectPreview ?? "Финальный босс изменит старт боя."}</span>
                <small>{routeEffects.find((effect) => effect.effectId === entry.effectId)?.text}</small>
              </article>
            );
          })
        )}
      </div>
      {routeEffects.length > 0 && (
        <div className="act-three-route-effects">
          {routeEffects.map((entry) => (
            <span key={entry.effectId} data-act-three-route-effect-id={entry.effectId} data-route-event-effect-id={entry.effectId}>
              {entry.title}: {entry.text}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function ActThreeBossPanel({
  account,
  routeEffects,
  unlocked,
  onStart
}: {
  account: AccountState;
  routeEffects: ReturnType<typeof summarizeActThreeRouteEffects>;
  unlocked: boolean;
  onStart: () => void;
}) {
  const heroine = heroines.find((entry) => entry.id === actThreeBoss.heroineId) ?? heroines[0];
  const completedDives = new Set(account.completedActThreeDives).size;
  const defeated = account.actThreeBossDefeated;
  const allDivesComplete = completedDives >= actThreeBoss.requiredDiveIds.length;
  const routeResolved = account.actThreeRouteEventLedger.some((entry) => entry.eventId === actThreeBoss.requiredRouteEventId);
  const disabledText = !allDivesComplete
    ? `Нужно ${actThreeBoss.requiredDiveIds.length} dives`
    : !routeResolved
      ? "Нужен выбор Нижнего купола"
      : "Финал закрыт";
  return (
    <section
      className={`act-three-boss-panel ${unlocked ? "unlocked" : "locked"} ${defeated ? "completed" : ""}`}
      data-act-three-boss-id={actThreeBoss.id}
      data-boss-id={actThreeBoss.enemyId}
      data-unlocked={String(unlocked)}
      data-defeated={String(defeated)}
      data-completed-dives={completedDives}
      data-required-dives={actThreeBoss.requiredDiveIds.length}
      data-route-event-count={account.actThreeRouteEventLedger.length}
      data-required-route-event-id={actThreeBoss.requiredRouteEventId}
      data-route-effects={routeEffects.map((entry) => entry.effectId).join(",")}
      style={accentStyle(heroine.accent)}
      aria-label="Финальный босс Act III"
    >
      <div className="mini-boss-art">
        <EnemyPortrait enemy={getEnemy(actThreeBoss.enemyId)} variant="preview" />
        <span aria-hidden />
      </div>
      <div className="mini-boss-copy">
        <p className="eyebrow">{actThreeBoss.briefing.mood}</p>
        <h3>{actThreeBoss.title}</h3>
        <blockquote>{actThreeBoss.briefing.line}</blockquote>
        <p>{actThreeBoss.briefing.stakes}</p>
        <div className="memory-rewrite-rule act-three-rule">
          <Sparkles size={18} aria-hidden />
          <strong>{actThreeBoss.modifier}</strong>
          <span>{routeEffects.length > 0 ? routeEffects.map((entry) => entry.text).join(" / ") : "Сначала выберите правду Нижнего купола."}</span>
        </div>
      </div>
      <div className="mini-boss-action">
        <span>{formatReward(actThreeBoss.reward)}</span>
        <button
          className={unlocked && !defeated ? "primary-action" : "disabled-action"}
          disabled={!unlocked || defeated}
          type="button"
          onClick={onStart}
        >
          <Swords size={18} aria-hidden />
          {defeated ? "Сердце побеждено" : unlocked ? "Начать финал" : disabledText}
        </button>
      </div>
    </section>
  );
}

function ActThreeDiveCombatBrief({ dive, battle }: { dive: ActThreeDive; battle: CombatState }) {
  const ruleTriggered = battle.log.some((line) => line.includes(dive.combatRule.title));
  const ruleStats =
    dive.rule === "oxygen-debt"
      ? [
          ["Кислород", `+${ACT_THREE_OXYGEN_SHIELD} щита врагу`],
          ["Энергия сейчас", String(battle.energy)],
          ["Фокус", String(battle.playerFocus)]
        ]
      : dive.rule === "focus-echo"
        ? [
            ["Эхо", `${ACT_THREE_FOCUS_ECHO_DAMAGE} урона`],
            ["Порог", `${ACT_THREE_FOCUS_THRESHOLD} Фокуса`],
            ["Фокус сейчас", String(battle.playerFocus)]
          ]
        : [
            ["Давление", `-${ACT_THREE_PRESSURE_DAMAGE} HP`],
            ["Щит сейчас", String(battle.shield)],
            ["Ход", String(battle.turn)]
          ];
  return (
    <div
      className="act-three-combat-brief"
      data-act-three-node-id={dive.id}
      data-act-three-dive-id={dive.id}
      data-enemy-id={dive.enemyId}
      data-rule-id={dive.rule}
      data-dive-rule={dive.rule}
      data-turn={battle.turn}
      data-rule-triggered={String(ruleTriggered)}
      data-depth-pressure={dive.rule === "pressure-tide" ? ACT_THREE_PRESSURE_DAMAGE : 0}
      data-oxygen-shield={dive.rule === "oxygen-debt" ? ACT_THREE_OXYGEN_SHIELD : 0}
      data-focus-echo-damage={dive.rule === "focus-echo" ? ACT_THREE_FOCUS_ECHO_DAMAGE : 0}
      data-focus-threshold={dive.rule === "focus-echo" ? ACT_THREE_FOCUS_THRESHOLD : 0}
      data-starting-shield={ACT_THREE_STARTING_SHIELD}
      data-player-hp={battle.playerHp}
      data-enemy-hp={battle.enemyHp}
      data-energy={battle.energy}
      data-shield={battle.shield}
      data-focus={battle.playerFocus}
      data-pressure-rule={dive.combatRule.effect}
      data-rule-effect={dive.combatRule.effect}
      aria-label="Правило Act III погружения"
    >
      <div>
        <p className="eyebrow">Act III правило боя</p>
        <strong>{dive.combatRule.title}</strong>
      </div>
      <p>{dive.modifier}</p>
      <div className="act-three-pressure-grid">
        {ruleStats.map(([label, value]) => (
          <span key={label}>
            {label} <strong>{value}</strong>
          </span>
        ))}
      </div>
      <small>{dive.payoff}</small>
      <span>{formatReward(dive.reward)}</span>
    </div>
  );
}

function ActThreeBossCombatBrief({
  boss,
  battle,
  routeEffects
}: {
  boss: ActThreeBossDefinition;
  battle: CombatState;
  routeEffects: ReturnType<typeof summarizeActThreeRouteEffects>;
}) {
  const currentPhase = boss.phaseRules.find((rule) => rule.id === battle.bossPhaseId) ?? boss.phaseRules[0];
  const phaseRulesText = boss.phaseRules.map((rule) => `${rule.id}:${Math.round(rule.threshold * 100)}%`).join(",");
  const routeEffectText = routeEffects.map((entry) => `${entry.title}: ${entry.text}`).join(" ");
  return (
    <div
      className="act-three-boss-combat-brief"
      data-act-three-boss-id={boss.id}
      data-boss-id={boss.enemyId}
      data-route-event-count={routeEffects.length}
      data-route-effects={routeEffects.map((entry) => entry.effectId).join(",")}
      data-route-effect-text={routeEffectText}
      data-boss-phase={battle.bossPhaseId ?? "descent"}
      data-boss-phase-triggered={(battle.bossPhaseTriggeredIds ?? []).join(",")}
      data-boss-phase-rules={phaseRulesText}
      data-player-hp={battle.playerHp}
      data-enemy-hp={battle.enemyHp}
      data-enemy-shield={battle.enemyShield}
      data-energy={battle.energy}
      data-focus={battle.playerFocus}
      aria-label="Правило финального босса Act III"
    >
      <div>
        <p className="eyebrow">Act III финал</p>
        <strong>{boss.modifier}</strong>
      </div>
      <p>{boss.payoff}</p>
      <div className="mini-boss-phase-brief" data-boss-phase={currentPhase.id}>
        <p className="eyebrow">Текущая фаза</p>
        <strong>{currentPhase.title}</strong>
        <span>{currentPhase.description}</span>
        <small>{currentPhase.effect}</small>
      </div>
      <div className="mini-boss-route-effects">
        {routeEffects.map((entry) => (
          <span key={entry.effectId} data-act-three-route-effect-id={entry.effectId} data-route-event-effect-id={entry.effectId}>
            {entry.title}: {entry.text}
          </span>
        ))}
      </div>
      <span>{formatReward(boss.reward)}</span>
    </div>
  );
}

function ActThreeAftermathPanel({ dive }: { dive: ActThreeDive }) {
  const heroine = heroines.find((entry) => entry.id === dive.heroineId) ?? heroines[0];
  return (
    <section
      className="act-three-aftermath-panel"
      data-act-three-node-id={dive.id}
      data-act-three-dive-id={dive.id}
      data-enemy-id={dive.enemyId}
      data-rule-id={dive.rule}
      style={accentStyle(heroine.accent)}
      aria-label="Итог Act III погружения"
    >
      <EnemyPortrait enemy={getEnemy(dive.enemyId)} variant="preview" />
      <div>
        <p className="eyebrow">{dive.aftermath.mood}</p>
        <h3>{dive.title}</h3>
        <blockquote>{dive.aftermath.line}</blockquote>
        <p>{dive.aftermath.stakes}</p>
      </div>
    </section>
  );
}

function ActThreeBossAftermathPanel({ boss }: { boss: ActThreeBossDefinition }) {
  const heroine = heroines.find((entry) => entry.id === boss.heroineId) ?? heroines[0];
  return (
    <section
      className="act-three-boss-aftermath-panel"
      data-act-three-boss-id={boss.id}
      data-boss-id={boss.enemyId}
      style={accentStyle(heroine.accent)}
      aria-label="Итог финала Act III"
    >
      <EnemyPortrait enemy={getEnemy(boss.enemyId)} variant="preview" />
      <div>
        <p className="eyebrow">{boss.aftermath.mood}</p>
        <h3>{boss.title}</h3>
        <blockquote>{boss.aftermath.line}</blockquote>
        <p>{boss.aftermath.stakes}</p>
      </div>
    </section>
  );
}

function ActFourPanel({ account, onStartNode }: { account: AccountState; onStartNode: (nodeId: string) => void }) {
  const unlocked = account.actThreeBossDefeated;
  const completed = new Set(account.completedActFourNodes);
  return (
    <section
      className={`act-four-panel ${unlocked ? "unlocked" : "locked"}`}
      data-act-four-id="comet_edge"
      data-unlocked={String(unlocked)}
      data-act-three-boss-defeated={String(account.actThreeBossDefeated)}
      data-required-boss-id={actThreeBoss.id}
      data-node-count={actFourNodes.length}
      data-completed-nodes={account.completedActFourNodes.length}
      aria-label="Act IV Кометный край"
    >
      <div className="act-four-hero">
        <div>
          <p className="eyebrow">ACT IV: Кометный край</p>
          <h3>{unlocked ? "Карта Нижнего купола вывела отряд к комете" : "Кометный край закрыт до финала Подводного архива"}</h3>
          <p>
            Здесь команда ищет человека до легенды Пустой Звезды. Бои проверяют Горение, темп энергии и умение направлять метеоры, а не просто добивать врага.
          </p>
        </div>
        <span className="act-four-progress">
          {completed.size}/{actFourNodes.length} routes
        </span>
      </div>
      <div className="act-four-grid">
        {actFourNodes.map((node) => {
          const heroine = heroines.find((entry) => entry.id === node.heroineId) ?? heroines[0];
          const enemy = getEnemy(node.enemyId);
          const isCompleted = completed.has(node.id);
          const canStart = canStartActFourNode(account, node);
          const waitingForPreviousNode = Boolean(node.requiredNodeId && !completed.has(node.requiredNodeId));
          return (
            <article
              key={node.id}
              className={`act-four-node ${isCompleted ? "completed" : ""} ${canStart ? "available" : "locked"}`}
              data-act-four-node-id={node.id}
              data-enemy-id={node.enemyId}
              data-rule-id={node.rule}
              data-act-four-rule={node.rule}
              data-unlocked={String(canStart)}
              data-completed={String(isCompleted)}
              data-required-gate={actThreeBoss.id}
              data-required-node-id={node.requiredNodeId ?? ""}
              style={accentStyle(heroine.accent)}
            >
              <div className="act-four-node-art">
                <EnemyPortrait enemy={enemy} variant="preview" />
                <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
              </div>
              <div className="act-four-node-copy">
                <p className="eyebrow">{node.briefing.mood}</p>
                <h4>{node.title}</h4>
                <blockquote>{node.briefing.line}</blockquote>
                <p>{node.premise}</p>
                <div className="memory-rewrite-rule act-four-rule">
                  <Zap size={18} aria-hidden />
                  <strong>{node.combatRule.title}</strong>
                  <span>{node.combatRule.effect}</span>
                </div>
              </div>
              <div className="act-four-node-footer">
                <span>{formatReward(node.reward)}</span>
                {node.requiredNodeId && !completed.has(node.requiredNodeId) && (
                  <small>Сначала закрыть: {actFourNodes.find((entry) => entry.id === node.requiredNodeId)?.title ?? node.requiredNodeId}</small>
                )}
                <button
                  className={canStart ? "primary-action" : "disabled-action"}
                  disabled={!canStart}
                  type="button"
                  onClick={() => onStartNode(node.id)}
                >
                  <Swords size={18} aria-hidden />
                  {isCompleted
                    ? "Маршрут закрыт"
                    : canStart
                      ? "Начать маршрут"
                      : waitingForPreviousNode
                        ? "Нужна первая орбита"
                        : "Нужен финал Act III"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ActFourBossPanel({
  account,
  unlocked,
  onStart
}: {
  account: AccountState;
  unlocked: boolean;
  onStart: () => void;
}) {
  const heroine = heroines.find((entry) => entry.id === actFourBoss.heroineId) ?? heroines[0];
  const completedNodes = new Set(account.completedActFourNodes).size;
  const defeated = account.actFourBossDefeated;
  const disabledText = completedNodes < actFourBoss.requiredNodeIds.length ? `Нужно ${actFourBoss.requiredNodeIds.length} маршрута` : "Финал закрыт";
  return (
    <section
      className={`act-four-boss-panel ${unlocked ? "unlocked" : "locked"} ${defeated ? "completed" : ""}`}
      data-act-four-boss-id={actFourBoss.id}
      data-boss-id={actFourBoss.enemyId}
      data-unlocked={String(unlocked)}
      data-defeated={String(defeated)}
      data-completed-nodes={completedNodes}
      data-required-nodes={actFourBoss.requiredNodeIds.length}
      style={accentStyle(heroine.accent)}
      aria-label="Финальный босс Act IV"
    >
      <div className="mini-boss-art">
        <EnemyPortrait enemy={getEnemy(actFourBoss.enemyId)} variant="preview" />
        <span aria-hidden />
      </div>
      <div className="mini-boss-copy">
        <p className="eyebrow">{actFourBoss.briefing.mood}</p>
        <h3>{actFourBoss.title}</h3>
        <blockquote>{actFourBoss.briefing.line}</blockquote>
        <p>{actFourBoss.briefing.stakes}</p>
        <div className="memory-rewrite-rule act-four-rule">
          <Sparkles size={18} aria-hidden />
          <strong>{actFourBoss.modifier}</strong>
          <span>{actFourBoss.payoff}</span>
        </div>
      </div>
      <div className="mini-boss-action">
        <span>{formatReward(actFourBoss.reward)}</span>
        <button
          className={unlocked && !defeated ? "primary-action" : "disabled-action"}
          disabled={!unlocked || defeated}
          type="button"
          onClick={onStart}
        >
          <Swords size={18} aria-hidden />
          {defeated ? "Сестра побеждена" : unlocked ? "Начать ядро кометы" : disabledText}
        </button>
      </div>
    </section>
  );
}

function ActFourCombatBrief({ node, battle }: { node: ActFourNode; battle: CombatState }) {
  const ruleTriggered = battle.log.some((line) => line.includes(node.combatRule.title));
  const stats =
    node.rule === "meteor-countdown"
      ? [
          ["Метеор", `${ACT_FOUR_METEOR_DAMAGE} урона`],
          ["Щит без огня", `+${ACT_FOUR_METEOR_SHIELD}`],
          ["Горение врага", String(battle.enemyBurn)]
        ]
      : [
          ["Попутный жар", `+${ACT_FOUR_TAILWIND_BURN} Горения`],
          ["Фокус", `+${ACT_FOUR_TAILWIND_FOCUS}`],
          ["Энергия сейчас", String(battle.energy)]
        ];
  return (
    <div
      className="act-four-combat-brief"
      data-act-four-node-id={node.id}
      data-enemy-id={node.enemyId}
      data-rule-id={node.rule}
      data-act-four-rule={node.rule}
      data-turn={battle.turn}
      data-rule-triggered={String(ruleTriggered)}
      data-meteor-damage={node.rule === "meteor-countdown" ? ACT_FOUR_METEOR_DAMAGE : 0}
      data-meteor-shield={node.rule === "meteor-countdown" ? ACT_FOUR_METEOR_SHIELD : 0}
      data-tailwind-burn={node.rule === "tailwind-burn" ? ACT_FOUR_TAILWIND_BURN : 0}
      data-tailwind-focus={node.rule === "tailwind-burn" ? ACT_FOUR_TAILWIND_FOCUS : 0}
      data-starting-shield={ACT_FOUR_STARTING_SHIELD}
      data-starting-energy={ACT_FOUR_STARTING_ENERGY}
      data-player-hp={battle.playerHp}
      data-enemy-hp={battle.enemyHp}
      data-enemy-shield={battle.enemyShield}
      data-enemy-burn={battle.enemyBurn}
      data-energy={battle.energy}
      data-shield={battle.shield}
      data-focus={battle.playerFocus}
      data-rule-effect={node.combatRule.effect}
      aria-label="Правило Act IV маршрута"
    >
      <div>
        <p className="eyebrow">Act IV правило боя</p>
        <strong>{node.combatRule.title}</strong>
      </div>
      <p>{node.modifier}</p>
      <div className="act-four-rule-grid">
        {stats.map(([label, value]) => (
          <span key={label}>
            {label} <strong>{value}</strong>
          </span>
        ))}
      </div>
      <small>{node.payoff}</small>
      <span>{formatReward(node.reward)}</span>
    </div>
  );
}

function ActFourBossCombatBrief({ boss, battle }: { boss: ActFourBossDefinition; battle: CombatState }) {
  const currentPhase = boss.phaseRules.find((rule) => rule.id === battle.bossPhaseId) ?? boss.phaseRules[0];
  const phaseRulesText = boss.phaseRules.map((rule) => `${rule.id}:${Math.round(rule.threshold * 100)}%`).join(",");
  return (
    <div
      className="act-four-boss-combat-brief"
      data-act-four-boss-id={boss.id}
      data-boss-id={boss.enemyId}
      data-boss-phase={battle.bossPhaseId ?? "approach"}
      data-boss-phase-triggered={(battle.bossPhaseTriggeredIds ?? []).join(",")}
      data-boss-phase-rules={phaseRulesText}
      data-player-hp={battle.playerHp}
      data-enemy-hp={battle.enemyHp}
      data-enemy-shield={battle.enemyShield}
      data-enemy-burn={battle.enemyBurn}
      data-energy={battle.energy}
      data-focus={battle.playerFocus}
      data-starting-shield={ACT_FOUR_BOSS_STARTING_SHIELD}
      data-starting-burn={ACT_FOUR_BOSS_STARTING_BURN}
      aria-label="Правило финального босса Act IV"
    >
      <div>
        <p className="eyebrow">Act IV финал</p>
        <strong>{boss.modifier}</strong>
      </div>
      <p>{boss.payoff}</p>
      <div className="mini-boss-phase-brief" data-boss-phase={currentPhase.id}>
        <p className="eyebrow">Текущая фаза</p>
        <strong>{currentPhase.title}</strong>
        <span>{currentPhase.description}</span>
        <small>{currentPhase.effect}</small>
      </div>
      <span>{formatReward(boss.reward)}</span>
    </div>
  );
}

function ActFourAftermathPanel({ node }: { node: ActFourNode }) {
  const heroine = heroines.find((entry) => entry.id === node.heroineId) ?? heroines[0];
  return (
    <section
      className="act-four-aftermath-panel"
      data-act-four-node-id={node.id}
      data-enemy-id={node.enemyId}
      data-rule-id={node.rule}
      style={accentStyle(heroine.accent)}
      aria-label="Итог Act IV маршрута"
    >
      <EnemyPortrait enemy={getEnemy(node.enemyId)} variant="preview" />
      <div>
        <p className="eyebrow">{node.aftermath.mood}</p>
        <h3>{node.title}</h3>
        <blockquote>{node.aftermath.line}</blockquote>
        <p>{node.aftermath.stakes}</p>
      </div>
    </section>
  );
}

function ActFourBossAftermathPanel({ boss }: { boss: ActFourBossDefinition }) {
  const heroine = heroines.find((entry) => entry.id === boss.heroineId) ?? heroines[0];
  return (
    <section
      className="act-four-boss-aftermath-panel"
      data-act-four-boss-id={boss.id}
      data-boss-id={boss.enemyId}
      style={accentStyle(heroine.accent)}
      aria-label="Итог финала Act IV"
    >
      <EnemyPortrait enemy={getEnemy(boss.enemyId)} variant="preview" />
      <div>
        <p className="eyebrow">{boss.aftermath.mood}</p>
        <h3>{boss.title}</h3>
        <blockquote>{boss.aftermath.line}</blockquote>
        <p>{boss.aftermath.stakes}</p>
      </div>
    </section>
  );
}

function ActTwoPrepPanel({
  contract,
  onBegin,
  onCancel
}: {
  contract: ActTwoContract;
  onBegin: (contractId: string, prepChoiceId: string) => void;
  onCancel: () => void;
}) {
  const heroine = heroines.find((entry) => entry.id === contract.heroineId) ?? heroines[0];
  return (
    <section
      className="act-two-prep-panel"
      data-contract-id={contract.id}
      data-contract-rule={contract.rule}
      data-contract-title={contract.title}
      style={accentStyle(heroine.accent)}
      aria-label="Подготовка Act II контракта"
    >
      <div className="act-two-story-beat">
        <div className="story-portrait-frame">
          <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
          <span aria-hidden />
        </div>
        <div className="story-scene-copy">
          <p className="eyebrow">{contract.briefing.mood}</p>
          <h3>{contract.title}</h3>
          <blockquote>{contract.briefing.line}</blockquote>
          <p>{contract.briefing.stakes}</p>
          <div className="memory-rewrite-rule">
            <Ticket size={18} aria-hidden />
            <strong>{contract.modifier}</strong>
            <span>{contract.premise}</span>
          </div>
        </div>
      </div>
      <div className="act-two-prep-grid">
        {actTwoPrepChoices.map((choice) => {
          const reward = getActTwoReward(contract, choice);
          return (
            <article
              key={choice.id}
              className="act-two-prep-choice"
              data-prep-choice-id={choice.id}
            >
              <p className="eyebrow">{choice.intent}</p>
              <h4>{choice.title}</h4>
              <p>{choice.description}</p>
              <small>{choice.combatPreview}</small>
              <strong>{choice.rewardPreview}</strong>
              <span>{formatReward(reward)}</span>
              <button className="primary-action" type="button" onClick={() => onBegin(contract.id, choice.id)}>
                <Swords size={18} aria-hidden />
                Начать рейс
              </button>
            </article>
          );
        })}
      </div>
      <button className="ghost-action" type="button" onClick={onCancel}>
        Назад к маршруту
      </button>
    </section>
  );
}

function ActTwoAftermathPanel({ contract, prepChoice }: { contract: ActTwoContract; prepChoice: ActTwoPrepChoice }) {
  const heroine = heroines.find((entry) => entry.id === contract.heroineId) ?? heroines[0];
  return (
    <section
      className="act-two-aftermath-panel"
      data-contract-id={contract.id}
      data-prep-choice-id={prepChoice.id}
      style={accentStyle(heroine.accent)}
      aria-label="Итог Act II контракта"
    >
      <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
      <div>
        <p className="eyebrow">{contract.aftermath.mood}</p>
        <h3>{heroine.name}</h3>
        <blockquote>{contract.aftermath.line}</blockquote>
        <p>{contract.aftermath.stakes}</p>
        <span>Выбранный маршрут: {prepChoice.title}</span>
      </div>
    </section>
  );
}

function ActTwoContractsPanel({
  account,
  onResolveContract
}: {
  account: AccountState;
  onResolveContract: (contractId: string) => void;
}) {
  const completedContracts = new Set(account.completedActTwoContracts);

  return (
    <section className="act-two-panel" aria-label="Контракты Act II">
      <div className="act-two-heading">
        <div>
          <p className="eyebrow">ACT II ОТКРЫТ</p>
          <h3>Небесный вокзал принимает первые рейсы</h3>
          <p>После Садов памяти отряд выходит из башни в город маршрутов: здесь победы уже спорят с расписанием, билетами и ценой забытых имен.</p>
        </div>
        <span className="act-two-progress">
          {completedContracts.size}/{actTwoContracts.length} закрыто
        </span>
      </div>
      <ActTwoRouteMap completedContracts={completedContracts} miniBossDefeated={account.actTwoMiniBossDefeated} />
      <div className="act-two-grid">
        {actTwoContracts.map((contract) => {
          const completed = completedContracts.has(contract.id);
          const requiredEvent = actTwoRouteEvents.find((event) => event.targetId === contract.id);
          const routeEventResolved = requiredEvent ? account.actTwoRouteEventLedger.some((entry) => entry.eventId === requiredEvent.id) : true;
          const canStart = canStartActTwoContract(account, contract, actTwoRouteEvents);
          const heroine = heroines.find((entry) => entry.id === contract.heroineId) ?? heroines[0];

          return (
            <article
              key={contract.id}
              className={`act-two-contract ${completed ? "completed" : ""} ${!completed && !canStart ? "route-locked" : ""}`}
              data-contract-id={contract.id}
              data-contract-rule={contract.rule}
              data-contract-title={contract.title}
              data-route-event-required={String(Boolean(requiredEvent))}
              data-route-event-resolved={String(routeEventResolved)}
              style={accentStyle(heroine.accent)}
            >
              <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
              <div className="act-two-contract-copy">
                <span className={`card-rarity ${heroine.rarity}`}>{contract.district}</span>
                <h4>{contract.title}</h4>
                <p>{contract.premise}</p>
                <small>{contract.modifier}</small>
                <strong>{contract.payoff}</strong>
              </div>
              <div className="act-two-contract-footer">
                <span>{formatReward(contract.reward)}</span>
                <button
                  className={completed || !canStart ? "disabled-action" : "primary-action"}
                  disabled={completed || !canStart}
                  onClick={() => onResolveContract(contract.id)}
                  type="button"
                >
                  <Ticket size={18} aria-hidden />
                  {completed ? "Контракт закрыт" : canStart ? "Подготовить рейс" : "Нужна развилка"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ActTwoRouteMap({ completedContracts, miniBossDefeated }: { completedContracts: Set<string>; miniBossDefeated: boolean }) {
  const allClosed = completedContracts.size >= actTwoContracts.length;
  const routeStops = [
    {
      id: "act2_arrival",
      title: "Прибытие",
      subtitle: "вокзал открыт",
      status: "done"
    },
    ...actTwoContracts.map((contract, index) => ({
      id: contract.id,
      title: `${index + 1}. ${contract.district}`,
      subtitle: contract.rule === "time-tax" ? "время" : contract.rule === "speed-shield" ? "скорость" : "память",
      status: completedContracts.has(contract.id) ? "done" : "open"
    })),
    {
      id: actTwoMiniBoss.id,
      title: "Арбитр вокзала",
      subtitle: miniBossDefeated ? "маршрут признан" : allClosed ? "арбитраж открыт" : "ждет 3 печати",
      status: miniBossDefeated ? "done" : allClosed ? "open" : "locked"
    },
    {
      id: "act3_gate",
      title: "Ворота Act III",
      subtitle: miniBossDefeated ? "курс найден" : "нужен вердикт",
      status: miniBossDefeated ? "done" : "locked"
    }
  ];

  return (
    <div className="act-two-route-map" aria-label="Маршрут Act II">
      <div className="act-two-route-line" aria-hidden />
      {routeStops.map((stop) => (
        <div key={stop.id} className={`act-two-route-stop ${stop.status}`}>
          <span>{stop.status === "done" ? <CheckCircle2 size={18} aria-hidden /> : stop.status === "locked" ? <Layers size={18} aria-hidden /> : <Ticket size={18} aria-hidden />}</span>
          <strong>{stop.title}</strong>
          <small>{stop.subtitle}</small>
        </div>
      ))}
    </div>
  );
}

function ActTwoCombatBrief({
  contract,
  prepChoice,
  reward,
  account
}: {
  contract: ActTwoContract;
  prepChoice: ActTwoPrepChoice | null;
  reward: RewardBundle;
  account: AccountState;
}) {
  const heroine = heroines.find((entry) => entry.id === contract.heroineId) ?? heroines[0];
  const routeEventsForContract = account.actTwoRouteEventLedger.filter((entry) => entry.targetId === contract.id);
  const routeEventText = routeEventsForContract.map((entry) => `${entry.title}: ${entry.effectId}`).join(" / ");
  return (
    <div
      className="act-two-combat-brief"
      data-contract-id={contract.id}
      data-contract-rule={contract.rule}
      data-contract-title={contract.title}
      data-prep-choice-id={prepChoice?.id ?? ""}
      data-route-event-count={routeEventsForContract.length}
      data-route-event-effects={routeEventText}
      style={accentStyle(heroine.accent)}
      aria-label="Правило Act II контракта"
    >
      <div>
        <p className="eyebrow">Act II правило боя</p>
        <strong>{contract.modifier}</strong>
      </div>
      {prepChoice && (
        <div>
          <p className="eyebrow">Выбранный маршрут</p>
          <strong>{prepChoice.title}: {prepChoice.combatPreview}</strong>
        </div>
      )}
      {routeEventsForContract.length > 0 && (
        <div>
          <p className="eyebrow">Развилка маршрута</p>
          <strong>{routeEventText}</strong>
        </div>
      )}
      <p>{contract.payoff}</p>
      <span>{formatReward(reward)}</span>
    </div>
  );
}

function ActTwoMiniBossCombatBrief({
  miniBoss,
  routeConsequences,
  routeEventEffects,
  account,
  battle
}: {
  miniBoss: ActTwoMiniBossDefinition;
  routeConsequences: ReturnType<typeof summarizeActTwoRouteConsequences>;
  routeEventEffects: ReturnType<typeof summarizeActTwoRouteEventEffects>;
  account: AccountState;
  battle: CombatState;
}) {
  const routeEffectText = routeConsequences.map((entry) => `${entry.title} x${entry.count}: ${entry.text}`).join(" ");
  const routeEventText = routeEventEffects.map((entry) => `${entry.title} x${entry.count}: ${entry.text}`).join(" ");
  const currentPhase = miniBoss.phaseRules.find((rule) => rule.id === battle.bossPhaseId) ?? miniBoss.phaseRules[0];
  const phaseRulesText = miniBoss.phaseRules.map((rule) => `${rule.id}:${Math.round(rule.threshold * 100)}%`).join(",");
  return (
    <div
      className="act-two-mini-boss-combat-brief"
      data-act-two-mini-boss-id={miniBoss.id}
      data-boss-id={miniBoss.enemyId}
      data-ledger-count={account.actTwoPrepLedger.length}
      data-route-event-count={account.actTwoRouteEventLedger.length}
      data-prep-choice-ids={account.actTwoPrepLedger.map((entry) => entry.prepChoiceId).join(",")}
      data-route-effects={routeEffectText}
      data-route-event-effects={routeEventText}
      data-boss-phase={battle.bossPhaseId ?? "opening"}
      data-boss-phase-triggered={(battle.bossPhaseTriggeredIds ?? []).join(",")}
      data-boss-phase-rules={phaseRulesText}
      aria-label="Правило мини-босса Act II"
    >
      <div>
        <p className="eyebrow">Act II финал</p>
        <strong>{miniBoss.modifier}</strong>
      </div>
      <p>{miniBoss.payoff}</p>
      <div className="mini-boss-phase-brief" data-boss-phase={currentPhase.id}>
        <p className="eyebrow">Текущая фаза</p>
        <strong>{currentPhase.title}</strong>
        <span>{currentPhase.description}</span>
        <small>{currentPhase.effect}</small>
      </div>
      <div className="mini-boss-route-effects">
        {routeConsequences.map((entry) => (
          <span key={entry.consequenceId} data-consequence-id={entry.consequenceId}>
            {entry.title} x{entry.count}: {entry.text}
          </span>
        ))}
        {routeEventEffects.map((entry) => (
          <span key={entry.effectId} data-route-event-effect-id={entry.effectId}>
            {entry.title} x{entry.count}: {entry.text}
          </span>
        ))}
      </div>
      <span>{formatReward(miniBoss.reward)}</span>
    </div>
  );
}

function VictoryRewardStage({ reward, options }: { reward: RewardBundle; options: CardDefinition[] }) {
  const featured = options[0] ?? cards.find((card) => card.id === "empty_star") ?? cards[0];
  return (
    <div className="victory-reward-stage" aria-hidden>
      <div className="victory-burst">
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index} style={victoryShardStyle(index)} />
        ))}
      </div>
      <div className="reward-orbit">
        <Sparkles size={18} aria-hidden />
      </div>
      <img className="victory-card-preview" src={cardArtSrc(featured)} alt="" loading="lazy" />
      <div className="victory-spoils">
        <span>+{reward.stella}</span>
        <span>{reward.crystals ? `+${reward.crystals}` : reward.tickets ? `+${reward.tickets}` : "+карта"}</span>
        <span>{reward.memorySigils ? `+${reward.memorySigils}` : reward.exp ? `+${reward.exp}` : "+опыт"}</span>
      </div>
    </div>
  );
}

function victoryShardStyle(index: number): CSSProperties {
  const angle = index * 36;
  const radius = 34 + (index % 4) * 9;
  return {
    "--angle": `${angle}deg`,
    "--radius": `${radius}px`,
    "--delay": `${index * 42}ms`
  } as CSSProperties;
}

function RewardCardButton({ card, onChoose }: { card: CardDefinition; onChoose: () => void }) {
  return (
    <button className={`reward-card ${card.rarity}`} onClick={onChoose} type="button">
      <img className="reward-card-art" src={cardArtSrc(card)} alt="" loading="lazy" />
      <span className={`card-rarity ${card.rarity}`}>{card.rarity}</span>
      <strong>{card.name}</strong>
      <small>{card.text}</small>
    </button>
  );
}

function CampaignStoreSummary({
  account,
  node,
  enemy
}: {
  account: AccountState;
  node: CampaignNode;
  enemy: ReturnType<typeof getEnemy> | null;
}) {
  return (
    <div className="campaign-store-summary">
      <div>
        <p className="eyebrow">Маршрут акта</p>
        <h3>От рынка к сердцу башни</h3>
        <p>Каждый узел добавляет карту, сцену или риск. Память Астреи меняется после решений отряда.</p>
      </div>
      <div className="campaign-store-metrics">
        <span>
          Узел <strong>{Math.min(account.campaignIndex + 1, campaignNodes.length)}/{campaignNodes.length}</strong>
        </span>
        <span>
          Тип <strong>{node.kind === "battle" ? "Бой" : node.kind === "event" ? "Событие" : "Босс"}</strong>
        </span>
        <span>
          Угроза <strong>{enemy ? `${enemy.hp} ОЗ` : "выбор"}</strong>
        </span>
      </div>
    </div>
  );
}

function CombatStoreShowcase({
  battle,
  enemy,
  intent,
  moment
}: {
  battle: CombatState;
  enemy: ReturnType<typeof getEnemy>;
  intent: ReturnType<typeof getIntent> | null;
  moment: CombatMoment;
}) {
  const first = moment.chain[0] ?? "Слабое место";
  const second = moment.chain[1] ?? "Лунный Разрез";
  const incoming = intent ? (intent.damage ?? 0) * (intent.hits ?? 1) : 0;
  const damage = moment.damage > 0 ? moment.damage : 18;
  const beforeHp = Math.min(enemy.hp, battle.enemyHp + damage);
  const beforeHpPercent = `${Math.max(0, Math.min(100, (beforeHp / enemy.hp) * 100))}%`;
  const afterHpPercent = `${Math.max(0, Math.min(100, (battle.enemyHp / enemy.hp) * 100))}%`;
  const playedCards = moment.chain
    .map((cardName) => cards.find((card) => card.name === cardName))
    .filter((card): card is CardDefinition => Boolean(card));
  const selectedCard = playedCards[playedCards.length - 1] ?? cards.find((card) => card.name === second) ?? playedCards[0];
  const remainingCards = battle.hand.map((combatCard) => getCard(combatCard.cardId)).slice(0, 3);
  return (
    <article className="combat-store-showcase" style={accentStyle(enemy.accent)}>
      <div className="combat-store-copy">
        <p className="eyebrow">Критический выбор</p>
        <h2>Сломай фазу сейчас</h2>
        <p>Выбранная карта пробивает босса до ответа.</p>
        {selectedCard && (
          <div className="selected-card-spotlight">
            <CombatStoreCard card={selectedCard} label="выбрана" played selected />
            <div>
              <p className="eyebrow">Наведение</p>
              <strong>{damage} урона</strong>
              <span>{beforeHp} {"->"} {battle.enemyHp} HP босса</span>
            </div>
          </div>
        )}
        <div className="combat-store-signals" aria-label="Короткие боевые сигналы">
          <span>
            Твой удар <strong>{damage}</strong>
          </span>
          <span>
            Босс ответит <strong>{incoming > 0 ? incoming : "позже"}</strong>
          </span>
          <span className="reward">
            Фаза <strong>сломана</strong>
          </span>
        </div>
        <div className="combat-store-chain compact" aria-label="Сыгранная цепочка">
          <div>
            <span>1</span>
            <strong>{first}</strong>
            <small>слабость</small>
          </div>
          <div>
            <span>2</span>
            <strong>{second}</strong>
            <small>удар</small>
          </div>
          <div className="impact">
            <span>3</span>
            <strong>Фаза</strong>
            <small>окно победы</small>
          </div>
        </div>
      </div>
      <div className="combat-store-boss">
        <img src={assetPath(`assets/enemies/${enemy.id}.png`)} alt="" loading="lazy" />
        <div className="combat-boss-hp" aria-label="Здоровье босса до и после удара">
          <span>
            До <strong>{beforeHp}</strong>
            <i style={{ width: beforeHpPercent }} />
          </span>
          <span className="after">
            После <strong>{battle.enemyHp}</strong>
            <i style={{ width: afterHpPercent }} />
          </span>
        </div>
        <span className="impact-flare" aria-hidden />
        <span className="targeting-beam" aria-hidden />
        <span className="target-reticle" aria-hidden />
        <div className="combat-store-burst">
          <strong>СЛОМ ФАЗЫ</strong>
          <span>Босс открыт для добивания</span>
        </div>
      </div>
      <div className="combat-store-decision">
        <div className="store-hand-panel">
          <div className="store-panel-heading">
            <p className="eyebrow">Рука</p>
            <strong>выбрана {selectedCard?.name ?? second}</strong>
          </div>
          <div className="store-combat-hand">
            {playedCards.map((card, index) => (
              <CombatStoreCard
                key={`played-${card.id}-${index}`}
                card={card}
                label={index === playedCards.length - 1 ? "выбрана" : "подготовка"}
                played
                selected={index === playedCards.length - 1}
              />
            ))}
            {remainingCards.map((card, index) => (
              <CombatStoreCard key={`hand-${card.id}-${index}`} card={card} label={index === 0 ? "следом" : cardTypeLabels[card.type]} />
            ))}
          </div>
        </div>
        <div className="store-forecast-panel">
          <div className="store-panel-heading">
            <p className="eyebrow">После клика</p>
            <strong>Фаза сломана</strong>
          </div>
          <div className="store-forecast-grid">
            <span>
              Энергия <strong>{battle.energy}</strong>
            </span>
            <span>
              Босс <strong>{battle.enemyHp} HP</strong>
            </span>
            <span>
              Ответ <strong>{incoming > 0 ? incoming : "нет"}</strong>
            </span>
          </div>
          <p>Окно добивания открыто. Следующая карта решает бой.</p>
          <div className="store-result-line">
            <strong>{moment.damage > 0 ? `-${moment.damage} ОЗ` : moment.cardName}</strong>
            <span>{moment.chain.join(" + ")}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function CombatStoreCard({
  card,
  label,
  played = false,
  selected = false
}: {
  card: CardDefinition;
  label: string;
  played?: boolean;
  selected?: boolean;
}) {
  return (
    <div className={`store-combat-card ${card.rarity} ${played ? "played" : ""} ${selected ? "selected" : ""}`}>
      <span className="card-rarity">{card.rarity}</span>
      <strong>{card.name}</strong>
      <small>{label}</small>
      <p>{card.text}</p>
      <b>{card.cost}</b>
    </div>
  );
}

function EnemyPortrait({ enemy, variant }: { enemy: ReturnType<typeof getEnemy>; variant: "preview" | "combat" }) {
  return (
    <div className={`enemy-art-shell ${variant}`}>
      <img className="enemy-art" src={assetPath(`assets/enemies/${enemy.id}.png`)} alt={enemy.name} loading="lazy" />
      <span className="enemy-art-glow" aria-hidden />
    </div>
  );
}

function StoryScenePanel({ node }: { node: CampaignNode }) {
  const heroine = heroines.find((entry) => entry.id === node.scene.heroineId) ?? heroines[0];
  return (
    <div className="story-scene-panel" style={accentStyle(heroine.accent)} data-tutorial-target="story" tabIndex={-1}>
      <div className="story-portrait-frame">
        <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
        <span aria-hidden />
      </div>
      <div className="story-scene-copy">
        <p className="eyebrow">{node.scene.mood}</p>
        <h3>{heroine.name}</h3>
        <blockquote>{node.scene.line}</blockquote>
        <p>{node.story}</p>
        <div className="story-stakes">
          <Shield size={16} aria-hidden />
          <span>{node.scene.stakes}</span>
        </div>
        <div className="story-choice-row">
          {node.scene.choices.map((choice) => (
            <span key={choice}>{choice}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ConfrontationScene({
  node,
  enemy,
  onStart
}: {
  node: CampaignNode;
  enemy: ReturnType<typeof getEnemy>;
  onStart: () => void;
}) {
  const heroine = heroines.find((entry) => entry.id === node.scene.heroineId) ?? heroines[0];
  return (
    <div className="confrontation-scene" style={accentStyle(heroine.accent)} data-tutorial-target="battle" tabIndex={-1}>
      <div className="confrontation-character heroine-side">
        <img src={heroinePortraitSrc(heroine.id)} alt="" loading="lazy" />
        <span>{heroine.name}</span>
      </div>
      <div className="confrontation-dialogue">
        <p className="eyebrow">Ночной Архив переписал исход</p>
        <h2>{node.title}</h2>
        <blockquote>{node.scene.line}</blockquote>
        <p>{node.scene.stakes}</p>
        <div className="memory-rewrite-rule">
          <Sparkles size={18} aria-hidden />
          <strong>Механика акта:</strong>
          <span>если команда теряет темп, победа превращается в чужое воспоминание.</span>
        </div>
        <div className="confrontation-stakes-row" aria-label="Ставки сцены">
          <span>
            <strong>Ирис удерживает запись</strong>
            <small>маршрут, союзники, выбранная победа</small>
          </span>
          <span>
            <strong>Королева стирает исход</strong>
            <small>через 2 хода память станет ложной</small>
          </span>
        </div>
        <div className="confrontation-actions">
          {node.scene.choices.map((choice, index) => (
            <button key={choice} className={index === 0 ? "primary-action" : "secondary-action"} onClick={onStart} type="button">
              {choice}
            </button>
          ))}
        </div>
      </div>
      <div className="confrontation-character boss-side" style={accentStyle(enemy.accent)}>
        <EnemyPortrait enemy={enemy} variant="combat" />
        <span>{enemy.name}</span>
      </div>
    </div>
  );
}

function CombatResultMoment({ moment }: { moment: CombatMoment }) {
  const chainLabel = `ЦЕПЬ x${moment.chain.length}`;
  return (
    <div className={`combat-result-moment ${moment.finisher ? "finisher" : ""} ${moment.damage >= 12 ? "impact" : ""}`}>
      <div className="result-burst">
        <span>{chainLabel}</span>
        <strong>{moment.damage > 0 ? `-${moment.damage}` : moment.blockGained > 0 ? `+${moment.blockGained}` : moment.cardName}</strong>
        <small>{moment.headline}</small>
      </div>
      <div className="result-details">
        <div className="result-chain">
          {moment.chain.map((cardName, index) => (
            <span key={`${cardName}-${index}`}>{cardName}</span>
          ))}
        </div>
        <div className="result-tags">
          {moment.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function CombatClimaxPanel({ moment }: { moment: CombatMoment }) {
  const first = moment.chain[0] ?? moment.cardName;
  const second = moment.chain[1] ?? moment.cardName;
  return (
    <div className="combat-climax-panel">
      <div className="climax-step">
        <span>1</span>
        <strong>{first}</strong>
        <small>вскрыть слабость</small>
      </div>
      <div className="climax-step">
        <span>2</span>
        <strong>{second}</strong>
        <small>тяжелый удар</small>
      </div>
      <div className="climax-step payoff">
        <span>3</span>
        <strong>{moment.damage > 0 ? `-${moment.damage} ОЗ` : moment.headline}</strong>
        <small>{moment.damage >= 12 ? "слом фазы" : moment.comboBonus ? "комбо x1.25" : "закрепить темп"}</small>
      </div>
    </div>
  );
}

function RouteMap({ account }: { account: AccountState }) {
  return (
    <div className="route-map" aria-label="Маршрут акта">
      {campaignNodes.map((node, index) => {
        const isCurrent = index === Math.min(account.campaignIndex, campaignNodes.length - 1);
        const isCompleted = account.completedNodes.includes(node.id);
        return (
          <div
            key={node.id}
            className={`route-node ${node.kind} ${isCurrent ? "current" : ""} ${isCompleted ? "completed" : ""}`}
            title={node.title}
          >
            <span>{index + 1}</span>
          </div>
        );
      })}
    </div>
  );
}

function ResetConfirmDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogFocus<HTMLElement>(onCancel);
  return (
    <div className="modal-backdrop reset-confirm-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section ref={dialogRef} className="reset-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="reset-confirm-title" tabIndex={-1}>
        <p className="eyebrow">Защита сохранения</p>
        <h2 id="reset-confirm-title">Сбросить весь локальный прогресс?</h2>
        <p>Кампания, коллекция, валюта и настройки вернутся к начальному состоянию. После сброса появится кнопка отмены.</p>
        <div className="reset-confirm-actions">
          <button className="secondary-action" type="button" onClick={onCancel}>Оставить прогресс</button>
          <button className="danger-action" type="button" onClick={onConfirm}>Сбросить прогресс</button>
        </div>
      </section>
    </div>
  );
}

function MissionsView({
  account,
  onClaimDailyLogin,
  onClaimDailyQuest,
  onClaimQuest,
  onOpenTab
}: {
  account: AccountState;
  onClaimDailyLogin: () => void;
  onClaimDailyQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onOpenTab: (tab: TabId) => void;
}) {
  const claimed = account.claimedQuestIds.length;
  return (
    <section className="missions-layout">
      <DailyMissionsPanel account={account} onClaimDailyLogin={onClaimDailyLogin} onClaimDailyQuest={onClaimDailyQuest} />
      <EconomyPlannerPanel account={account} onOpenTab={onOpenTab} />
      <div className="lore-panel">
        <p className="eyebrow">Задания куратора</p>
        <h2>{claimed}/{questDefinitions.length} закрыто</h2>
        <p>
          Задания дают мягкую валюту, кристаллы и опыт аккаунта за естественную игру. Они не требуют
          платных покупок и не привязаны к ежедневному входу.
        </p>
      </div>
      <div className="quest-grid">
        {questDefinitions.map((quest) => {
          const progress = questProgress(account, quest);
          const isClaimed = account.claimedQuestIds.includes(quest.id);
          const canClaim = canClaimQuest(account, quest);
          return (
            <article key={quest.id} className={`quest-card ${isClaimed ? "claimed" : ""}`}>
              <div>
                <p className="eyebrow">{metricLabel(quest.metric)}</p>
                <h3>{quest.title}</h3>
                <p>{quest.description}</p>
              </div>
              <Meter value={Math.min(progress, quest.target)} max={quest.target} tone="ally" />
              <div className="quest-footer">
                <span>
                  {Math.min(progress, quest.target)}/{quest.target}
                </span>
                <strong>{formatReward(quest.reward)}</strong>
              </div>
              <button
                className={canClaim ? "primary-action" : "disabled-action"}
                disabled={!canClaim}
                onClick={() => onClaimQuest(quest.id)}
                type="button"
              >
                <Trophy size={18} aria-hidden />
                {isClaimed ? "Получено" : "Забрать"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function EconomyPlannerPanel({ account, onOpenTab }: { account: AccountState; onOpenTab: (tab: TabId) => void }) {
  const upgradeTargetId = Object.keys(account.collection)[0] ?? "yuna";
  const upgradeTarget = heroines.find((heroine) => heroine.id === upgradeTargetId) ?? heroines[0];
  const targetLevel = account.collection[upgradeTarget.id]?.level ?? 1;
  const upgradeCost = heroUpgradeCost(targetLevel);
  const canUpgradeNow = account.stella >= upgradeCost.stella && account.memorySigils >= upgradeCost.memorySigils;
  const canSummonNow = account.tickets > 0 || account.crystals >= ROLL_COST;
  const nextQuest = questDefinitions.find((quest) => !account.claimedQuestIds.includes(quest.id));
  const nextQuestProgress = nextQuest ? questProgress(account, nextQuest) : 0;

  const decisions = [
    {
      title: canUpgradeNow ? `Улучшить ${upgradeTarget.name}` : `Копить на ${upgradeTarget.name}`,
      text: `${account.stella}/${upgradeCost.stella} стелл, ${account.memorySigils}/${upgradeCost.memorySigils} сигилов. Боевой рост без покупки.`,
      icon: Shield,
      tab: "collection" as TabId,
      ready: canUpgradeNow
    },
    {
      title: canSummonNow ? "Сделать честный призыв" : "Сохранить кристаллы",
      text: account.tickets > 0 ? `${account.tickets} билет(а) тратятся раньше кристаллов.` : `${account.crystals}/${ROLL_COST} кристаллов до одного призыва.`,
      icon: Ticket,
      tab: "summon" as TabId,
      ready: canSummonNow
    },
    {
      title: nextQuest ? `Закрыть: ${nextQuest.title}` : "Цепочка заданий закрыта",
      text: nextQuest ? `${Math.min(nextQuestProgress, nextQuest.target)}/${nextQuest.target}: ${formatReward(nextQuest.reward)}.` : "Дальше рост идет через операции, сезон и Act II.",
      icon: Trophy,
      tab: "missions" as TabId,
      ready: Boolean(nextQuest && canClaimQuest(account, nextQuest))
    },
    {
      title: "Проверить сезон и операции",
      text: "Сезонный опыт идет от игры; premium остается preview и не дает обязательной силы.",
      icon: Swords,
      tab: "operations" as TabId,
      ready: account.stats.battlesWon > 0
    }
  ];

  return (
    <section className="economy-planner-panel" aria-label="План валют и решений">
      <div className="economy-planner-copy">
        <p className="eyebrow">План валют</p>
        <h2>Что делать с наградами сейчас</h2>
        <p>
          Экономика показывает действие до траты: стеллы растят героинь, билеты берегут кристаллы,
          сигилы закрывают поздние улучшения, а покупки остаются косметикой и preview.
        </p>
        <CurrencyGuide />
      </div>
      <div className="economy-decision-grid">
        {decisions.map((decision) => {
          const Icon = decision.icon;
          return (
            <article key={decision.title} className={decision.ready ? "ready" : ""}>
              <div>
                <Icon size={20} aria-hidden />
                <strong>{decision.title}</strong>
              </div>
              <p>{decision.text}</p>
              <button className={decision.ready ? "primary-action" : "secondary-action"} onClick={() => onOpenTab(decision.tab)} type="button">
                <Sparkles size={18} aria-hidden />
                {decision.tab === "missions" ? "Остаться в заданиях" : `Открыть ${tabs.find((tab) => tab.id === decision.tab)?.labels.ru ?? "раздел"}`}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function DailyMissionsPanel({
  account,
  onClaimDailyLogin,
  onClaimDailyQuest
}: {
  account: AccountState;
  onClaimDailyLogin: () => void;
  onClaimDailyQuest: (questId: string) => void;
}) {
  const loginReward = currentDailyLoginReward(account);
  const canClaimLogin = canClaimDailyLogin(account);
  const completedDaily = dailyQuestDefinitions.filter((quest) => account.daily.claimedQuestIds.includes(quest.id)).length;
  const claimedLoginDays =
    account.daily.loginClaimed
      ? ((account.daily.streak - 1) % dailyLoginRewards.length) + 1
      : account.daily.streak % dailyLoginRewards.length;

  return (
    <div className="daily-grid">
      <article className="daily-checkin-card">
        <div className="daily-heading">
          <CalendarCheck size={22} aria-hidden />
          <div>
            <p className="eyebrow">Ежедневная смена</p>
            <h2>{account.daily.loginClaimed ? `${account.daily.streak} дней серии` : `День ${account.daily.streak + 1}`}</h2>
          </div>
        </div>
        <p>
          Сегодня: <strong>{loginReward.title}</strong> - {formatReward(loginReward.reward)}
        </p>
        <button
          className={canClaimLogin ? "primary-action" : "disabled-action"}
          disabled={!canClaimLogin}
          onClick={onClaimDailyLogin}
          type="button"
        >
          <Gift size={18} aria-hidden />
          {canClaimLogin ? "Забрать вход" : "Вход получен"}
        </button>
        <div className="daily-reward-track" aria-label="Недельная дорожка входа">
          {dailyLoginRewards.map((reward) => {
            const claimed = reward.day <= claimedLoginDays;
            const active = reward.day === loginReward.day;
            return (
              <span key={reward.day} className={`daily-reward-step ${claimed ? "claimed" : ""} ${active ? "active" : ""}`}>
                День {reward.day}
              </span>
            );
          })}
        </div>
      </article>

      <article className="daily-quest-panel">
        <div className="daily-heading">
          <Trophy size={22} aria-hidden />
          <div>
            <p className="eyebrow">Дневные цели</p>
            <h2>{completedDaily}/{dailyQuestDefinitions.length} закрыто</h2>
          </div>
        </div>
        <div className="daily-quest-list">
          {dailyQuestDefinitions.map((quest) => {
            const progress = dailyQuestProgress(account, quest);
            const isClaimed = account.daily.claimedQuestIds.includes(quest.id);
            const canClaim = canClaimDailyQuest(account, quest);
            return (
              <div key={quest.id} className={`daily-quest-row ${isClaimed ? "claimed" : ""}`}>
                <div>
                  <strong>{quest.title}</strong>
                  <small>{quest.description}</small>
                </div>
                <Meter value={Math.min(progress, quest.target)} max={quest.target} tone="ally" />
                <span>
                  {Math.min(progress, quest.target)}/{quest.target}
                </span>
                <button
                  className={canClaim ? "secondary-action" : "disabled-action"}
                  disabled={!canClaim}
                  onClick={() => onClaimDailyQuest(quest.id)}
                  type="button"
                >
                  {isClaimed ? "Получено" : "Забрать"}
                </button>
              </div>
            );
          })}
        </div>
      </article>
    </div>
  );
}

function OperationsView({
  account,
  onCompleteOperation
}: {
  account: AccountState;
  onCompleteOperation: (operation: OperationDefinition) => void;
}) {
  const power = rosterPower(account);
  const bestScore = account.stats.bestOperationScore;
  const latestOperation = account.operationHistory[0];
  const endgameUnlocked = operationDefinitions.filter((operation) => operation.endgame && isOperationUnlocked(account, operation)).length;
  return (
    <section
      className={`operations-layout ${latestOperation ? "has-payoff" : ""}`}
      data-operations-panel="true"
      data-operations-cleared={account.stats.operationsCleared}
      data-best-operation-score={bestScore}
      data-endgame-unlocked={endgameUnlocked}
    >
      {latestOperation && <OperationPayoffPanel entry={latestOperation} bestScore={bestScore} power={power} />}
      <div className="operations-overview">
        <div className="lore-panel operations-hero">
          <p className="eyebrow">Повторяемые разломы</p>
          <h2>Операции Астреи</h2>
          <p>
            Короткие вылазки для проверки коллекции и колоды после сюжетного маршрута. После Кометного края
            открываются эндгейм-операции: первый clear дает разовый бонус, повторы растят mastery rank и счет без платной силы.
          </p>
          <div className="operation-power">
            <span>
              Сила отряда <strong>{power}</strong>
            </span>
            <span>
              Лучший счет <strong>{bestScore}</strong>
            </span>
            <span>
              Закрыто <strong>{account.stats.operationsCleared}</strong>
            </span>
            <span>
              Эндгейм <strong>{endgameUnlocked}</strong>
            </span>
          </div>
        </div>

        <div className="operation-history-panel">
          <p className="eyebrow">История</p>
          <h3>Последние операции</h3>
          {account.operationHistory.length === 0 ? (
            <p>История появится после первой стабилизации разлома.</p>
          ) : (
            <div className="operation-history-list">
              {account.operationHistory.slice(0, 5).map((entry, index) => (
                <div key={`${entry.operationId}-${entry.at}-${index}`} className="operation-history-row">
                  <strong>{entry.title}</strong>
                  <span>{entry.score}</span>
                  <small>{entry.readiness}% готовности</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="operation-grid">
        {operationDefinitions.map((operation) => (
          <OperationCard
            key={operation.id}
            account={account}
            operation={operation}
            onCompleteOperation={onCompleteOperation}
          />
        ))}
      </div>
    </section>
  );
}

function OperationPayoffPanel({
  entry,
  bestScore,
  power
}: {
  entry: OperationHistoryEntry;
  bestScore: number;
  power: number;
}) {
  const rewardParts = formatReward(entry.reward).split(", ");
  const grade = entry.readiness >= 100 ? "S" : entry.readiness >= 82 ? "A" : "B";
  return (
    <article
      className={`operation-payoff-panel ${entry.endgame ? "endgame" : ""}`}
      data-operation-payoff="true"
      data-operation-id={entry.operationId}
      data-operation-rank={entry.rank ?? 1}
      data-operation-score={entry.score}
      data-operation-readiness={entry.readiness}
      data-operation-gate={entry.unlockGate ?? "start"}
      data-first-clear={entry.firstClear ? "true" : "false"}
      data-endgame={entry.endgame ? "true" : "false"}
    >
      <div className="operation-payoff-copy">
        <p className="eyebrow">{entry.endgame ? "Эндгейм-операция завершена" : "Операция завершена"}</p>
        <h2>Разлом стабилизирован</h2>
        <strong>{entry.title}</strong>
        <p>
          Отряд удержал район, забрал награду и поднял {entry.masteryLabel ?? "мастерство"} до ранга {entry.rank ?? 1}.
          {entry.firstClear ? " Первый clear выдал разовый бонус." : " Повтор усилил счет mastery bonus."}
        </p>
        <div className="operation-payoff-rewards" aria-label="Полученные награды операции">
          {rewardParts.map((part) => (
            <span key={part}>{part}</span>
          ))}
        </div>
        <div className="operation-loot-showcase" aria-label="Визуальная награда операции">
          <div className="loot-chest">
            <img className="loot-ambient-art" src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
            <Gift size={46} aria-hidden />
            <strong>Сундук разлома</strong>
            <small>стеллы, кристаллы, опыт</small>
            <div className="reward-token-row" aria-hidden>
              <b>+45</b>
              <b>+70</b>
              <b>+35</b>
            </div>
          </div>
          <div className="loot-card choice">
            <img className="loot-card-art" src={assetPath("assets/generated/starlit-covenant-key-art-codex.png")} alt="" loading="lazy" />
            <span>SSR</span>
            <strong>Выбор усиления</strong>
            <small>карта для комбо-колоды</small>
            <div className="mini-card-stack" aria-hidden>
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="loot-card ticket">
            <img className="loot-card-art" src={assetPath("assets/generated/starlit-covenant-enemy-sheet-codex.png")} alt="" loading="lazy" />
            <Ticket size={28} aria-hidden />
            <strong>Контракт отряда</strong>
            <small>билет без ожидания</small>
            <div className="ticket-prize-stack" aria-hidden>
              <i />
              <i />
            </div>
          </div>
        </div>
      </div>
      <div className="operation-payoff-score">
        <span className="operation-grade">{grade}</span>
        <div>
          <small>Оценка операции</small>
          <strong>{entry.score}</strong>
        </div>
        <div className="operation-payoff-metrics">
          <span>
            Готовность <strong>{entry.readiness}%</strong>
          </span>
          <span>
            Сила отряда <strong>{power}</strong>
          </span>
          <span>
            Лучший счет <strong>{bestScore}</strong>
          </span>
          <span>
            Ранг <strong>{entry.rank ?? 1}</strong>
          </span>
        </div>
        <div className="operation-progress-lane">
          <div>
            <small>Сезонный прогресс</small>
            <strong>+{entry.reward.exp ?? 0} опыта</strong>
          </div>
          <span aria-hidden>
            <i style={{ width: `${Math.min(100, Math.max(28, entry.readiness - 40))}%` }} />
          </span>
        </div>
        <div className="operation-payoff-unlocks">
          <span>Награда получена сразу</span>
          <span>Повтор доступен без ожидания</span>
          <span>Платная сила не требуется</span>
        </div>
        <div className="operation-reward-case">
          <div>
            <Gift size={28} aria-hidden />
            <strong>Сундук открыт</strong>
            <small>{formatReward(entry.reward)}</small>
          </div>
          <div>
            <img className="reward-case-card" src={assetPath("assets/heroines/iris.png")} alt="" loading="lazy" />
            <strong>SSR-выбор</strong>
            <small>сразу в библиотеку карт</small>
          </div>
          <div>
            <Sparkles size={28} aria-hidden />
            <strong>Эндгейм-цикл</strong>
            <small>сборка, награда, новый ранг {Math.max(entry.score + 120, bestScore + 120)}</small>
          </div>
        </div>
      </div>
    </article>
  );
}

function OperationCard({
  account,
  operation,
  onCompleteOperation
}: {
  account: AccountState;
  operation: OperationDefinition;
  onCompleteOperation: (operation: OperationDefinition) => void;
}) {
  const readiness = operationReadiness(account, operation);
  const score = operationScore(account, operation);
  const rewardScale = readiness >= 100 ? 100 : Math.max(55, Math.round((readiness / 130) * 100));
  const unlocked = isOperationUnlocked(account, operation);
  const rank = operationMasteryRank(account, operation);
  const firstClear = !account.completedOperations.includes(operation.id);
  return (
    <article
      className={`operation-card ${operation.threat} ${operation.endgame ? "endgame" : ""} ${unlocked ? "unlocked" : "locked"}`}
      data-operation-id={operation.id}
      data-operation-unlocked={unlocked ? "true" : "false"}
      data-operation-gate={operation.unlockGate ?? "start"}
      data-operation-endgame={operation.endgame ? "true" : "false"}
      data-operation-rank={rank}
      data-operation-readiness={readiness}
      data-operation-score={score}
      data-first-clear={firstClear ? "true" : "false"}
    >
      <div className="operation-heading">
        <div>
          <p className="eyebrow">{operation.district}</p>
          <h3>{operation.title}</h3>
        </div>
        <span className={`threat-chip ${operation.threat}`}>{operation.threat}</span>
      </div>
      <p>{operation.description}</p>
      <div className="operation-meter">
        <div className="stat-line">
          <span>Готовность</span>
          <strong>{readiness}%</strong>
        </div>
        <Meter value={Math.min(readiness, 100)} max={100} tone="ally" />
      </div>
      <div className="operation-details">
        <span>Рек. сила {operation.recommendedPower}</span>
        <span>Оценка {score}</span>
        <span>Награда {rewardScale}%</span>
        <span>Ранг {rank}</span>
      </div>
      <div className="operation-modifier">
        <Sparkles size={16} aria-hidden />
        <span>{operation.modifier}</span>
      </div>
      <div className="operation-unlock-note">
        <span>{operationUnlockLabel(operation)}</span>
        {operation.firstClearReward && firstClear ? <strong>Первый clear: {formatReward(operation.firstClearReward)}</strong> : null}
      </div>
      <div className="operation-reward">
        <strong>{formatReward(operation.reward)}</strong>
      </div>
      <button className="primary-action" disabled={!unlocked} onClick={() => onCompleteOperation(operation)} type="button">
        <Swords size={18} aria-hidden />
        {unlocked ? "Стабилизировать" : "Закрыто сюжетом"}
      </button>
    </article>
  );
}

function SeasonView({
  account,
  onClaimReward,
  onPreviewPremium
}: {
  account: AccountState;
  onClaimReward: (milestone: SeasonPassMilestone, track: SeasonRewardTrack) => void;
  onPreviewPremium: () => void;
}) {
  const progress = seasonPassProgress(account);
  const lastMilestone = seasonPassMilestones[seasonPassMilestones.length - 1];
  const unlockedLevel = seasonPassMilestones.filter((milestone) => progress >= milestone.xp).length;
  const nextMilestone = seasonPassMilestones.find((milestone) => progress < milestone.xp);
  const freeClaimed = account.seasonPass.claimedFreeLevels.length;
  const premiumClaimed = account.seasonPass.claimedPremiumLevels.length;
  const claimable = seasonPassMilestones.filter(
    (milestone) =>
      canClaimSeasonReward(account, milestone, "free") ||
      canClaimSeasonReward(account, milestone, "premium")
  ).length;

  return (
    <section className="season-layout">
      <div className="season-overview">
        <div className="lore-panel season-hero">
          <p className="eyebrow">Сезон 01 / Fractured Sky</p>
          <h2>Звездный пропуск</h2>
          <p>
            Прогресс идет от боев, призывов, заданий, коллекции и роста колоды. Платная дорожка работает
            только в preview-режиме, чтобы проверить экономику без реальных платежей.
          </p>
          <Meter value={Math.min(progress, lastMilestone.xp)} max={lastMilestone.xp} tone="ally" />
          <div className="season-stats">
            <span>
              Уровень <strong>{unlockedLevel}/{seasonPassMilestones.length}</strong>
            </span>
            <span>
              Опыт <strong>{progress}/{lastMilestone.xp}</strong>
            </span>
            <span>
              Готово <strong>{claimable}</strong>
            </span>
          </div>
          <p className="fine-print">
            {nextMilestone
              ? `Следующая награда: ${nextMilestone.title} на ${nextMilestone.xp} опыта.`
              : "Все уровни сезона открыты в текущем прототипе."}
          </p>
        </div>

        <div className="season-pass-card">
          <div>
            <p className="eyebrow">Premium preview</p>
            <h3>{account.seasonPass.premiumPreview ? "Дорожка включена" : "Дорожка закрыта"}</h3>
            <p>
              Free-награды доступны всем. Premium-награды здесь включаются preview-кнопкой и не являются
              реальной покупкой.
            </p>
          </div>
          <button
            className={account.seasonPass.premiumPreview ? "disabled-action" : "secondary-action"}
            disabled={account.seasonPass.premiumPreview}
            onClick={onPreviewPremium}
            type="button"
          >
            <Wallet size={18} aria-hidden />
            {account.seasonPass.premiumPreview ? "Preview включен" : "Включить preview"}
          </button>
          <div className="season-claimed">
            <span>Free {freeClaimed}/{seasonPassMilestones.length}</span>
            <span>Premium {premiumClaimed}/{seasonPassMilestones.length}</span>
          </div>
        </div>
      </div>

      <div className="season-track" aria-label="Награды сезона">
        {seasonPassMilestones.map((milestone) => (
          <SeasonMilestoneCard
            key={milestone.level}
            account={account}
            milestone={milestone}
            progress={progress}
            onClaimReward={onClaimReward}
          />
        ))}
      </div>
    </section>
  );
}

function SeasonMilestoneCard({
  account,
  milestone,
  progress,
  onClaimReward
}: {
  account: AccountState;
  milestone: SeasonPassMilestone;
  progress: number;
  onClaimReward: (milestone: SeasonPassMilestone, track: SeasonRewardTrack) => void;
}) {
  const unlocked = progress >= milestone.xp;
  const freeClaimed = account.seasonPass.claimedFreeLevels.includes(milestone.level);
  const premiumClaimed = account.seasonPass.claimedPremiumLevels.includes(milestone.level);
  const canClaimFree = canClaimSeasonReward(account, milestone, "free");
  const canClaimPremium = canClaimSeasonReward(account, milestone, "premium");

  return (
    <article className={`season-milestone ${unlocked ? "unlocked" : ""}`}>
      <div className="season-level">
        <span>{milestone.level}</span>
        <div>
          <p className="eyebrow">{milestone.xp} опыта</p>
          <h3>{milestone.title}</h3>
        </div>
      </div>
      <div className="season-reward-row">
        <div>
          <span className="product-type">free</span>
          <strong>{formatReward(milestone.freeReward)}</strong>
        </div>
        <button
          className={canClaimFree ? "primary-action" : "disabled-action"}
          disabled={!canClaimFree}
          onClick={() => onClaimReward(milestone, "free")}
          type="button"
        >
          {freeClaimed ? "Получено" : unlocked ? "Забрать" : "Закрыто"}
        </button>
      </div>
      <div className="season-reward-row premium">
        <div>
          <span className="product-type">premium</span>
          <strong>{formatReward(milestone.premiumReward)}</strong>
        </div>
        <button
          className={canClaimPremium ? "secondary-action" : "disabled-action"}
          disabled={!canClaimPremium}
          onClick={() => onClaimReward(milestone, "premium")}
          type="button"
        >
          {premiumClaimed
            ? "Получено"
            : !account.seasonPass.premiumPreview
              ? "Preview закрыт"
              : unlocked
                ? "Забрать"
                : "Закрыто"}
        </button>
      </div>
    </article>
  );
}

function CombatTacticsPanel({
  battle,
  intent,
  enemy
}: {
  battle: CombatState;
  intent: ReturnType<typeof getIntent>;
  enemy: ReturnType<typeof getEnemy>;
}) {
  const handCards = battle.hand.map((combatCard) => ({ combatCard, card: getCard(combatCard.cardId), cost: getCardCost(combatCard) }));
  const affordable = handCards.filter((entry) => entry.cost <= battle.energy);
  const attackWindow = affordable.reduce((sum, entry) => sum + (entry.card.attack ?? 0), battle.playerFocus);
  const incoming = (intent.damage ?? 0) * (intent.hits ?? 1);
  const blocked = Math.min(battle.shield, incoming);
  const netIncoming = Math.max(0, incoming - blocked);
  const combo = describeCombatCombo(handCards);
  const lethal = attackWindow >= battle.enemyHp + enemy.armor;

  return (
    <div className={`tactics-panel ${lethal ? "lethal" : netIncoming >= Math.max(8, battle.playerHp / 4) ? "danger" : ""}`}>
      <div className="tactics-heading">
        <Sparkles size={17} aria-hidden />
        <div>
          <p className="eyebrow">Тактическое окно</p>
          <strong>{lethal ? "Можно закрыть бой этим ходом" : combo.title}</strong>
        </div>
      </div>
      <div className="tactics-grid">
        <span>
          Входящий урон <strong>{netIncoming}</strong>
        </span>
        <span>
          Доступная атака <strong>{attackWindow}</strong>
        </span>
        <span>
          Сыграть сейчас <strong>{affordable.length}/{battle.hand.length}</strong>
        </span>
      </div>
      <p>{lethal ? "Соберите весь доступный урон и добейте цель до ответа архива." : combo.text}</p>
    </div>
  );
}

function CombatOutcomePanel({ battle, moment }: { battle: CombatState; moment: CombatMoment }) {
  return (
    <div className={`outcome-panel ${moment.damage >= 12 ? "impact" : ""}`}>
      <div className="tactics-heading">
        <Sparkles size={17} aria-hidden />
        <div>
          <p className="eyebrow">Результат цепочки</p>
          <strong>{moment.headline}</strong>
        </div>
      </div>
      <div className="tactics-grid">
        <span>
          Последний удар <strong>{moment.damage > 0 ? moment.damage : moment.cardName}</strong>
        </span>
        <span>
          Цепочка <strong>x{moment.chain.length}</strong>
        </span>
        <span>
          Осталось энергии <strong>{battle.energy}/{battle.maxEnergy}</strong>
        </span>
      </div>
      <p>
        Ночной Архив зафиксировал цепочку: {moment.chain.join(" + ")}. Следующий выбор решит, закрепить темп или
        пережить ответ босса.
      </p>
    </div>
  );
}

function describeCombatCombo(handCards: Array<{ card: CardDefinition; cost: number }>): { title: string; text: string } {
  const hasWeak = handCards.some((entry) => entry.card.weak);
  const hasSpark = handCards.some((entry) => entry.card.id === "spark");
  const hasDraw = handCards.some((entry) => entry.card.draw);
  const hasFocus = handCards.some((entry) => entry.card.focus);
  const hasBlock = handCards.some((entry) => entry.card.block);

  if (hasWeak && hasSpark) {
    return {
      title: "Слабость + Искра",
      text: "Наложите Слабость, затем сыграйте Искру: карта вернет энергию и усилит следующий атакующий ход."
    };
  }
  if (hasDraw && hasFocus) {
    return {
      title: "Добор + Фокус",
      text: "Сначала разгоните Фокус и добор, затем тратьте энергию на самую тяжелую атаку в руке."
    };
  }
  if (hasBlock) {
    return {
      title: "Пережить ответ",
      text: "Враг готовит давление. Щит сейчас сохранит ОЗ для следующего добора и наград без доната."
    };
  }
  return {
    title: "Темповый ход",
    text: "Сыграйте дешевые карты до конца энергии и оставьте в сбросе руку для нового добора."
  };
}

function getRewardOptions(account: AccountState): CardDefinition[] {
  const offset = account.completedEncounters.length % rewardPool.length;
  return [0, 1, 2].map((step) => getCard(rewardPool[(offset + step * 2) % rewardPool.length]));
}

function completeNode(account: AccountState, node: CampaignNode, isBoss: boolean, cardId?: string): AccountState {
  const cardAdded = Boolean(cardId);
  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const nextIndex = Math.min(account.campaignIndex + 1, campaignNodes.length - 1);
  const rewarded = awardReward(
    {
      ...accountWithCard,
      campaignIndex: nextIndex,
      completedNodes: [...new Set([...accountWithCard.completedNodes, node.id])],
      completedEncounters: node.enemyId
        ? [...new Set([...accountWithCard.completedEncounters, node.enemyId])]
        : accountWithCard.completedEncounters,
      stats: {
        ...accountWithCard.stats,
        battlesWon: accountWithCard.stats.battlesWon + (node.enemyId ? 1 : 0),
        bossesDefeated: accountWithCard.stats.bossesDefeated + (isBoss ? 1 : 0),
        eventsResolved: accountWithCard.stats.eventsResolved + (node.kind === "event" ? 1 : 0),
        cardsAdded: accountWithCard.stats.cardsAdded + (cardAdded ? 1 : 0)
      }
    },
    node.reward
  );
  return rewarded;
}

function playSfx(settings: UserSettings, kind: "tap" | "start" | "card" | "reward" | "summon" | "upgrade") {
  if (settings.sfxVolume <= 0 || typeof window === "undefined") {
    return;
  }

  const audioWindow = window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
  const AudioContextClass = window.AudioContext || audioWindow.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  const context = new AudioContextClass();
  const gain = context.createGain();
  const now = context.currentTime;
  const volume = Math.max(0.01, settings.sfxVolume / 100) * 0.055;
  const patterns: Record<typeof kind, number[]> = {
    tap: [520],
    start: [220, 330],
    card: [420, 620],
    reward: [520, 780, 1040],
    summon: [330, 660, 990],
    upgrade: [480, 720]
  };

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  gain.connect(context.destination);

  patterns[kind].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = kind === "summon" ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency, now + index * 0.055);
    oscillator.connect(gain);
    oscillator.start(now + index * 0.055);
    oscillator.stop(now + 0.22 + index * 0.055);
  });

  window.setTimeout(() => {
    void context.close();
  }, 420);
}

interface AmbientAudioHandle {
  context: AudioContext;
  gain: GainNode;
  oscillators: OscillatorNode[];
}

function useAmbientMusic(volume: number) {
  const audioRef = useRef<AmbientAudioHandle | null>(null);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  useEffect(() => {
    function startAmbientMusic() {
      if (audioRef.current || volumeRef.current <= 0) {
        return;
      }
      const audioWindow = window as Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
      const AudioContextClass = window.AudioContext || audioWindow.webkitAudioContext;
      if (!AudioContextClass) {
        return;
      }

      const context = new AudioContextClass();
      const gain = context.createGain();
      gain.gain.value = Math.pow(volumeRef.current / 100, 2) * 0.018;
      gain.connect(context.destination);
      const oscillators = [110, 164.81, 220].map((frequency, index) => {
        const oscillator = context.createOscillator();
        const voiceGain = context.createGain();
        oscillator.type = index === 1 ? "triangle" : "sine";
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index === 2 ? -8 : index * 4;
        voiceGain.gain.value = index === 0 ? 0.45 : 0.22;
        oscillator.connect(voiceGain);
        voiceGain.connect(gain);
        oscillator.start();
        return oscillator;
      });
      audioRef.current = { context, gain, oscillators };
      void context.resume();
    }

    window.addEventListener("pointerdown", startAmbientMusic, { passive: true });
    window.addEventListener("keydown", startAmbientMusic);
    return () => {
      window.removeEventListener("pointerdown", startAmbientMusic);
      window.removeEventListener("keydown", startAmbientMusic);
      const audio = audioRef.current;
      if (audio) {
        audio.oscillators.forEach((oscillator) => oscillator.stop());
        void audio.context.close();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    const target = volume <= 0 ? 0.0001 : Math.pow(volume / 100, 2) * 0.018;
    audio.gain.gain.setTargetAtTime(target, audio.context.currentTime, 0.08);
  }, [volume]);
}

export default App;
