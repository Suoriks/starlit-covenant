import { heroines, starterDeck } from "../data/gameData";
import type { AccountState, PullResult, Rarity } from "./types";
import type { RandomSource } from "./rng";
import { createDailyState } from "./progression";

export const ROLL_COST = 160;
const MEMORY_BY_RARITY: Record<Rarity, number> = {
  R: 5,
  SR: 15,
  SSR: 40,
  UR: 100
};

const BASE_RATES: Record<Rarity, number> = {
  R: 0.6,
  SR: 0.28,
  SSR: 0.1,
  UR: 0.02
};

export function createInitialAccount(): AccountState {
  const stats = {
    battlesWon: 0,
    battlesLost: 0,
    cardsPlayed: 0,
    summons: 0,
    cardsAdded: 0,
    bossesDefeated: 0,
    eventsResolved: 0,
    questsClaimed: 0,
    operationsCleared: 0,
    bestOperationScore: 0
  };

  return {
    accountLevel: 1,
    accountExp: 0,
    tutorialStep: 0,
    tutorialCompleted: false,
    seenStoryScenes: [],
    stella: 80,
    crystals: 320,
    tickets: 2,
    memorySigils: 0,
    pity: 0,
    tenCounter: 0,
    collection: {
      yuna: { copies: 1, level: 1, trust: 1 },
      karen: { copies: 1, level: 1, trust: 1 },
      mira: { copies: 1, level: 1, trust: 1 }
    },
    cardInventory: deckToInventory(starterDeck),
    deck: starterDeck.map((entry) => ({ ...entry })),
    claimedQuestIds: [],
    completedNodes: [],
    stats,
    settings: {
      language: "ru",
      reducedMotion: false,
      highContrast: false,
      effectIntensity: 70,
      musicVolume: 55,
      sfxVolume: 70,
      textSpeed: 65
    },
    seasonPass: {
      premiumPreview: false,
      claimedFreeLevels: [],
      claimedPremiumLevels: []
    },
    daily: createDailyState(stats),
    spendLimitUsd: 25,
    purchasePreviewHistory: [],
    completedOperations: [],
    operationRanks: {},
    operationHistory: [],
    pullHistory: [],
    campaignIndex: 0,
    completedEncounters: [],
    completedActTwoContracts: [],
    actTwoPrepLedger: [],
    actTwoRouteEventLedger: [],
    actTwoMiniBossDefeated: false,
    completedActThreeDives: [],
    actThreeRouteEventLedger: [],
    actThreeBossDefeated: false,
    completedActFourNodes: [],
    actFourBossDefeated: false
  };
}

export function canAffordRoll(account: AccountState, count: number): boolean {
  if (!Number.isSafeInteger(count) || count <= 0) {
    return false;
  }
  const paidByTickets = Math.min(account.tickets, count);
  const crystalCost = (count - paidByTickets) * ROLL_COST;
  return account.crystals >= crystalCost;
}

export function rollMany(
  account: AccountState,
  count: number,
  random: RandomSource = Math.random
): { account: AccountState; results: PullResult[] } {
  if (!Number.isSafeInteger(count) || count <= 0) {
    return { account, results: [] };
  }
  if (!canAffordRoll(account, count)) {
    return { account, results: [] };
  }

  let next = cloneAccount(account);
  const paidByTickets = Math.min(next.tickets, count);
  next.tickets -= paidByTickets;
  next.crystals -= (count - paidByTickets) * ROLL_COST;

  const results: PullResult[] = [];
  for (let index = 0; index < count; index += 1) {
    const result = rollOne(next, random);
    next = result.account;
    results.push(result.pull);
  }
  next.stats.summons += count;

  return { account: next, results };
}

export function getDisplayedRates(pity: number): Record<Rarity, number> {
  const rates = { ...BASE_RATES };
  if (pity >= 89) {
    return { R: 0, SR: 0, SSR: 0, UR: 1 };
  }
  if (pity >= 50) {
    const bonus = Math.min(0.38, (pity - 49) * 0.005);
    rates.UR += bonus;
    rates.R = Math.max(0, rates.R - bonus);
  }
  return rates;
}

function rollOne(account: AccountState, random: RandomSource): { account: AccountState; pull: PullResult } {
  const next = cloneAccount(account);
  const pityBefore = next.pity;
  next.pity += 1;
  next.tenCounter += 1;

  let rarity = chooseRarity(getDisplayedRates(pityBefore), random);
  if (next.tenCounter >= 10 && rarity === "R") {
    rarity = "SR";
  }
  if (pityBefore >= 89) {
    rarity = "UR";
  }

  if (rarity === "UR") {
    next.pity = 0;
  }
  if (rarity !== "R") {
    next.tenCounter = 0;
  }

  const pool = heroines.filter((heroine) => heroine.rarity === rarity);
  const heroine = pool[Math.floor(random() * pool.length)] ?? heroines[0];
  const owned = next.collection[heroine.id];
  const isDuplicate = Boolean(owned);
  const memorySigils = isDuplicate ? MEMORY_BY_RARITY[rarity] : 0;

  next.collection[heroine.id] = {
    copies: (owned?.copies ?? 0) + 1,
    level: owned?.level ?? 1,
    trust: owned?.trust ?? 1
  };
  next.memorySigils += memorySigils;

  const pull: PullResult = {
    heroineId: heroine.id,
    rarity,
    isDuplicate,
    memorySigils,
    pityBefore,
    pityAfter: next.pity
  };
  next.pullHistory = [pull, ...next.pullHistory].slice(0, 50);

  return { account: next, pull };
}

function chooseRarity(rates: Record<Rarity, number>, random: RandomSource): Rarity {
  const roll = random();
  let cursor = 0;
  for (const rarity of ["UR", "SSR", "SR", "R"] as const) {
    cursor += rates[rarity];
    if (roll <= cursor) {
      return rarity;
    }
  }
  return "R";
}

function cloneAccount(account: AccountState): AccountState {
  return {
    ...account,
    collection: Object.fromEntries(Object.entries(account.collection).map(([id, value]) => [id, { ...value }])),
    cardInventory: { ...account.cardInventory },
    deck: account.deck.map((entry) => ({ ...entry })),
    claimedQuestIds: [...account.claimedQuestIds],
    completedNodes: [...account.completedNodes],
    stats: { ...account.stats },
    settings: { ...account.settings },
    seasonPass: {
      premiumPreview: account.seasonPass.premiumPreview,
      claimedFreeLevels: [...account.seasonPass.claimedFreeLevels],
      claimedPremiumLevels: [...account.seasonPass.claimedPremiumLevels]
    },
    daily: {
      ...account.daily,
      claimedQuestIds: [...account.daily.claimedQuestIds],
      baselineStats: { ...account.daily.baselineStats }
    },
    purchasePreviewHistory: account.purchasePreviewHistory.map((entry) => ({ ...entry })),
    completedOperations: [...account.completedOperations],
    operationRanks: { ...account.operationRanks },
    operationHistory: account.operationHistory.map((entry) => ({
      ...entry,
      reward: { ...entry.reward }
    })),
    pullHistory: account.pullHistory.map((pull) => ({ ...pull })),
    seenStoryScenes: [...account.seenStoryScenes],
    completedEncounters: [...account.completedEncounters],
    completedActTwoContracts: [...account.completedActTwoContracts],
    actTwoPrepLedger: account.actTwoPrepLedger.map((entry) => ({ ...entry })),
    actTwoRouteEventLedger: account.actTwoRouteEventLedger.map((entry) => ({ ...entry })),
    completedActThreeDives: [...account.completedActThreeDives],
    actThreeRouteEventLedger: account.actThreeRouteEventLedger.map((entry) => ({ ...entry })),
    actThreeBossDefeated: account.actThreeBossDefeated,
    completedActFourNodes: [...account.completedActFourNodes],
    actFourBossDefeated: account.actFourBossDefeated
  };
}

function deckToInventory(deck: { cardId: string; count: number }[]): Record<string, number> {
  return Object.fromEntries(deck.map((entry) => [entry.cardId, entry.count]));
}
