import { heroines } from "../data/gameData";
import type {
  AccountState,
  Archetype,
  CombatPassiveEffects,
  CombatPassiveState
} from "./types";

export interface RosterCombatBonuses {
  maxHp: number;
  startingShield: number;
  startingFocus: number;
  maxEnergy: number;
  levelGrowth: number;
  trustGrowth: number;
  copyGrowth: number;
}

const EMPTY_EFFECTS: CombatPassiveEffects = {
  criticalCardFocus: 0,
  bossWeakBonus: 0,
  shieldCardInterval: 0,
  shieldCounterCharges: 0,
  counterDamage: 0,
  cardChainDrawThreshold: 0,
  overhealShield: 0,
  eliteBurnBonus: 0,
  firstAttackDamage: 0,
  firstExhaustEnergy: 0,
  firstCardCostReduction: 0,
  firstBurnWeak: 0,
  firstBlockBonus: 0
};

const PASSIVE_EFFECTS: Record<string, Partial<CombatPassiveEffects>> = {
  aya: { criticalCardFocus: 2 },
  rin: { bossWeakBonus: 1 },
  elisa: { shieldCardInterval: 3, shieldCounterCharges: 2, counterDamage: 2 },
  mira: { cardChainDrawThreshold: 3 },
  nao: { overhealShield: 4 },
  vesta: { eliteBurnBonus: 1 },
  yuna: { firstAttackDamage: 2 },
  sera: { firstExhaustEnergy: 1 },
  tomoe: { firstCardCostReduction: 1 },
  lilia: { firstBurnWeak: 1 },
  karen: { firstBlockBonus: 2 }
};

const ARCHETYPE_PRIORITY: Archetype[] = ["Burst", "Control", "Tempo", "Barrier", "Summon", "Combo"];
const heroineById = new Map(heroines.map((heroine) => [heroine.id, heroine]));

export function createEmptyCombatPassiveState(): CombatPassiveState {
  return {
    rosterApplied: false,
    activeHeroineIds: [],
    triggeredHeroineIds: [],
    cardsPlayed: 0,
    blockCardsPlayed: 0,
    counterCharges: 0,
    effects: { ...EMPTY_EFFECTS }
  };
}

export function createRosterPassiveState(account: AccountState): CombatPassiveState {
  const activeHeroineIds = heroines
    .map((heroine) => heroine.id)
    .filter((heroineId) => Boolean(account.collection[heroineId]));
  const effects = { ...EMPTY_EFFECTS };

  for (const heroineId of activeHeroineIds) {
    const configured = PASSIVE_EFFECTS[heroineId];
    if (!configured) {
      continue;
    }
    for (const key of Object.keys(configured) as Array<keyof CombatPassiveEffects>) {
      effects[key] += configured[key] ?? 0;
    }
  }

  return {
    rosterApplied: true,
    activeHeroineIds,
    triggeredHeroineIds: [],
    cardsPlayed: 0,
    blockCardsPlayed: 0,
    counterCharges: 0,
    irisAdaptation: activeHeroineIds.includes("iris") ? rarestRosterArchetype(activeHeroineIds) : undefined,
    effects
  };
}

export function getRosterCombatBonuses(account: AccountState): RosterCombatBonuses {
  let levelGrowth = 0;
  let trustGrowth = 0;
  let copyGrowth = 0;

  for (const [heroineId, entry] of Object.entries(account.collection)) {
    if (!heroineById.has(heroineId)) {
      continue;
    }
    levelGrowth += Math.max(0, entry.level - 1);
    trustGrowth += Math.max(0, entry.trust - 1);
    copyGrowth += Math.max(0, entry.copies - 1);
  }

  return {
    maxHp: Math.min(24, levelGrowth + trustGrowth),
    startingShield: Math.min(12, trustGrowth * 2 + copyGrowth),
    startingFocus: Math.min(2, Math.floor(trustGrowth / 3)),
    maxEnergy: Math.min(2, Math.floor(levelGrowth / 12)),
    levelGrowth,
    trustGrowth,
    copyGrowth
  };
}

export function hasActivePassive(state: CombatPassiveState, heroineId: string): boolean {
  return state.activeHeroineIds.includes(heroineId);
}

export function hasUntriggeredPassive(state: CombatPassiveState, heroineId: string): boolean {
  return hasActivePassive(state, heroineId) && !state.triggeredHeroineIds.includes(heroineId);
}

export function markPassiveTriggered(state: CombatPassiveState, heroineId: string): void {
  if (!state.triggeredHeroineIds.includes(heroineId)) {
    state.triggeredHeroineIds.push(heroineId);
  }
}

function rarestRosterArchetype(activeHeroineIds: string[]): Archetype {
  const counts = new Map<Archetype, number>();
  const rosterWithoutIris = activeHeroineIds.filter((heroineId) => heroineId !== "iris");
  const sourceIds = rosterWithoutIris.length > 0 ? rosterWithoutIris : activeHeroineIds;

  for (const heroineId of sourceIds) {
    const archetype = heroineById.get(heroineId)?.archetype;
    if (archetype) {
      counts.set(archetype, (counts.get(archetype) ?? 0) + 1);
    }
  }

  return [...counts.entries()].sort((left, right) => {
    const countDelta = left[1] - right[1];
    return countDelta || ARCHETYPE_PRIORITY.indexOf(left[0]) - ARCHETYPE_PRIORITY.indexOf(right[0]);
  })[0]?.[0] ?? "Combo";
}
