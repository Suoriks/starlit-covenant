import { dailyLoginRewards, heroines } from "../data/gameData";
import type {
  AccountState,
  ActThreeBossDefinition,
  ActThreeDive,
  ActThreeRouteChoice,
  ActThreeRouteEvent,
  ActFourBossDefinition,
  ActFourNode,
  AccountStats,
  ActTwoContract,
  ActTwoMiniBossDefinition,
  ActTwoPrepChoice,
  ActTwoRouteEvent,
  ActTwoRouteEventChoice,
  DailyQuestDefinition,
  DailyState,
  DailyStatsSnapshot,
  DeckEntry,
  OperationDefinition,
  OperationHistoryEntry,
  QuestDefinition,
  QuestMetric,
  RewardBundle,
  SeasonPassMilestone,
  SeasonRewardTrack
} from "./types";

export const DECK_MIN_SIZE = 15;
export const DECK_MAX_SIZE = 30;
const dailyStatKeys = ["battlesWon", "cardsPlayed", "summons", "operationsCleared"] as const;

export function nextLevelExp(level: number): number {
  return 90 + level * 35;
}

export function awardReward(account: AccountState, reward: RewardBundle): AccountState {
  return awardExperience(
    {
      ...account,
      stella: account.stella + reward.stella,
      crystals: account.crystals + (reward.crystals ?? 0),
      tickets: account.tickets + (reward.tickets ?? 0),
      memorySigils: account.memorySigils + (reward.memorySigils ?? 0)
    },
    reward.exp ?? 0
  );
}

export function awardExperience(account: AccountState, amount: number): AccountState {
  let accountLevel = account.accountLevel;
  let accountExp = account.accountExp + amount;

  while (accountExp >= nextLevelExp(accountLevel)) {
    accountExp -= nextLevelExp(accountLevel);
    accountLevel += 1;
  }

  return {
    ...account,
    accountLevel,
    accountExp
  };
}

export function questProgress(account: AccountState, quest: QuestDefinition): number {
  switch (quest.metric) {
    case "collectionSize":
      return Object.keys(account.collection).length;
    case "deckSize":
      return account.deck.reduce((sum, entry) => sum + entry.count, 0);
    default:
      return account.stats[quest.metric as Exclude<QuestMetric, "collectionSize" | "deckSize">];
  }
}

export function deckSize(deck: DeckEntry[]): number {
  return deck.reduce((sum, entry) => sum + entry.count, 0);
}

export function cardCountInDeck(deck: DeckEntry[], cardId: string): number {
  return deck.find((entry) => entry.cardId === cardId)?.count ?? 0;
}

export function canAddCardToDeck(account: AccountState, cardId: string): boolean {
  return deckSize(account.deck) < DECK_MAX_SIZE && cardCountInDeck(account.deck, cardId) < (account.cardInventory[cardId] ?? 0);
}

export function canRemoveCardFromDeck(account: AccountState, cardId: string): boolean {
  return deckSize(account.deck) > DECK_MIN_SIZE && cardCountInDeck(account.deck, cardId) > 0;
}

export function addCardToDeck(account: AccountState, cardId: string): AccountState {
  if (!canAddCardToDeck(account, cardId)) {
    return account;
  }
  return {
    ...account,
    deck: incrementDeckEntry(account.deck, cardId)
  };
}

export function removeCardFromDeck(account: AccountState, cardId: string): AccountState {
  if (!canRemoveCardFromDeck(account, cardId)) {
    return account;
  }
  return {
    ...account,
    deck: account.deck
      .map((entry) => (entry.cardId === cardId ? { ...entry, count: entry.count - 1 } : entry))
      .filter((entry) => entry.count > 0)
  };
}

export function awardCardToLibrary(account: AccountState, cardId: string, autoAddToDeck = true): AccountState {
  const withInventory = {
    ...account,
    cardInventory: {
      ...account.cardInventory,
      [cardId]: (account.cardInventory[cardId] ?? 0) + 1
    }
  };

  if (!autoAddToDeck || !canAddCardToDeck(withInventory, cardId)) {
    return withInventory;
  }

  return addCardToDeck(withInventory, cardId);
}

function incrementDeckEntry(deck: DeckEntry[], cardId: string): DeckEntry[] {
  const existing = deck.find((entry) => entry.cardId === cardId);
  if (existing) {
    return deck.map((entry) => (entry.cardId === cardId ? { ...entry, count: entry.count + 1 } : entry));
  }
  return [...deck, { cardId, count: 1 }];
}

export function createDailyState(stats: AccountStats, at = new Date()): DailyState {
  return {
    dayKey: dayKey(at),
    loginClaimed: false,
    streak: 0,
    claimedQuestIds: [],
    baselineStats: dailyStatsSnapshot(stats)
  };
}

export function refreshDailyState(account: AccountState, at = new Date()): AccountState {
  const currentDay = dayKey(at);
  if (account.daily.dayKey === currentDay) {
    return account;
  }

  const continuedStreak = account.daily.dayKey === previousDayKey(at) && account.daily.loginClaimed;
  return {
    ...account,
    daily: {
      dayKey: currentDay,
      loginClaimed: false,
      streak: continuedStreak ? account.daily.streak : 0,
      claimedQuestIds: [],
      baselineStats: dailyStatsSnapshot(account.stats)
    }
  };
}

export function currentDailyLoginReward(account: AccountState, at = new Date()) {
  const refreshed = refreshDailyState(account, at);
  const rewardIndex = (refreshed.daily.loginClaimed ? Math.max(0, refreshed.daily.streak - 1) : refreshed.daily.streak) % dailyLoginRewards.length;
  return dailyLoginRewards[rewardIndex];
}

export function canClaimDailyLogin(account: AccountState, at = new Date()): boolean {
  return !refreshDailyState(account, at).daily.loginClaimed;
}

export function claimDailyLogin(account: AccountState, at = new Date()): AccountState {
  const refreshed = refreshDailyState(account, at);
  if (refreshed.daily.loginClaimed) {
    return refreshed;
  }

  const reward = currentDailyLoginReward(refreshed, at);
  const rewarded = awardReward(refreshed, reward.reward);
  return {
    ...rewarded,
    daily: {
      ...rewarded.daily,
      loginClaimed: true,
      streak: refreshed.daily.streak + 1
    }
  };
}

export function dailyQuestProgress(account: AccountState, quest: DailyQuestDefinition, at = new Date()): number {
  const refreshed = refreshDailyState(account, at);
  return Math.max(0, refreshed.stats[quest.metric] - (refreshed.daily.baselineStats[quest.metric] ?? 0));
}

export function canClaimDailyQuest(account: AccountState, quest: DailyQuestDefinition, at = new Date()): boolean {
  const refreshed = refreshDailyState(account, at);
  return !refreshed.daily.claimedQuestIds.includes(quest.id) && dailyQuestProgress(refreshed, quest, at) >= quest.target;
}

export function claimDailyQuest(account: AccountState, quest: DailyQuestDefinition, at = new Date()): AccountState {
  const refreshed = refreshDailyState(account, at);
  if (!canClaimDailyQuest(refreshed, quest, at)) {
    return refreshed;
  }

  const rewarded = awardReward(refreshed, quest.reward);
  return {
    ...rewarded,
    daily: {
      ...rewarded.daily,
      claimedQuestIds: [...rewarded.daily.claimedQuestIds, quest.id]
    }
  };
}

function dailyStatsSnapshot(stats: AccountStats): DailyStatsSnapshot {
  return Object.fromEntries(dailyStatKeys.map((key) => [key, stats[key]])) as DailyStatsSnapshot;
}

function dayKey(at: Date): string {
  const year = at.getFullYear();
  const month = `${at.getMonth() + 1}`.padStart(2, "0");
  const day = `${at.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function previousDayKey(at: Date): string {
  const previous = new Date(at);
  previous.setDate(previous.getDate() - 1);
  return dayKey(previous);
}

export function canClaimQuest(account: AccountState, quest: QuestDefinition): boolean {
  return !account.claimedQuestIds.includes(quest.id) && questProgress(account, quest) >= quest.target;
}

export function claimQuest(account: AccountState, quest: QuestDefinition): AccountState {
  if (!canClaimQuest(account, quest)) {
    return account;
  }

  const rewarded = awardReward(account, quest.reward);
  return {
    ...rewarded,
    claimedQuestIds: [...rewarded.claimedQuestIds, quest.id],
    stats: {
      ...rewarded.stats,
      questsClaimed: rewarded.stats.questsClaimed + 1
    }
  };
}

export function completeActTwoContract(
  account: AccountState,
  contract: ActTwoContract,
  cardId?: string,
  rewardOverride?: RewardBundle,
  prepChoice?: ActTwoPrepChoice
): AccountState {
  if (account.completedActTwoContracts.includes(contract.id)) {
    return account;
  }

  const reward = rewardOverride ?? contract.reward;
  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, reward);
  const ledgerEntry = prepChoice
    ? {
        contractId: contract.id,
        prepChoiceId: prepChoice.id,
        consequenceId: prepChoice.consequence.id,
        title: prepChoice.title
      }
    : null;
  return {
    ...rewarded,
    completedActTwoContracts: [...rewarded.completedActTwoContracts, contract.id],
    actTwoPrepLedger: ledgerEntry ? [...rewarded.actTwoPrepLedger.filter((entry) => entry.contractId !== contract.id), ledgerEntry] : rewarded.actTwoPrepLedger,
    stats: {
      ...rewarded.stats,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function canResolveActTwoRouteEvent(account: AccountState, event: ActTwoRouteEvent): boolean {
  return account.completedActTwoContracts.includes(event.afterContractId) && !account.actTwoRouteEventLedger.some((entry) => entry.eventId === event.id);
}

export function completeActTwoRouteEvent(account: AccountState, event: ActTwoRouteEvent, choice: ActTwoRouteEventChoice): AccountState {
  if (!canResolveActTwoRouteEvent(account, event)) {
    return account;
  }

  const rewarded = awardReward(account, choice.reward);
  return {
    ...rewarded,
    actTwoRouteEventLedger: [
      ...rewarded.actTwoRouteEventLedger,
      {
        eventId: event.id,
        choiceId: choice.id,
        effectId: choice.effectId,
        targetId: event.targetId,
        title: choice.title
      }
    ],
    stats: {
      ...rewarded.stats,
      eventsResolved: rewarded.stats.eventsResolved + 1
    }
  };
}

export function canStartActTwoContract(account: AccountState, contract: ActTwoContract, routeEvents: ActTwoRouteEvent[] = []): boolean {
  if (account.completedActTwoContracts.includes(contract.id)) {
    return false;
  }
  const requiredEvent = routeEvents.find((event) => event.targetId === contract.id);
  return !requiredEvent || account.actTwoRouteEventLedger.some((entry) => entry.eventId === requiredEvent.id);
}

export function canStartActTwoMiniBoss(account: AccountState, miniBoss: ActTwoMiniBossDefinition, requiredRouteEvents = 0): boolean {
  const uniqueCompleted = new Set(account.completedActTwoContracts);
  const uniqueLedgerContracts = new Set(account.actTwoPrepLedger.map((entry) => entry.contractId));
  const uniqueRouteEvents = new Set(account.actTwoRouteEventLedger.map((entry) => entry.eventId));
  return (
    !account.actTwoMiniBossDefeated &&
    uniqueCompleted.size >= miniBoss.requiredContracts &&
    uniqueLedgerContracts.size >= miniBoss.requiredContracts &&
    uniqueRouteEvents.size >= requiredRouteEvents
  );
}

export function completeActTwoMiniBoss(account: AccountState, miniBoss: ActTwoMiniBossDefinition, cardId?: string): AccountState {
  if (account.actTwoMiniBossDefeated) {
    return account;
  }

  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, miniBoss.reward);
  return {
    ...rewarded,
    actTwoMiniBossDefeated: true,
    stats: {
      ...rewarded.stats,
      bossesDefeated: rewarded.stats.bossesDefeated + 1,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function canStartActThreeDive(account: AccountState, dive: ActThreeDive): boolean {
  const previousDiveCleared = !dive.requiredDiveId || account.completedActThreeDives.includes(dive.requiredDiveId);
  return account.actTwoMiniBossDefeated && previousDiveCleared && !account.completedActThreeDives.includes(dive.id);
}

export function completeActThreeDive(account: AccountState, dive: ActThreeDive, cardId?: string): AccountState {
  if (account.completedActThreeDives.includes(dive.id)) {
    return account;
  }

  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, dive.reward);
  return {
    ...rewarded,
    completedActThreeDives: [...rewarded.completedActThreeDives, dive.id],
    stats: {
      ...rewarded.stats,
      battlesWon: rewarded.stats.battlesWon + 1,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function canResolveActThreeRouteEvent(account: AccountState, event: ActThreeRouteEvent): boolean {
  const completed = new Set(account.completedActThreeDives);
  return (
    account.actTwoMiniBossDefeated &&
    event.requiredDiveIds.every((diveId) => completed.has(diveId)) &&
    !account.actThreeRouteEventLedger.some((entry) => entry.eventId === event.id)
  );
}

export function resolveActThreeRouteEvent(account: AccountState, event: ActThreeRouteEvent, choice: ActThreeRouteChoice): AccountState {
  if (!canResolveActThreeRouteEvent(account, event)) {
    return account;
  }

  const rewarded = awardReward(account, choice.reward);
  return {
    ...rewarded,
    actThreeRouteEventLedger: [
      ...rewarded.actThreeRouteEventLedger,
      {
        eventId: event.id,
        choiceId: choice.id,
        effectId: choice.effectId,
        title: choice.title
      }
    ],
    stats: {
      ...rewarded.stats,
      eventsResolved: rewarded.stats.eventsResolved + 1
    }
  };
}

export function canStartActThreeBoss(account: AccountState, boss: ActThreeBossDefinition): boolean {
  const completed = new Set(account.completedActThreeDives);
  const routeEventResolved = account.actThreeRouteEventLedger.some((entry) => entry.eventId === boss.requiredRouteEventId);
  return !account.actThreeBossDefeated && boss.requiredDiveIds.every((diveId) => completed.has(diveId)) && routeEventResolved;
}

export function completeActThreeBoss(account: AccountState, boss: ActThreeBossDefinition, cardId?: string): AccountState {
  if (account.actThreeBossDefeated) {
    return account;
  }

  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, boss.reward);
  return {
    ...rewarded,
    actThreeBossDefeated: true,
    stats: {
      ...rewarded.stats,
      bossesDefeated: rewarded.stats.bossesDefeated + 1,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function canStartActFourNode(account: AccountState, node: ActFourNode): boolean {
  const previousNodeCleared = !node.requiredNodeId || account.completedActFourNodes.includes(node.requiredNodeId);
  return account.actThreeBossDefeated && previousNodeCleared && !account.completedActFourNodes.includes(node.id);
}

export function completeActFourNode(account: AccountState, node: ActFourNode, cardId?: string): AccountState {
  if (account.completedActFourNodes.includes(node.id)) {
    return account;
  }

  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, node.reward);
  return {
    ...rewarded,
    completedActFourNodes: [...rewarded.completedActFourNodes, node.id],
    stats: {
      ...rewarded.stats,
      battlesWon: rewarded.stats.battlesWon + 1,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function canStartActFourBoss(account: AccountState, boss: ActFourBossDefinition): boolean {
  const completed = new Set(account.completedActFourNodes);
  return account.actThreeBossDefeated && !account.actFourBossDefeated && boss.requiredNodeIds.every((nodeId) => completed.has(nodeId));
}

export function completeActFourBoss(account: AccountState, boss: ActFourBossDefinition, cardId?: string): AccountState {
  if (account.actFourBossDefeated) {
    return account;
  }

  const accountWithCard = cardId ? awardCardToLibrary(account, cardId, true) : account;
  const rewarded = awardReward(accountWithCard, boss.reward);
  return {
    ...rewarded,
    actFourBossDefeated: true,
    stats: {
      ...rewarded.stats,
      bossesDefeated: rewarded.stats.bossesDefeated + 1,
      eventsResolved: rewarded.stats.eventsResolved + 1,
      cardsAdded: rewarded.stats.cardsAdded + (cardId ? 1 : 0)
    }
  };
}

export function seasonPassProgress(account: AccountState): number {
  const collectionSize = Object.keys(account.collection).length;
  const deckSize = account.deck.reduce((sum, entry) => sum + entry.count, 0);

  return (
    account.stats.battlesWon * 120 +
    account.stats.bossesDefeated * 260 +
    account.stats.cardsPlayed * 8 +
    account.stats.summons * 45 +
    account.stats.cardsAdded * 70 +
    account.stats.eventsResolved * 120 +
    account.stats.questsClaimed * 140 +
    account.stats.operationsCleared * 110 +
    Math.floor(account.stats.bestOperationScore / 12) +
    Math.max(0, collectionSize - 3) * 90 +
    Math.max(0, deckSize - 20) * 18
  );
}

export function rosterPower(account: AccountState): number {
  const rarityPower = { R: 34, SR: 52, SSR: 78, UR: 120 };
  const collectionPower = Object.entries(account.collection).reduce((sum, [heroineId, entry]) => {
    const heroine = heroines.find((candidate) => candidate.id === heroineId);
    const rarity = heroine?.rarity ?? "R";
    return sum + rarityPower[rarity] + entry.level * 12 + entry.trust * 8 + Math.max(0, entry.copies - 1) * 4;
  }, 0);
  const deckPower = account.deck.reduce((sum, entry) => sum + entry.count * 9, 0);
  const accountPower = account.accountLevel * 18 + Math.floor(account.memorySigils / 6);
  return collectionPower + deckPower + accountPower;
}

export function operationReadiness(account: AccountState, operation: OperationDefinition): number {
  return Math.max(0, Math.min(150, Math.round((rosterPower(account) / operation.recommendedPower) * 100)));
}

export function isOperationUnlocked(account: AccountState, operation: OperationDefinition): boolean {
  switch (operation.unlockGate ?? "start") {
    case "actTwoMiniBoss":
      return account.actTwoMiniBossDefeated;
    case "actThreeBoss":
      return account.actThreeBossDefeated;
    case "actFourBoss":
      return account.actFourBossDefeated;
    case "start":
    default:
      return true;
  }
}

export function operationUnlockLabel(operation: OperationDefinition): string {
  switch (operation.unlockGate ?? "start") {
    case "actTwoMiniBoss":
      return "Открывается после Арбитра Небесного вокзала.";
    case "actThreeBoss":
      return "Открывается после Сердца утонувшей звезды.";
    case "actFourBoss":
      return "Открывается после Сестры кометы и ответа об Элиане.";
    case "start":
    default:
      return "Доступно сразу.";
  }
}

export function operationMasteryRank(account: AccountState, operation: OperationDefinition): number {
  return account.operationRanks[operation.id] ?? 0;
}

export function operationScore(account: AccountState, operation: OperationDefinition): number {
  const readiness = operationReadiness(account, operation);
  const streakBonus = Math.min(120, account.stats.operationsCleared * 12);
  const collectionBonus = Object.keys(account.collection).length * 14;
  const masteryBonus = operationMasteryRank(account, operation) * 36;
  const archetypeBonus = operationArchetypeBonus(account, operation);
  const score = Math.round(operation.scoreTarget * (readiness / 100) + streakBonus + collectionBonus + archetypeBonus + masteryBonus);
  return Math.max(50, score);
}

function operationArchetypeBonus(account: AccountState, operation: OperationDefinition): number {
  if (operation.recommendedArchetypes?.length) {
    return Object.keys(account.collection).reduce((sum, heroineId) => {
      const heroine = heroines.find((candidate) => candidate.id === heroineId);
      return sum + (heroine && operation.recommendedArchetypes?.includes(heroine.archetype) ? 34 : 0);
    }, 0);
  }
  if (operation.id !== "op_archive_lockdown") {
    return 0;
  }
  return Object.keys(account.collection).reduce((sum, heroineId) => {
    const heroine = heroines.find((candidate) => candidate.id === heroineId);
    return sum + (heroine?.archetype === "Control" || heroine?.archetype === "Barrier" ? 36 : 0);
  }, 0);
}

export function completeOperation(account: AccountState, operation: OperationDefinition, at = new Date().toISOString()): AccountState {
  if (!isOperationUnlocked(account, operation)) {
    return account;
  }
  const readiness = operationReadiness(account, operation);
  const score = operationScore(account, operation);
  const rewardScale = readiness >= 100 ? 1 : Math.max(0.55, readiness / 130);
  const firstClear = !account.completedOperations.includes(operation.id);
  const baseReward = scaleReward(operation.reward, rewardScale);
  const reward = firstClear && operation.firstClearReward ? combineRewards(baseReward, operation.firstClearReward) : baseReward;
  const rewarded = awardReward(account, reward);
  const nextRank = operationMasteryRank(account, operation) + 1;
  const history: OperationHistoryEntry = {
    operationId: operation.id,
    title: operation.title,
    score,
    readiness,
    rank: nextRank,
    firstClear,
    endgame: operation.endgame,
    unlockGate: operation.unlockGate ?? "start",
    masteryLabel: operation.masteryLabel,
    reward,
    at
  };

  return {
    ...rewarded,
    stats: {
      ...rewarded.stats,
      operationsCleared: rewarded.stats.operationsCleared + 1,
      bestOperationScore: Math.max(rewarded.stats.bestOperationScore, score)
    },
    completedOperations: firstClear ? [...rewarded.completedOperations, operation.id] : rewarded.completedOperations,
    operationRanks: {
      ...rewarded.operationRanks,
      [operation.id]: nextRank
    },
    operationHistory: [history, ...rewarded.operationHistory].slice(0, 12)
  };
}

function combineRewards(base: RewardBundle, bonus: RewardBundle): RewardBundle {
  return {
    stella: base.stella + bonus.stella,
    crystals: (base.crystals ?? 0) + (bonus.crystals ?? 0) || undefined,
    tickets: (base.tickets ?? 0) + (bonus.tickets ?? 0) || undefined,
    memorySigils: (base.memorySigils ?? 0) + (bonus.memorySigils ?? 0) || undefined,
    exp: (base.exp ?? 0) + (bonus.exp ?? 0) || undefined,
    cardChoice: Boolean(base.cardChoice || bonus.cardChoice)
  };
}

function scaleReward(reward: RewardBundle, scale: number): RewardBundle {
  return {
    stella: Math.max(1, Math.round(reward.stella * scale)),
    crystals: reward.crystals ? Math.max(1, Math.round(reward.crystals * scale)) : undefined,
    tickets: scale >= 0.95 ? reward.tickets : undefined,
    memorySigils: reward.memorySigils ? Math.max(1, Math.round(reward.memorySigils * scale)) : undefined,
    exp: reward.exp ? Math.max(1, Math.round(reward.exp * scale)) : undefined,
    cardChoice: reward.cardChoice
  };
}

export function canClaimSeasonReward(
  account: AccountState,
  milestone: SeasonPassMilestone,
  track: SeasonRewardTrack
): boolean {
  if (seasonPassProgress(account) < milestone.xp) {
    return false;
  }
  if (track === "premium" && !account.seasonPass.premiumPreview) {
    return false;
  }
  const claimedLevels =
    track === "free" ? account.seasonPass.claimedFreeLevels : account.seasonPass.claimedPremiumLevels;
  return !claimedLevels.includes(milestone.level);
}

export function claimSeasonReward(
  account: AccountState,
  milestone: SeasonPassMilestone,
  track: SeasonRewardTrack
): AccountState {
  if (!canClaimSeasonReward(account, milestone, track)) {
    return account;
  }

  const reward = track === "free" ? milestone.freeReward : milestone.premiumReward;
  const rewarded = awardReward(account, reward);
  return {
    ...rewarded,
    seasonPass: {
      ...rewarded.seasonPass,
      claimedFreeLevels:
        track === "free"
          ? [...rewarded.seasonPass.claimedFreeLevels, milestone.level]
          : rewarded.seasonPass.claimedFreeLevels,
      claimedPremiumLevels:
        track === "premium"
          ? [...rewarded.seasonPass.claimedPremiumLevels, milestone.level]
          : rewarded.seasonPass.claimedPremiumLevels
    }
  };
}

export function enableSeasonPremiumPreview(account: AccountState): AccountState {
  if (account.seasonPass.premiumPreview) {
    return account;
  }
  return {
    ...account,
    seasonPass: {
      ...account.seasonPass,
      premiumPreview: true
    }
  };
}

export function heroUpgradeCost(level: number): { stella: number; memorySigils: number } {
  return {
    stella: 30 + level * 18,
    memorySigils: level >= 4 ? 10 + level * 3 : 0
  };
}

export function canUpgradeHero(account: AccountState, heroineId: string): boolean {
  const entry = account.collection[heroineId];
  if (!entry || entry.level >= 10) {
    return false;
  }
  const cost = heroUpgradeCost(entry.level);
  return account.stella >= cost.stella && account.memorySigils >= cost.memorySigils;
}

export function upgradeHero(account: AccountState, heroineId: string): AccountState {
  const entry = account.collection[heroineId];
  if (!entry || !canUpgradeHero(account, heroineId)) {
    return account;
  }

  const cost = heroUpgradeCost(entry.level);
  return {
    ...account,
    stella: account.stella - cost.stella,
    memorySigils: account.memorySigils - cost.memorySigils,
    collection: {
      ...account.collection,
      [heroineId]: {
        ...entry,
        level: entry.level + 1,
        trust: entry.trust + (entry.level % 2 === 0 ? 1 : 0)
      }
    }
  };
}
