export type Rarity = "R" | "SR" | "SSR" | "UR";
export type Archetype = "Burst" | "Control" | "Tempo" | "Barrier" | "Summon" | "Combo";
export type CardType = "attack" | "skill" | "ultimate";
export type EnemyType = "normal" | "elite" | "boss";
export type CampaignNodeKind = "battle" | "event" | "boss";
export type ShopProductType = "currency" | "cosmetic" | "pass" | "charity";
export type AppLanguage = "ru" | "en";
export type DailyQuestMetric = "battlesWon" | "cardsPlayed" | "summons" | "operationsCleared";
export type QuestMetric =
  | "battlesWon"
  | "bossesDefeated"
  | "cardsPlayed"
  | "summons"
  | "cardsAdded"
  | "eventsResolved"
  | "collectionSize"
  | "deckSize";

export interface Heroine {
  id: string;
  name: string;
  title: string;
  role: string;
  rarity: Rarity;
  archetype: Archetype;
  constellation: string;
  hp: number;
  passive: string;
  accent: string;
}

export interface CardDefinition {
  id: string;
  name: string;
  heroineId?: string;
  art?: string;
  type: CardType;
  rarity: Rarity;
  cost: number;
  attack?: number;
  block?: number;
  heal?: number;
  weak?: number;
  burn?: number;
  draw?: number;
  focus?: number;
  fortify?: number;
  energy?: number;
  costDown?: number;
  exhaust?: boolean;
  text: string;
}

export interface DeckEntry {
  cardId: string;
  count: number;
}

export interface EnemyIntent {
  label: string;
  damage?: number;
  hits?: number;
  shield?: number;
  weak?: number;
  energyTax?: number;
  burn?: number;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  type: EnemyType;
  hp: number;
  armor: number;
  accent: string;
  special: string;
  reward: {
    stella: number;
    crystals?: number;
    tickets?: number;
    cardChoice?: boolean;
  };
  intents: EnemyIntent[];
}

export interface RewardBundle {
  stella: number;
  crystals?: number;
  tickets?: number;
  memorySigils?: number;
  exp?: number;
  cardChoice?: boolean;
}

export interface CampaignNode {
  id: string;
  title: string;
  district: string;
  story: string;
  scene: {
    heroineId: string;
    mood: string;
    line: string;
    stakes: string;
    choices: string[];
  };
  kind: CampaignNodeKind;
  enemyId?: string;
  reward: RewardBundle;
}

export interface ActTwoContract {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  rule: "time-tax" | "speed-shield" | "memory-bargain";
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  reward: RewardBundle;
}

export type ActTwoPrepChoiceId = "safe-route" | "express-route" | "memory-wager";
export type ActTwoRouteConsequenceId = "safety-seal" | "express-heat" | "memory-debt";
export type ActTwoMiniBossPhaseId = "opening" | "verdict" | "derailment";
export type ActThreeBossPhaseId = "descent" | "heart" | "breach";
export type ActTwoRouteEventChoiceId =
  | "inspect-switch"
  | "rush-switch"
  | "rescue-passengers"
  | "chase-echo"
  | "seal-debt"
  | "spend-debt";
export type ActTwoRouteEventEffectId = "next-shield" | "next-energy-risk" | "next-weak" | "next-focus-risk" | "arbiter-shield" | "arbiter-focus-risk";

export interface ActTwoRouteConsequence {
  id: ActTwoRouteConsequenceId;
  title: string;
  description: string;
  combatEffect: string;
}

export interface ActTwoPrepChoice {
  id: ActTwoPrepChoiceId;
  title: string;
  intent: string;
  description: string;
  combatPreview: string;
  rewardPreview: string;
  consequence: ActTwoRouteConsequence;
}

export interface ActTwoPrepSelection {
  contractId: string;
  prepChoiceId: ActTwoPrepChoiceId;
  consequenceId: ActTwoRouteConsequenceId;
  title: string;
}

export interface ActTwoRouteEventChoice {
  id: ActTwoRouteEventChoiceId;
  title: string;
  description: string;
  effectId: ActTwoRouteEventEffectId;
  effectPreview: string;
  reward: RewardBundle;
}

export interface ActTwoRouteEvent {
  id: string;
  title: string;
  district: string;
  afterContractId: string;
  targetId: string;
  heroineId: string;
  mood: string;
  line: string;
  stakes: string;
  choices: ActTwoRouteEventChoice[];
}

export interface ActTwoRouteEventSelection {
  eventId: string;
  choiceId: ActTwoRouteEventChoiceId;
  effectId: ActTwoRouteEventEffectId;
  targetId: string;
  title: string;
}

export interface ActTwoMiniBossPhaseRule {
  id: ActTwoMiniBossPhaseId;
  threshold: number;
  title: string;
  description: string;
  effect: string;
  shield: number;
  energyPenalty: number;
}

export interface ActTwoMiniBossDefinition {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  requiredContracts: number;
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  phaseRules: ActTwoMiniBossPhaseRule[];
  reward: RewardBundle;
}

export type ActThreeDiveRule = "pressure-tide" | "oxygen-debt" | "focus-echo";
export type ActThreeRouteChoiceId = "save-vesta-name" | "raise-oxygen-bell" | "seal-salt-ledger";
export type ActThreeRouteEffectId = "boss-weak" | "player-breath" | "boss-shield-break";
export type ActFourNodeRule = "meteor-countdown" | "tailwind-burn";
export type ActFourBossPhaseId = "approach" | "perihelion" | "impact";

export interface ActThreeDive {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  rule: ActThreeDiveRule;
  requiredDiveId?: string;
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  combatRule: {
    title: string;
    description: string;
    effect: string;
  };
  reward: RewardBundle;
}

export interface ActThreeRouteChoice {
  id: ActThreeRouteChoiceId;
  title: string;
  description: string;
  effectId: ActThreeRouteEffectId;
  effectPreview: string;
  reward: RewardBundle;
}

export interface ActThreeRouteEvent {
  id: string;
  title: string;
  district: string;
  requiredDiveIds: string[];
  heroineId: string;
  mood: string;
  line: string;
  stakes: string;
  choices: ActThreeRouteChoice[];
}

export interface ActThreeRouteSelection {
  eventId: string;
  choiceId: ActThreeRouteChoiceId;
  effectId: ActThreeRouteEffectId;
  title: string;
}

export interface ActThreeBossPhaseRule {
  id: ActThreeBossPhaseId;
  threshold: number;
  title: string;
  description: string;
  effect: string;
  shield: number;
  energyPenalty: number;
  selfDamage?: number;
}

export interface ActThreeBossDefinition {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  requiredDiveIds: string[];
  requiredRouteEventId: string;
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  phaseRules: ActThreeBossPhaseRule[];
  reward: RewardBundle;
}

export interface ActFourNode {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  rule: ActFourNodeRule;
  requiredNodeId?: string;
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  combatRule: {
    title: string;
    description: string;
    effect: string;
  };
  reward: RewardBundle;
}

export interface ActFourBossPhaseRule {
  id: ActFourBossPhaseId;
  threshold: number;
  title: string;
  description: string;
  effect: string;
  shield: number;
  energyPenalty: number;
  burn?: number;
  selfDamage?: number;
}

export interface ActFourBossDefinition {
  id: string;
  title: string;
  district: string;
  heroineId: string;
  enemyId: string;
  requiredNodeIds: string[];
  briefing: {
    mood: string;
    line: string;
    stakes: string;
  };
  aftermath: {
    mood: string;
    line: string;
    stakes: string;
  };
  premise: string;
  modifier: string;
  payoff: string;
  phaseRules: ActFourBossPhaseRule[];
  reward: RewardBundle;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
  reward: RewardBundle;
}

export interface DailyLoginReward {
  day: number;
  title: string;
  reward: RewardBundle;
}

export interface DailyQuestDefinition {
  id: string;
  title: string;
  description: string;
  metric: DailyQuestMetric;
  target: number;
  reward: RewardBundle;
}

export type SeasonRewardTrack = "free" | "premium";
export type OperationUnlockGate = "start" | "actTwoMiniBoss" | "actThreeBoss" | "actFourBoss";

export interface SeasonPassMilestone {
  level: number;
  xp: number;
  title: string;
  freeReward: RewardBundle;
  premiumReward: RewardBundle;
}

export interface OperationDefinition {
  id: string;
  title: string;
  district: string;
  threat: "low" | "medium" | "high";
  unlockGate?: OperationUnlockGate;
  endgame?: boolean;
  recommendedArchetypes?: Archetype[];
  masteryLabel?: string;
  recommendedPower: number;
  scoreTarget: number;
  modifier: string;
  description: string;
  reward: RewardBundle;
  firstClearReward?: RewardBundle;
}

export interface ShopProduct {
  id: string;
  title: string;
  type: ShopProductType;
  priceUsd: number;
  description: string;
  contents: string[];
  charityEligible?: boolean;
  disabledReason: string;
}

export interface CombatCard {
  instanceId: string;
  cardId: string;
  tempCost?: number;
  passiveCostReduction?: number;
}

export interface CombatPassiveEffects {
  criticalCardFocus: number;
  bossWeakBonus: number;
  shieldCardInterval: number;
  shieldCounterCharges: number;
  counterDamage: number;
  cardChainDrawThreshold: number;
  overhealShield: number;
  eliteBurnBonus: number;
  firstAttackDamage: number;
  firstExhaustEnergy: number;
  firstCardCostReduction: number;
  firstBurnWeak: number;
  firstBlockBonus: number;
}

export interface CombatPassiveState {
  rosterApplied: boolean;
  activeHeroineIds: string[];
  triggeredHeroineIds: string[];
  cardsPlayed: number;
  blockCardsPlayed: number;
  counterCharges: number;
  irisAdaptation?: Archetype;
  effects: CombatPassiveEffects;
}

export interface CombatState {
  enemyId: string;
  enemyHp: number;
  enemyShield: number;
  playerHp: number;
  playerMaxHp: number;
  turn: number;
  energy: number;
  maxEnergy: number;
  shield: number;
  drawPile: CombatCard[];
  hand: CombatCard[];
  discardPile: CombatCard[];
  exhausted: CombatCard[];
  playerFocus: number;
  playerFortify: number;
  playerWeak: number;
  playerBurn: number;
  enemyWeak: number;
  enemyBurn: number;
  nextTurnEnergyPenalty: number;
  energyPenaltyAppliedThisTurn: number;
  pendingEnergyPenaltySourceIds: string[];
  appliedEnergyPenaltySourceIds: string[];
  shuffleSeed: number;
  reshuffleCount: number;
  passives: CombatPassiveState;
  bossPhaseId?: ActTwoMiniBossPhaseId | ActThreeBossPhaseId | ActFourBossPhaseId;
  bossPhaseTriggeredIds?: Array<ActTwoMiniBossPhaseId | ActThreeBossPhaseId | ActFourBossPhaseId>;
  phase: "player" | "won" | "lost";
  log: string[];
}

export interface PullResult {
  heroineId: string;
  rarity: Rarity;
  isDuplicate: boolean;
  memorySigils: number;
  pityBefore: number;
  pityAfter: number;
}

export interface AccountHeroine {
  copies: number;
  level: number;
  trust: number;
}

export interface AccountStats {
  battlesWon: number;
  battlesLost: number;
  cardsPlayed: number;
  summons: number;
  cardsAdded: number;
  bossesDefeated: number;
  eventsResolved: number;
  questsClaimed: number;
  operationsCleared: number;
  bestOperationScore: number;
}

export interface UserSettings {
  language: AppLanguage;
  reducedMotion: boolean;
  highContrast: boolean;
  effectIntensity: number;
  musicVolume: number;
  sfxVolume: number;
  textSpeed: number;
}

export interface PurchaseHistoryEntry {
  productId: string;
  title: string;
  priceUsd: number;
  at: string;
  mode: "preview";
}

export interface SeasonPassState {
  premiumPreview: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
}

export type DailyStatsSnapshot = Record<DailyQuestMetric, number>;

export interface DailyState {
  dayKey: string;
  loginClaimed: boolean;
  streak: number;
  claimedQuestIds: string[];
  baselineStats: DailyStatsSnapshot;
}

export interface OperationHistoryEntry {
  operationId: string;
  title: string;
  score: number;
  readiness: number;
  rank?: number;
  firstClear?: boolean;
  endgame?: boolean;
  unlockGate?: OperationUnlockGate;
  masteryLabel?: string;
  reward: RewardBundle;
  at: string;
}

export interface AccountState {
  accountLevel: number;
  accountExp: number;
  tutorialStep: number;
  tutorialCompleted: boolean;
  seenStoryScenes: string[];
  stella: number;
  crystals: number;
  tickets: number;
  memorySigils: number;
  pity: number;
  tenCounter: number;
  collection: Record<string, AccountHeroine>;
  cardInventory: Record<string, number>;
  deck: DeckEntry[];
  claimedQuestIds: string[];
  completedNodes: string[];
  stats: AccountStats;
  settings: UserSettings;
  seasonPass: SeasonPassState;
  daily: DailyState;
  spendLimitUsd: number;
  purchasePreviewHistory: PurchaseHistoryEntry[];
  completedOperations: string[];
  operationRanks: Record<string, number>;
  operationHistory: OperationHistoryEntry[];
  pullHistory: PullResult[];
  campaignIndex: number;
  completedEncounters: string[];
  completedActTwoContracts: string[];
  actTwoPrepLedger: ActTwoPrepSelection[];
  actTwoRouteEventLedger: ActTwoRouteEventSelection[];
  actTwoMiniBossDefeated: boolean;
  completedActThreeDives: string[];
  actThreeRouteEventLedger: ActThreeRouteSelection[];
  actThreeBossDefeated: boolean;
  completedActFourNodes: string[];
  actFourBossDefeated: boolean;
}
