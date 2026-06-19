import { createInitialAccount } from "./gacha";
import type { AccountState } from "./types";

const SAVE_KEY = "starlit-covenant-save-v1";

export function loadAccount(): AccountState {
  const fallback = createInitialAccount();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<AccountState>;
    return {
      ...fallback,
      ...parsed,
      accountLevel: parsed.accountLevel ?? fallback.accountLevel,
      accountExp: parsed.accountExp ?? fallback.accountExp,
      tutorialStep: parsed.tutorialStep ?? fallback.tutorialStep,
      tutorialCompleted: parsed.tutorialCompleted ?? fallback.tutorialCompleted,
      collection: {
        ...fallback.collection,
        ...(parsed.collection ?? {})
      },
      cardInventory: parsed.cardInventory ?? deckToInventory(parsed.deck ?? fallback.deck),
      deck: parsed.deck ?? fallback.deck,
      claimedQuestIds: parsed.claimedQuestIds ?? fallback.claimedQuestIds,
      completedNodes: parsed.completedNodes ?? fallback.completedNodes,
      stats: {
        ...fallback.stats,
        ...(parsed.stats ?? {})
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {})
      },
      seasonPass: {
        ...fallback.seasonPass,
        ...(parsed.seasonPass ?? {}),
        claimedFreeLevels: parsed.seasonPass?.claimedFreeLevels ?? fallback.seasonPass.claimedFreeLevels,
        claimedPremiumLevels: parsed.seasonPass?.claimedPremiumLevels ?? fallback.seasonPass.claimedPremiumLevels
      },
      daily: {
        ...fallback.daily,
        ...(parsed.daily ?? {}),
        claimedQuestIds: parsed.daily?.claimedQuestIds ?? fallback.daily.claimedQuestIds,
        baselineStats: {
          ...fallback.daily.baselineStats,
          ...(parsed.daily?.baselineStats ?? {})
        }
      },
      spendLimitUsd: parsed.spendLimitUsd ?? fallback.spendLimitUsd,
      purchasePreviewHistory: parsed.purchasePreviewHistory ?? fallback.purchasePreviewHistory,
      completedOperations: parsed.completedOperations ?? fallback.completedOperations,
      operationRanks: parsed.operationRanks ?? fallback.operationRanks,
      operationHistory: parsed.operationHistory ?? fallback.operationHistory,
      pullHistory: parsed.pullHistory ?? [],
      completedEncounters: parsed.completedEncounters ?? [],
      completedActTwoContracts: parsed.completedActTwoContracts ?? fallback.completedActTwoContracts,
      actTwoPrepLedger: parsed.actTwoPrepLedger ?? fallback.actTwoPrepLedger,
      actTwoRouteEventLedger: parsed.actTwoRouteEventLedger ?? fallback.actTwoRouteEventLedger,
      actTwoMiniBossDefeated: parsed.actTwoMiniBossDefeated ?? fallback.actTwoMiniBossDefeated,
      completedActThreeDives: parsed.completedActThreeDives ?? fallback.completedActThreeDives,
      actThreeRouteEventLedger: parsed.actThreeRouteEventLedger ?? fallback.actThreeRouteEventLedger,
      actThreeBossDefeated: parsed.actThreeBossDefeated ?? fallback.actThreeBossDefeated,
      completedActFourNodes: parsed.completedActFourNodes ?? fallback.completedActFourNodes,
      actFourBossDefeated: parsed.actFourBossDefeated ?? fallback.actFourBossDefeated
    };
  } catch {
    return fallback;
  }
}

function deckToInventory(deck: AccountState["deck"]): AccountState["cardInventory"] {
  return Object.fromEntries(deck.map((entry) => [entry.cardId, entry.count]));
}

export function saveAccount(account: AccountState): void {
  window.localStorage.setItem(SAVE_KEY, JSON.stringify(account));
}

export function resetAccount(): AccountState {
  const account = createInitialAccount();
  window.localStorage.setItem(SAVE_KEY, JSON.stringify(account));
  return account;
}
