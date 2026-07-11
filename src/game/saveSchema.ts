import { actFourNodes } from "../data/actFour";
import { actThreeDives, actThreeRouteEvent } from "../data/actThree";
import { actTwoContracts, actTwoPrepChoices, actTwoRouteEvents } from "../data/actTwo";
import {
  campaignNodes,
  cards,
  dailyQuestDefinitions,
  enemyDefinitions,
  heroines,
  operationDefinitions,
  questDefinitions,
  seasonPassMilestones,
  shopProducts,
  starterDeck
} from "../data/gameData";
import { createInitialAccount } from "./gacha";
import { DECK_MAX_SIZE, DECK_MIN_SIZE } from "./progression";
import type {
  AccountState,
  AppLanguage,
  OperationHistoryEntry,
  PullResult,
  PurchaseHistoryEntry,
  Rarity,
  RewardBundle
} from "./types";

export const CURRENT_SAVE_SCHEMA_VERSION = 2 as const;

export interface PersistedAccountV2 {
  schemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION;
  account: AccountState;
}

export type SaveLoadStatus = "fresh" | "loaded" | "migrated" | "recovered";

export type SaveRecoveryReason =
  | "none"
  | "legacy-version"
  | "sanitized"
  | "invalid-json"
  | "invalid-shape"
  | "unsupported-version"
  | "storage-unavailable";

/**
 * Safe to surface in the UI or telemetry: it contains schema facts and field
 * names only, never values from the save.
 */
export interface SaveRecoveryMetadata {
  status: SaveLoadStatus;
  reason: SaveRecoveryReason;
  sourceSchemaVersion: number | null;
  targetSchemaVersion: typeof CURRENT_SAVE_SCHEMA_VERSION;
  repairedFields: string[];
}

export interface DecodedAccount {
  account: AccountState;
  status: SaveLoadStatus;
  recovery: SaveRecoveryMetadata;
}

interface NormalizedAccount {
  account: AccountState;
  repairedFields: string[];
}

interface NormalizationContext {
  repairs: Set<string>;
}

const heroineIds = new Set(heroines.map((heroine) => heroine.id));
const cardIds = new Set(cards.map((card) => card.id));
const enemyIds = new Set(enemyDefinitions.map((enemy) => enemy.id));
const campaignNodeIds = new Set(campaignNodes.map((node) => node.id));
const questIds = new Set(questDefinitions.map((quest) => quest.id));
const dailyQuestIds = new Set(dailyQuestDefinitions.map((quest) => quest.id));
const operationIds = new Set(operationDefinitions.map((operation) => operation.id));
const productIds = new Set(shopProducts.map((product) => product.id));
const actTwoContractIds = new Set(actTwoContracts.map((contract) => contract.id));
const actTwoPrepChoiceIds = new Set(actTwoPrepChoices.map((choice) => choice.id));
const actTwoConsequenceIds = new Set(actTwoPrepChoices.map((choice) => choice.consequence.id));
const actTwoRouteEventIds = new Set(actTwoRouteEvents.map((event) => event.id));
const actTwoRouteChoiceIds = new Set(actTwoRouteEvents.flatMap((event) => event.choices.map((choice) => choice.id)));
const actTwoRouteEffectIds = new Set(actTwoRouteEvents.flatMap((event) => event.choices.map((choice) => choice.effectId)));
const actTwoTargets = new Set([...actTwoContractIds, "act2_sky_arbiter"]);
const actThreeDiveIds = new Set(actThreeDives.map((dive) => dive.id));
const actThreeRouteChoiceIds = new Set(actThreeRouteEvent.choices.map((choice) => choice.id));
const actThreeRouteEffectIds = new Set(actThreeRouteEvent.choices.map((choice) => choice.effectId));
const actFourNodeIds = new Set(actFourNodes.map((node) => node.id));
const seasonLevels = new Set(seasonPassMilestones.map((milestone) => milestone.level));
const rarities = new Set<Rarity>(["R", "SR", "SSR", "UR"]);
const languages = new Set<AppLanguage>(["ru", "en"]);
const narrativeSceneIds = new Set(["intro", "finale"]);
const MAX_SAFE_COUNTER = 1_000_000_000;
const MAX_HISTORY_ITEMS = 50;

export function decodeSavedAccount(raw: string): DecodedAccount {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return recoveredInitialAccount("invalid-json");
  }

  if (!isRecord(parsed)) {
    return recoveredInitialAccount("invalid-shape");
  }

  let sourceSchemaVersion = 1;
  let candidate: unknown = parsed;

  if (Object.prototype.hasOwnProperty.call(parsed, "schemaVersion")) {
    if (!isNonNegativeInteger(parsed.schemaVersion)) {
      return recoveredInitialAccount("invalid-shape");
    }
    sourceSchemaVersion = parsed.schemaVersion;
    if (sourceSchemaVersion < 1 || sourceSchemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
      return recoveredInitialAccount("unsupported-version", sourceSchemaVersion);
    }

    if (Object.prototype.hasOwnProperty.call(parsed, "account")) {
      if (!isRecord(parsed.account)) {
        return recoveredInitialAccount("invalid-shape", sourceSchemaVersion);
      }
      candidate = parsed.account;
    } else if (sourceSchemaVersion !== 1) {
      return recoveredInitialAccount("invalid-shape", sourceSchemaVersion);
    }
  }

  if (!isRecord(candidate)) {
    return recoveredInitialAccount("invalid-shape", sourceSchemaVersion);
  }
  if (!hasAccountFingerprint(candidate)) {
    return recoveredInitialAccount("invalid-shape", sourceSchemaVersion);
  }

  const normalized = normalizeAccountState(candidate);
  const isLegacy = sourceSchemaVersion < CURRENT_SAVE_SCHEMA_VERSION;
  const wasRepaired = normalized.repairedFields.length > 0;
  const status: SaveLoadStatus = isLegacy ? "migrated" : wasRepaired ? "recovered" : "loaded";
  const reason: SaveRecoveryReason = isLegacy ? "legacy-version" : wasRepaired ? "sanitized" : "none";

  return {
    account: normalized.account,
    status,
    recovery: {
      status,
      reason,
      sourceSchemaVersion,
      targetSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      repairedFields: normalized.repairedFields
    }
  };
}

const accountFieldNames = new Set([
  "accountLevel", "accountExp", "tutorialStep", "tutorialCompleted", "seenStoryScenes", "stella", "crystals", "tickets",
  "memorySigils", "pity", "tenCounter", "collection", "cardInventory", "deck", "claimedQuestIds",
  "completedNodes", "stats", "settings", "seasonPass", "daily", "spendLimitUsd", "purchasePreviewHistory",
  "completedOperations", "operationRanks", "operationHistory", "pullHistory", "campaignIndex",
  "completedEncounters", "completedActTwoContracts", "actTwoPrepLedger", "actTwoRouteEventLedger",
  "actTwoMiniBossDefeated", "completedActThreeDives", "actThreeRouteEventLedger", "actThreeBossDefeated",
  "completedActFourNodes", "actFourBossDefeated"
]);
const distinctiveLegacyFields = new Set([
  "campaignIndex", "memorySigils", "tenCounter", "completedNodes", "completedEncounters",
  "completedActTwoContracts", "actTwoPrepLedger", "actTwoRouteEventLedger", "actTwoMiniBossDefeated",
  "completedActThreeDives", "actThreeRouteEventLedger", "actThreeBossDefeated", "completedActFourNodes",
  "actFourBossDefeated", "cardInventory", "operationRanks", "pullHistory"
]);

function hasAccountFingerprint(candidate: Record<string, unknown>): boolean {
  const knownFields = Object.keys(candidate).filter((key) => accountFieldNames.has(key));
  return knownFields.length >= 2 || knownFields.some((key) => distinctiveLegacyFields.has(key));
}

export function freshAccountResult(): DecodedAccount {
  return {
    account: createInitialAccount(),
    status: "fresh",
    recovery: {
      status: "fresh",
      reason: "none",
      sourceSchemaVersion: null,
      targetSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      repairedFields: []
    }
  };
}

export function storageUnavailableAccountResult(): DecodedAccount {
  return recoveredInitialAccount("storage-unavailable");
}

export function createPersistedAccount(account: AccountState): PersistedAccountV2 {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    account: normalizeAccountState(account).account
  };
}

export function normalizeAccountState(value: unknown): NormalizedAccount {
  const fallback = createInitialAccount();
  const context: NormalizationContext = { repairs: new Set<string>() };
  if (!isRecord(value)) {
    markRepair(context, "account");
    return { account: fallback, repairedFields: [...context.repairs] };
  }

  const { deck, cardInventory } = normalizeDeckAndInventory(value.deck, value.cardInventory, fallback, context);

  const account: AccountState = {
    accountLevel: numberValue(value.accountLevel, fallback.accountLevel, context, "accountLevel", { min: 1, integer: true }),
    accountExp: numberValue(value.accountExp, fallback.accountExp, context, "accountExp", { integer: true }),
    tutorialStep: numberValue(value.tutorialStep, fallback.tutorialStep, context, "tutorialStep", { integer: true }),
    tutorialCompleted: booleanValue(value.tutorialCompleted, fallback.tutorialCompleted, context, "tutorialCompleted"),
    seenStoryScenes: value.seenStoryScenes === undefined
      ? [...fallback.seenStoryScenes]
      : knownStringArray(value.seenStoryScenes, fallback.seenStoryScenes, narrativeSceneIds, context, "seenStoryScenes"),
    stella: numberValue(value.stella, fallback.stella, context, "stella", { integer: true }),
    crystals: numberValue(value.crystals, fallback.crystals, context, "crystals", { integer: true }),
    tickets: numberValue(value.tickets, fallback.tickets, context, "tickets", { integer: true }),
    memorySigils: numberValue(value.memorySigils, fallback.memorySigils, context, "memorySigils", { integer: true }),
    pity: numberValue(value.pity, fallback.pity, context, "pity", { max: 89, integer: true }),
    tenCounter: numberValue(value.tenCounter, fallback.tenCounter, context, "tenCounter", { max: 9, integer: true }),
    collection: normalizeCollection(value.collection, fallback.collection, context),
    cardInventory,
    deck,
    claimedQuestIds: knownStringArray(value.claimedQuestIds, fallback.claimedQuestIds, questIds, context, "claimedQuestIds"),
    completedNodes: knownStringArray(value.completedNodes, fallback.completedNodes, campaignNodeIds, context, "completedNodes"),
    stats: normalizeStats(value.stats, fallback.stats, context),
    settings: normalizeSettings(value.settings, fallback.settings, context),
    seasonPass: normalizeSeasonPass(value.seasonPass, fallback.seasonPass, context),
    daily: normalizeDaily(value.daily, fallback.daily, context),
    spendLimitUsd: numberValue(value.spendLimitUsd, fallback.spendLimitUsd, context, "spendLimitUsd", { max: 100 }),
    purchasePreviewHistory: normalizePurchaseHistory(value.purchasePreviewHistory, context),
    completedOperations: knownStringArray(value.completedOperations, fallback.completedOperations, operationIds, context, "completedOperations"),
    operationRanks: normalizeOperationRanks(value.operationRanks, context),
    operationHistory: normalizeOperationHistory(value.operationHistory, context),
    pullHistory: normalizePullHistory(value.pullHistory, context),
    campaignIndex: normalizeCampaignIndex(value.campaignIndex, fallback.campaignIndex, context),
    completedEncounters: knownStringArray(value.completedEncounters, fallback.completedEncounters, enemyIds, context, "completedEncounters"),
    completedActTwoContracts: knownStringArray(
      value.completedActTwoContracts,
      fallback.completedActTwoContracts,
      actTwoContractIds,
      context,
      "completedActTwoContracts"
    ),
    actTwoPrepLedger: normalizeActTwoPrepLedger(value.actTwoPrepLedger, context),
    actTwoRouteEventLedger: normalizeActTwoRouteLedger(value.actTwoRouteEventLedger, context),
    actTwoMiniBossDefeated: booleanValue(
      value.actTwoMiniBossDefeated,
      fallback.actTwoMiniBossDefeated,
      context,
      "actTwoMiniBossDefeated"
    ),
    completedActThreeDives: knownStringArray(
      value.completedActThreeDives,
      fallback.completedActThreeDives,
      actThreeDiveIds,
      context,
      "completedActThreeDives"
    ),
    actThreeRouteEventLedger: normalizeActThreeRouteLedger(value.actThreeRouteEventLedger, context),
    actThreeBossDefeated: booleanValue(
      value.actThreeBossDefeated,
      fallback.actThreeBossDefeated,
      context,
      "actThreeBossDefeated"
    ),
    completedActFourNodes: knownStringArray(
      value.completedActFourNodes,
      fallback.completedActFourNodes,
      actFourNodeIds,
      context,
      "completedActFourNodes"
    ),
    actFourBossDefeated: booleanValue(
      value.actFourBossDefeated,
      fallback.actFourBossDefeated,
      context,
      "actFourBossDefeated"
    )
  };

  return { account, repairedFields: [...context.repairs] };
}

function recoveredInitialAccount(reason: SaveRecoveryReason, sourceSchemaVersion: number | null = null): DecodedAccount {
  return {
    account: createInitialAccount(),
    status: "recovered",
    recovery: {
      status: "recovered",
      reason,
      sourceSchemaVersion,
      targetSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      repairedFields: ["account"]
    }
  };
}

function normalizeCampaignIndex(value: unknown, fallback: number, context: NormalizationContext): number {
  const normalized = numberValue(value, fallback, context, "campaignIndex", { integer: true });
  const maximum = Math.max(0, campaignNodes.length - 1);
  if (normalized > maximum) {
    markRepair(context, "campaignIndex");
    return maximum;
  }
  return normalized;
}

function normalizeCollection(
  value: unknown,
  fallback: AccountState["collection"],
  context: NormalizationContext
): AccountState["collection"] {
  if (!isRecord(value)) {
    markRepair(context, "collection");
    return cloneCollection(fallback);
  }

  const result: AccountState["collection"] = {};
  let rejected = false;
  for (const [heroineId, entry] of Object.entries(value)) {
    if (!heroineIds.has(heroineId) || !isRecord(entry)) {
      rejected = true;
      continue;
    }
    result[heroineId] = {
      copies: numberValue(entry.copies, 1, context, "collection", { min: 1, integer: true }),
      level: numberValue(entry.level, 1, context, "collection", { min: 1, max: 10, integer: true }),
      trust: numberValue(entry.trust, 1, context, "collection", { min: 1, integer: true })
    };
  }

  if (rejected) {
    markRepair(context, "collection");
  }
  if (Object.keys(result).length === 0) {
    markRepair(context, "collection");
    return cloneCollection(fallback);
  }
  return result;
}

function normalizeDeckAndInventory(
  deckValue: unknown,
  inventoryValue: unknown,
  fallback: AccountState,
  context: NormalizationContext
): Pick<AccountState, "deck" | "cardInventory"> {
  const rawDeck = Array.isArray(deckValue) ? deckValue : null;
  let cardInventory: AccountState["cardInventory"] = {};

  if (isRecord(inventoryValue)) {
    let rejected = false;
    for (const [cardId, count] of Object.entries(inventoryValue)) {
      if (!cardIds.has(cardId) || typeof count !== "number" || !Number.isFinite(count) || count < 0) {
        rejected = true;
        continue;
      }
      const normalized = Math.min(MAX_SAFE_COUNTER, Math.floor(count));
      if (normalized !== count) {
        rejected = true;
      }
      if (normalized > 0) {
        cardInventory[cardId] = normalized;
      }
    }
    if (rejected) {
      markRepair(context, "cardInventory");
    }
  } else if (rawDeck) {
    markRepair(context, "cardInventory");
    cardInventory = inventoryFromRawDeck(rawDeck, context);
  } else {
    markRepair(context, "cardInventory");
    cardInventory = { ...fallback.cardInventory };
  }

  if (!rawDeck) {
    markRepair(context, "deck");
    return fallbackDeckWithInventory(cardInventory, fallback, context);
  }

  const combined = new Map<string, number>();
  let deckRejected = false;
  for (const entry of rawDeck.slice(0, DECK_MAX_SIZE * 2)) {
    if (!isRecord(entry) || typeof entry.cardId !== "string" || !cardIds.has(entry.cardId)) {
      deckRejected = true;
      continue;
    }
    if (typeof entry.count !== "number" || !Number.isFinite(entry.count) || entry.count <= 0) {
      deckRejected = true;
      continue;
    }
    const count = Math.floor(entry.count);
    if (count !== entry.count) {
      deckRejected = true;
    }
    if (combined.has(entry.cardId)) {
      deckRejected = true;
    }
    combined.set(entry.cardId, (combined.get(entry.cardId) ?? 0) + count);
  }
  if (rawDeck.length > DECK_MAX_SIZE * 2) {
    deckRejected = true;
  }

  const deck: AccountState["deck"] = [];
  let remainingSlots = DECK_MAX_SIZE;
  for (const [cardId, requestedCount] of combined) {
    const ownedCount = cardInventory[cardId] ?? 0;
    const count = Math.min(requestedCount, ownedCount, remainingSlots);
    if (count !== requestedCount) {
      deckRejected = true;
    }
    if (count > 0) {
      deck.push({ cardId, count });
      remainingSlots -= count;
    }
    if (remainingSlots === 0) {
      break;
    }
  }

  const size = deck.reduce((total, entry) => total + entry.count, 0);
  if (size < DECK_MIN_SIZE) {
    markRepair(context, "deck");
    return fallbackDeckWithInventory(cardInventory, fallback, context);
  }
  if (deckRejected) {
    markRepair(context, "deck");
  }
  return { deck, cardInventory };
}

function inventoryFromRawDeck(rawDeck: unknown[], context: NormalizationContext): AccountState["cardInventory"] {
  const inventory: AccountState["cardInventory"] = {};
  for (const entry of rawDeck.slice(0, DECK_MAX_SIZE * 2)) {
    if (!isRecord(entry) || typeof entry.cardId !== "string" || !cardIds.has(entry.cardId)) {
      markRepair(context, "deck");
      continue;
    }
    if (typeof entry.count !== "number" || !Number.isFinite(entry.count) || entry.count <= 0) {
      markRepair(context, "deck");
      continue;
    }
    inventory[entry.cardId] = Math.min(MAX_SAFE_COUNTER, (inventory[entry.cardId] ?? 0) + Math.floor(entry.count));
  }
  return inventory;
}

function fallbackDeckWithInventory(
  inventory: AccountState["cardInventory"],
  fallback: AccountState,
  context: NormalizationContext
): Pick<AccountState, "deck" | "cardInventory"> {
  const safeInventory = { ...inventory };
  for (const entry of starterDeck) {
    if ((safeInventory[entry.cardId] ?? 0) < entry.count) {
      markRepair(context, "cardInventory");
    }
    safeInventory[entry.cardId] = Math.max(safeInventory[entry.cardId] ?? 0, entry.count);
  }
  return {
    deck: fallback.deck.map((entry) => ({ ...entry })),
    cardInventory: safeInventory
  };
}

function normalizeStats(
  value: unknown,
  fallback: AccountState["stats"],
  context: NormalizationContext
): AccountState["stats"] {
  if (!isRecord(value)) {
    markRepair(context, "stats");
    return { ...fallback };
  }
  return {
    battlesWon: numberValue(value.battlesWon, fallback.battlesWon, context, "stats", { integer: true }),
    battlesLost: numberValue(value.battlesLost, fallback.battlesLost, context, "stats", { integer: true }),
    cardsPlayed: numberValue(value.cardsPlayed, fallback.cardsPlayed, context, "stats", { integer: true }),
    summons: numberValue(value.summons, fallback.summons, context, "stats", { integer: true }),
    cardsAdded: numberValue(value.cardsAdded, fallback.cardsAdded, context, "stats", { integer: true }),
    bossesDefeated: numberValue(value.bossesDefeated, fallback.bossesDefeated, context, "stats", { integer: true }),
    eventsResolved: numberValue(value.eventsResolved, fallback.eventsResolved, context, "stats", { integer: true }),
    questsClaimed: numberValue(value.questsClaimed, fallback.questsClaimed, context, "stats", { integer: true }),
    operationsCleared: numberValue(value.operationsCleared, fallback.operationsCleared, context, "stats", { integer: true }),
    bestOperationScore: numberValue(value.bestOperationScore, fallback.bestOperationScore, context, "stats", { integer: true })
  };
}

function normalizeSettings(
  value: unknown,
  fallback: AccountState["settings"],
  context: NormalizationContext
): AccountState["settings"] {
  if (!isRecord(value)) {
    markRepair(context, "settings");
    return { ...fallback };
  }
  const language = typeof value.language === "string" && languages.has(value.language as AppLanguage)
    ? (value.language as AppLanguage)
    : fallback.language;
  if (language !== value.language) {
    markRepair(context, "settings");
  }
  return {
    language,
    reducedMotion: booleanValue(value.reducedMotion, fallback.reducedMotion, context, "settings"),
    highContrast: booleanValue(value.highContrast, fallback.highContrast, context, "settings"),
    effectIntensity: numberValue(value.effectIntensity, fallback.effectIntensity, context, "settings", { max: 100 }),
    musicVolume: numberValue(value.musicVolume, fallback.musicVolume, context, "settings", { max: 100 }),
    sfxVolume: numberValue(value.sfxVolume, fallback.sfxVolume, context, "settings", { max: 100 }),
    textSpeed: numberValue(value.textSpeed, fallback.textSpeed, context, "settings", { max: 100 })
  };
}

function normalizeSeasonPass(
  value: unknown,
  fallback: AccountState["seasonPass"],
  context: NormalizationContext
): AccountState["seasonPass"] {
  if (!isRecord(value)) {
    markRepair(context, "seasonPass");
    return {
      premiumPreview: fallback.premiumPreview,
      claimedFreeLevels: [...fallback.claimedFreeLevels],
      claimedPremiumLevels: [...fallback.claimedPremiumLevels]
    };
  }
  return {
    premiumPreview: booleanValue(value.premiumPreview, fallback.premiumPreview, context, "seasonPass"),
    claimedFreeLevels: knownNumberArray(value.claimedFreeLevels, fallback.claimedFreeLevels, seasonLevels, context, "seasonPass"),
    claimedPremiumLevels: knownNumberArray(value.claimedPremiumLevels, fallback.claimedPremiumLevels, seasonLevels, context, "seasonPass")
  };
}

function normalizeDaily(
  value: unknown,
  fallback: AccountState["daily"],
  context: NormalizationContext
): AccountState["daily"] {
  if (!isRecord(value)) {
    markRepair(context, "daily");
    return {
      ...fallback,
      claimedQuestIds: [...fallback.claimedQuestIds],
      baselineStats: { ...fallback.baselineStats }
    };
  }
  const dayKey = typeof value.dayKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.dayKey) ? value.dayKey : fallback.dayKey;
  if (dayKey !== value.dayKey) {
    markRepair(context, "daily");
  }
  const baseline = isRecord(value.baselineStats) ? value.baselineStats : {};
  if (!isRecord(value.baselineStats)) {
    markRepair(context, "daily");
  }
  return {
    dayKey,
    loginClaimed: booleanValue(value.loginClaimed, fallback.loginClaimed, context, "daily"),
    streak: numberValue(value.streak, fallback.streak, context, "daily", { integer: true }),
    claimedQuestIds: knownStringArray(value.claimedQuestIds, fallback.claimedQuestIds, dailyQuestIds, context, "daily"),
    baselineStats: {
      battlesWon: numberValue(baseline.battlesWon, fallback.baselineStats.battlesWon, context, "daily", { integer: true }),
      cardsPlayed: numberValue(baseline.cardsPlayed, fallback.baselineStats.cardsPlayed, context, "daily", { integer: true }),
      summons: numberValue(baseline.summons, fallback.baselineStats.summons, context, "daily", { integer: true }),
      operationsCleared: numberValue(
        baseline.operationsCleared,
        fallback.baselineStats.operationsCleared,
        context,
        "daily",
        { integer: true }
      )
    }
  };
}

function normalizePurchaseHistory(value: unknown, context: NormalizationContext): PurchaseHistoryEntry[] {
  if (!Array.isArray(value)) {
    markRepair(context, "purchasePreviewHistory");
    return [];
  }
  const result: PurchaseHistoryEntry[] = [];
  let rejected = value.length > MAX_HISTORY_ITEMS;
  for (const item of value.slice(0, MAX_HISTORY_ITEMS)) {
    if (!isRecord(item) || typeof item.productId !== "string" || !productIds.has(item.productId) || item.mode !== "preview") {
      rejected = true;
      continue;
    }
    if (!isSafeText(item.title) || !isFiniteNonNegativeNumber(item.priceUsd) || !isDateText(item.at)) {
      rejected = true;
      continue;
    }
    const product = shopProducts.find((candidate) => candidate.id === item.productId)!;
    if (item.title !== product.title || item.priceUsd !== product.priceUsd) {
      rejected = true;
    }
    result.push({ productId: product.id, title: product.title, priceUsd: product.priceUsd, at: item.at, mode: "preview" });
  }
  if (rejected) {
    markRepair(context, "purchasePreviewHistory");
  }
  return result;
}

function normalizeOperationRanks(value: unknown, context: NormalizationContext): AccountState["operationRanks"] {
  if (!isRecord(value)) {
    markRepair(context, "operationRanks");
    return {};
  }
  const result: AccountState["operationRanks"] = {};
  let rejected = false;
  for (const [operationId, rank] of Object.entries(value)) {
    if (!operationIds.has(operationId) || !isFiniteNonNegativeNumber(rank)) {
      rejected = true;
      continue;
    }
    result[operationId] = Math.min(MAX_SAFE_COUNTER, Math.floor(rank));
    if (result[operationId] !== rank) {
      rejected = true;
    }
  }
  if (rejected) {
    markRepair(context, "operationRanks");
  }
  return result;
}

function normalizeOperationHistory(value: unknown, context: NormalizationContext): OperationHistoryEntry[] {
  if (!Array.isArray(value)) {
    markRepair(context, "operationHistory");
    return [];
  }
  const result: OperationHistoryEntry[] = [];
  let rejected = value.length > 12;
  for (const item of value.slice(0, 12)) {
    if (!isRecord(item) || typeof item.operationId !== "string" || !operationIds.has(item.operationId)) {
      rejected = true;
      continue;
    }
    if (!isSafeText(item.title) || !isDateText(item.at) || !isRecord(item.reward)) {
      rejected = true;
      continue;
    }
    if (!isFiniteNonNegativeNumber(item.score) || !isFiniteNonNegativeNumber(item.readiness)) {
      rejected = true;
      continue;
    }
    const definition = operationDefinitions.find((operation) => operation.id === item.operationId)!;
    const entry: OperationHistoryEntry = {
      operationId: item.operationId,
      title: item.title,
      score: Math.floor(item.score),
      readiness: Math.floor(item.readiness),
      reward: normalizeReward(item.reward, context, "operationHistory"),
      at: item.at
    };
    if (isFiniteNonNegativeNumber(item.rank)) {
      entry.rank = Math.floor(item.rank);
    } else if (item.rank !== undefined) {
      rejected = true;
    }
    if (typeof item.firstClear === "boolean") entry.firstClear = item.firstClear;
    else if (item.firstClear !== undefined) rejected = true;
    if (typeof item.endgame === "boolean") entry.endgame = item.endgame;
    else if (item.endgame !== undefined) rejected = true;
    entry.unlockGate = definition.unlockGate ?? "start";
    entry.masteryLabel = definition.masteryLabel;
    result.push(entry);
  }
  if (rejected) {
    markRepair(context, "operationHistory");
  }
  return result;
}

function normalizePullHistory(value: unknown, context: NormalizationContext): PullResult[] {
  if (!Array.isArray(value)) {
    markRepair(context, "pullHistory");
    return [];
  }
  const result: PullResult[] = [];
  let rejected = value.length > MAX_HISTORY_ITEMS;
  for (const item of value.slice(0, MAX_HISTORY_ITEMS)) {
    if (!isRecord(item) || typeof item.heroineId !== "string" || !heroineIds.has(item.heroineId)) {
      rejected = true;
      continue;
    }
    if (typeof item.rarity !== "string" || !rarities.has(item.rarity as Rarity) || typeof item.isDuplicate !== "boolean") {
      rejected = true;
      continue;
    }
    if (
      !isFiniteNonNegativeNumber(item.memorySigils) ||
      !isFiniteNonNegativeNumber(item.pityBefore) ||
      !isFiniteNonNegativeNumber(item.pityAfter)
    ) {
      rejected = true;
      continue;
    }
    result.push({
      heroineId: item.heroineId,
      rarity: item.rarity as Rarity,
      isDuplicate: item.isDuplicate,
      memorySigils: Math.floor(item.memorySigils),
      pityBefore: Math.min(89, Math.floor(item.pityBefore)),
      pityAfter: Math.min(89, Math.floor(item.pityAfter))
    });
  }
  if (rejected) {
    markRepair(context, "pullHistory");
  }
  return result;
}

function normalizeActTwoPrepLedger(value: unknown, context: NormalizationContext): AccountState["actTwoPrepLedger"] {
  if (!Array.isArray(value)) {
    markRepair(context, "actTwoPrepLedger");
    return [];
  }
  const byContract = new Map<string, AccountState["actTwoPrepLedger"][number]>();
  let rejected = false;
  for (const item of value.slice(0, actTwoContracts.length * 2)) {
    if (
      !isRecord(item) ||
      typeof item.contractId !== "string" ||
      !actTwoContractIds.has(item.contractId) ||
      typeof item.prepChoiceId !== "string" ||
      !actTwoPrepChoiceIds.has(item.prepChoiceId as never) ||
      typeof item.consequenceId !== "string" ||
      !actTwoConsequenceIds.has(item.consequenceId as never) ||
      !isSafeText(item.title)
    ) {
      rejected = true;
      continue;
    }
    const choice = actTwoPrepChoices.find((candidate) => candidate.id === item.prepChoiceId);
    if (!choice || choice.consequence.id !== item.consequenceId) {
      rejected = true;
      continue;
    }
    byContract.set(item.contractId, {
      contractId: item.contractId,
      prepChoiceId: choice.id,
      consequenceId: choice.consequence.id,
      title: item.title
    });
  }
  if (value.length > actTwoContracts.length * 2 || byContract.size !== value.length) rejected = true;
  if (rejected) markRepair(context, "actTwoPrepLedger");
  return [...byContract.values()];
}

function normalizeActTwoRouteLedger(value: unknown, context: NormalizationContext): AccountState["actTwoRouteEventLedger"] {
  if (!Array.isArray(value)) {
    markRepair(context, "actTwoRouteEventLedger");
    return [];
  }
  const byEvent = new Map<string, AccountState["actTwoRouteEventLedger"][number]>();
  let rejected = false;
  for (const item of value.slice(0, actTwoRouteEvents.length * 2)) {
    if (
      !isRecord(item) ||
      typeof item.eventId !== "string" ||
      !actTwoRouteEventIds.has(item.eventId) ||
      typeof item.choiceId !== "string" ||
      !actTwoRouteChoiceIds.has(item.choiceId as never) ||
      typeof item.effectId !== "string" ||
      !actTwoRouteEffectIds.has(item.effectId as never) ||
      typeof item.targetId !== "string" ||
      !actTwoTargets.has(item.targetId) ||
      !isSafeText(item.title)
    ) {
      rejected = true;
      continue;
    }
    const event = actTwoRouteEvents.find((candidate) => candidate.id === item.eventId);
    const choice = event?.choices.find((candidate) => candidate.id === item.choiceId);
    if (!event || !choice || choice.effectId !== item.effectId || event.targetId !== item.targetId) {
      rejected = true;
      continue;
    }
    byEvent.set(item.eventId, {
      eventId: item.eventId,
      choiceId: choice.id,
      effectId: choice.effectId,
      targetId: event.targetId,
      title: item.title
    });
  }
  if (value.length > actTwoRouteEvents.length * 2 || byEvent.size !== value.length) rejected = true;
  if (rejected) markRepair(context, "actTwoRouteEventLedger");
  return [...byEvent.values()];
}

function normalizeActThreeRouteLedger(value: unknown, context: NormalizationContext): AccountState["actThreeRouteEventLedger"] {
  if (!Array.isArray(value)) {
    markRepair(context, "actThreeRouteEventLedger");
    return [];
  }
  const result: AccountState["actThreeRouteEventLedger"] = [];
  let rejected = value.length > 1;
  const item = value[0];
  if (item !== undefined) {
    if (
      !isRecord(item) ||
      item.eventId !== actThreeRouteEvent.id ||
      typeof item.choiceId !== "string" ||
      !actThreeRouteChoiceIds.has(item.choiceId as never) ||
      typeof item.effectId !== "string" ||
      !actThreeRouteEffectIds.has(item.effectId as never) ||
      !isSafeText(item.title)
    ) {
      rejected = true;
    } else {
      const choice = actThreeRouteEvent.choices.find((candidate) => candidate.id === item.choiceId);
      if (!choice || choice.effectId !== item.effectId) {
        rejected = true;
      } else {
        result.push({ eventId: actThreeRouteEvent.id, choiceId: choice.id, effectId: choice.effectId, title: item.title });
      }
    }
  }
  if (rejected) markRepair(context, "actThreeRouteEventLedger");
  return result;
}

function normalizeReward(value: Record<string, unknown>, context: NormalizationContext, path: string): RewardBundle {
  return {
    stella: numberValue(value.stella, 0, context, path, { integer: true }),
    crystals: optionalNumber(value.crystals, context, path),
    tickets: optionalNumber(value.tickets, context, path),
    memorySigils: optionalNumber(value.memorySigils, context, path),
    exp: optionalNumber(value.exp, context, path),
    cardChoice: optionalBoolean(value.cardChoice, context, path)
  };
}

function optionalNumber(value: unknown, context: NormalizationContext, path: string): number | undefined {
  if (value === undefined) return undefined;
  if (!isFiniteNonNegativeNumber(value)) {
    markRepair(context, path);
    return undefined;
  }
  return Math.min(MAX_SAFE_COUNTER, Math.floor(value));
}

function optionalBoolean(value: unknown, context: NormalizationContext, path: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") {
    markRepair(context, path);
    return undefined;
  }
  return value;
}

function knownStringArray(
  value: unknown,
  fallback: string[],
  knownIds: Set<string>,
  context: NormalizationContext,
  path: string
): string[] {
  if (!Array.isArray(value)) {
    markRepair(context, path);
    return [...fallback];
  }
  const result: string[] = [];
  const seen = new Set<string>();
  let rejected = value.length > MAX_SAFE_COUNTER;
  for (const item of value.slice(0, 1_000)) {
    if (typeof item !== "string" || !knownIds.has(item) || seen.has(item)) {
      rejected = true;
      continue;
    }
    seen.add(item);
    result.push(item);
  }
  if (value.length > 1_000) rejected = true;
  if (rejected) markRepair(context, path);
  return result;
}

function knownNumberArray(
  value: unknown,
  fallback: number[],
  knownValues: Set<number>,
  context: NormalizationContext,
  path: string
): number[] {
  if (!Array.isArray(value)) {
    markRepair(context, path);
    return [...fallback];
  }
  const result: number[] = [];
  const seen = new Set<number>();
  let rejected = false;
  for (const item of value) {
    if (!isNonNegativeInteger(item) || !knownValues.has(item) || seen.has(item)) {
      rejected = true;
      continue;
    }
    seen.add(item);
    result.push(item);
  }
  if (rejected) markRepair(context, path);
  return result;
}

function numberValue(
  value: unknown,
  fallback: number,
  context: NormalizationContext,
  path: string,
  options: { min?: number; max?: number; integer?: boolean } = {}
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    markRepair(context, path);
    return fallback;
  }
  const minimum = options.min ?? 0;
  const maximum = options.max ?? MAX_SAFE_COUNTER;
  const bounded = Math.min(maximum, Math.max(minimum, value));
  const normalized = options.integer ? Math.floor(bounded) : bounded;
  if (normalized !== value) {
    markRepair(context, path);
  }
  return normalized;
}

function booleanValue(value: unknown, fallback: boolean, context: NormalizationContext, path: string): boolean {
  if (typeof value !== "boolean") {
    markRepair(context, path);
    return fallback;
  }
  return value;
}

function cloneCollection(collection: AccountState["collection"]): AccountState["collection"] {
  return Object.fromEntries(Object.entries(collection).map(([id, entry]) => [id, { ...entry }]));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return isFiniteNonNegativeNumber(value) && Number.isInteger(value);
}

function isSafeText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 500;
}

function isDateText(value: unknown): value is string {
  return typeof value === "string" && value.length <= 64 && Number.isFinite(Date.parse(value));
}

function markRepair(context: NormalizationContext, path: string): void {
  context.repairs.add(path);
}
