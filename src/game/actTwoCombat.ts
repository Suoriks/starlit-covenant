import { createCombat, getCardCost, getEnemy } from "./combat";
import { applyRosterBonuses } from "./rosterCombat";
import { applyBossPhaseEnergyPenalty } from "./bossPhase";
import type {
  AccountState,
  ActTwoContract,
  ActTwoMiniBossDefinition,
  ActTwoMiniBossPhaseId,
  ActTwoPrepChoice,
  ActTwoPrepSelection,
  ActTwoRouteConsequenceId,
  ActTwoRouteEventEffectId,
  ActTwoRouteEventSelection,
  CombatState,
  RewardBundle
} from "./types";

export function createActTwoCombat(contract: ActTwoContract, account: AccountState, prepChoice?: ActTwoPrepChoice): CombatState {
  const base = createCombat(contract.enemyId, account.deck, account.campaignIndex + account.completedActTwoContracts.length + 11);
  const tuned =
    contract.rule === "memory-bargain"
      ? {
          ...base,
          playerMaxHp: 48,
          playerHp: 48,
          maxEnergy: 4,
          energy: 4,
          log: [...base.log, "Контракт памяти: +1 энергия, но маршрут начинается с 48 HP."].slice(-8)
      }
      : base;
  const prepared = prepChoice ? applyActTwoPrepChoice(tuned, prepChoice) : tuned;
  const routed = applyActTwoRouteEventEffects(prepared, account.actTwoRouteEventLedger, contract.id);

  return applyRosterBonuses(
    applyActTwoStartOfTurn(contract, {
      ...routed,
      log: [`Act II: ${contract.title}.`, ...routed.log].slice(-8)
    }),
    account
  );
}

export function applyActTwoPrepChoice(state: CombatState, prepChoice: ActTwoPrepChoice): CombatState {
  if (prepChoice.id === "safe-route") {
    return {
      ...state,
      playerMaxHp: state.playerMaxHp + 4,
      playerHp: state.playerHp + 4,
      shield: state.shield + 8,
      log: [...state.log, "Подготовка: безопасный маршрут дает +4 HP и +8 щита."].slice(-8)
    };
  }

  if (prepChoice.id === "express-route") {
    return {
      ...state,
      maxEnergy: state.maxEnergy + 1,
      energy: state.energy + 1,
      enemyShield: state.enemyShield + 6,
      log: [...state.log, "Подготовка: экспресс дает +1 энергию, враг начинает с +6 щита."].slice(-8)
    };
  }

  return {
    ...state,
    playerMaxHp: Math.max(36, state.playerMaxHp - 6),
    playerHp: Math.max(1, state.playerHp - 6),
    maxEnergy: state.maxEnergy + 1,
    energy: state.energy + 1,
    log: [...state.log, "Подготовка: ставка памяти снижает HP на 6 и дает +1 энергию."].slice(-8)
  };
}

export function getActTwoReward(contract: ActTwoContract, prepChoice?: ActTwoPrepChoice): RewardBundle {
  if (!prepChoice) {
    return contract.reward;
  }

  if (prepChoice.id === "express-route") {
    return {
      ...contract.reward,
      crystals: contract.reward.crystals ? Math.round(contract.reward.crystals * 1.2) : undefined,
      exp: contract.reward.exp ? Math.round(contract.reward.exp * 1.2) : undefined
    };
  }

  if (prepChoice.id === "memory-wager") {
    return {
      ...contract.reward,
      memorySigils: (contract.reward.memorySigils ?? 0) + 10
    };
  }

  return contract.reward;
}

export function summarizeActTwoRouteConsequences(ledger: ActTwoPrepSelection[]): Array<{
  consequenceId: ActTwoRouteConsequenceId;
  count: number;
  title: string;
  text: string;
}> {
  const counts = new Map<ActTwoRouteConsequenceId, number>();
  for (const entry of ledger) {
    counts.set(entry.consequenceId, (counts.get(entry.consequenceId) ?? 0) + 1);
  }

  const labels: Record<ActTwoRouteConsequenceId, { title: string; text: string }> = {
    "safety-seal": {
      title: "Печати свидетелей",
      text: "+6 max HP и +6 щита за каждую безопасную печать."
    },
    "express-heat": {
      title: "Жар экспресса",
      text: "+1 max energy команде, но +8 щита Арбитру за каждый экспресс."
    },
    "memory-debt": {
      title: "Долг памяти",
      text: "-4 max HP, +1 focus и +1 энергия за каждую ставку памяти."
    }
  };

  return Array.from(counts.entries()).map(([consequenceId, count]) => ({
    consequenceId,
    count,
    ...labels[consequenceId]
  }));
}

export function summarizeActTwoRouteEventEffects(ledger: ActTwoRouteEventSelection[]): Array<{
  effectId: ActTwoRouteEventEffectId;
  count: number;
  title: string;
  text: string;
}> {
  const counts = new Map<ActTwoRouteEventEffectId, number>();
  for (const entry of ledger) {
    counts.set(entry.effectId, (counts.get(entry.effectId) ?? 0) + 1);
  }

  const labels: Record<ActTwoRouteEventEffectId, { title: string; text: string }> = {
    "next-shield": {
      title: "Проверенная стрелка",
      text: "Следующий контракт начинает с +7 щита."
    },
    "next-energy-risk": {
      title: "Перегретая стрелка",
      text: "Следующий контракт начинает с +1 энергии, враг с +5 щита."
    },
    "next-weak": {
      title: "Спасенные пассажиры",
      text: "Следующий контракт начинает с 1 слабостью врага."
    },
    "next-focus-risk": {
      title: "Пойманное эхо",
      text: "Следующий контракт начинает с +1 фокусом, враг с +4 щита."
    },
    "arbiter-shield": {
      title: "Закрытый долг",
      text: "Мини-босс начинается с +8 щита отряда."
    },
    "arbiter-focus-risk": {
      title: "Потраченный долг",
      text: "Мини-босс начинается с +1 фокусом и +1 энергией, Арбитр с +6 щита."
    }
  };

  return Array.from(counts.entries()).map(([effectId, count]) => ({
    effectId,
    count,
    ...labels[effectId]
  }));
}

export function createActTwoMiniBossCombat(miniBoss: ActTwoMiniBossDefinition, account: AccountState): CombatState {
  const base = createCombat(miniBoss.enemyId, account.deck, account.campaignIndex + account.completedActTwoContracts.length + 37);
  const prepared = applyActTwoRouteEventEffects(applyActTwoRouteConsequences(base, account.actTwoPrepLedger), account.actTwoRouteEventLedger, miniBoss.id);
  return applyRosterBonuses(
    {
      ...prepared,
      bossPhaseId: "opening",
      bossPhaseTriggeredIds: ["opening"],
      log: [`Фаза Арбитра: ${miniBoss.phaseRules[0]?.title ?? "Открытие маршрута"}.`, `Act II финал: ${miniBoss.title}.`, ...prepared.log].slice(-8)
    },
    account
  );
}

export function applyActTwoRouteConsequences(state: CombatState, ledger: ActTwoPrepSelection[]): CombatState {
  let next = state;
  for (const entry of ledger) {
    if (entry.consequenceId === "safety-seal") {
      next = {
        ...next,
        playerMaxHp: next.playerMaxHp + 6,
        playerHp: next.playerHp + 6,
        shield: next.shield + 6,
        log: [...next.log, "Маршрут: печать свидетеля дает +6 HP и +6 щита."].slice(-8)
      };
    } else if (entry.consequenceId === "express-heat") {
      next = {
        ...next,
        maxEnergy: next.maxEnergy + 1,
        energy: next.energy + 1,
        enemyShield: next.enemyShield + 8,
        log: [...next.log, "Маршрут: экспресс дает +1 энергию, Арбитр начинает с +8 щита."].slice(-8)
      };
    } else {
      next = {
        ...next,
        playerMaxHp: Math.max(36, next.playerMaxHp - 4),
        playerHp: Math.max(1, next.playerHp - 4),
        maxEnergy: next.maxEnergy + 1,
        energy: next.energy + 1,
        playerFocus: next.playerFocus + 1,
        log: [...next.log, "Маршрут: долг памяти снижает HP на 4, дает +1 фокус и +1 энергию."].slice(-8)
      };
    }
  }

  return {
    ...next,
    log: [...next.log, `Маршрутный ledger применен: ${ledger.length} последствий.`].slice(-8)
  };
}

export function applyActTwoRouteEventEffects(state: CombatState, ledger: ActTwoRouteEventSelection[], targetId: string): CombatState {
  const applicable = ledger.filter((entry) => entry.targetId === targetId);
  let next = state;
  for (const entry of applicable) {
    if (entry.effectId === "next-shield") {
      next = {
        ...next,
        shield: next.shield + 7,
        log: [...next.log, "Событие маршрута: проверенная стрелка дает +7 щита."].slice(-8)
      };
    } else if (entry.effectId === "next-energy-risk") {
      next = {
        ...next,
        maxEnergy: next.maxEnergy + 1,
        energy: next.energy + 1,
        enemyShield: next.enemyShield + 5,
        log: [...next.log, "Событие маршрута: короткая стрелка дает +1 энергию, враг начинает с +5 щита."].slice(-8)
      };
    } else if (entry.effectId === "next-weak") {
      next = {
        ...next,
        enemyWeak: next.enemyWeak + 1,
        log: [...next.log, "Событие маршрута: спасенные пассажиры накладывают 1 слабость врагу."].slice(-8)
      };
    } else if (entry.effectId === "next-focus-risk") {
      next = {
        ...next,
        playerFocus: next.playerFocus + 1,
        enemyShield: next.enemyShield + 4,
        log: [...next.log, "Событие маршрута: пойманное эхо дает +1 фокус, враг начинает с +4 щита."].slice(-8)
      };
    } else if (entry.effectId === "arbiter-shield") {
      next = {
        ...next,
        shield: next.shield + 8,
        log: [...next.log, "Событие маршрута: закрытый долг дает +8 щита перед Арбитром."].slice(-8)
      };
    } else {
      next = {
        ...next,
        maxEnergy: next.maxEnergy + 1,
        energy: next.energy + 1,
        playerFocus: next.playerFocus + 1,
        enemyShield: next.enemyShield + 6,
        log: [...next.log, "Событие маршрута: потраченный долг дает +1 фокус и +1 энергию, Арбитр получает +6 щита."].slice(-8)
      };
    }
  }

  return applicable.length > 0
    ? {
        ...next,
        log: [...next.log, `Route event ledger applied: ${applicable.length} choices for ${targetId}.`].slice(-8)
      }
    : next;
}

export function applyActTwoMiniBossPhaseRules(miniBoss: ActTwoMiniBossDefinition, previous: CombatState, next: CombatState): CombatState {
  if (previous.enemyId !== miniBoss.enemyId || next.enemyId !== miniBoss.enemyId) {
    return next;
  }
  if (next.phase === "lost" || next.playerHp <= 0) {
    return next;
  }

  const enemy = getEnemy(miniBoss.enemyId);
  const seededPhases = (next.bossPhaseTriggeredIds ?? previous.bossPhaseTriggeredIds ?? ["opening"]).filter(isActTwoMiniBossPhaseId);
  const triggered = new Set<ActTwoMiniBossPhaseId>(seededPhases.length > 0 ? seededPhases : ["opening"]);
  let tuned = next;
  const crossedRules = miniBoss.phaseRules
    .filter((rule) => rule.threshold < 1 && !triggered.has(rule.id))
    .filter((rule) => previous.enemyHp > enemy.hp * rule.threshold && next.enemyHp <= enemy.hp * rule.threshold)
    .sort((left, right) => right.threshold - left.threshold);

  for (const rule of crossedRules) {
    triggered.add(rule.id);
    tuned = applyBossPhaseEnergyPenalty(previous, {
      ...tuned,
      phase: tuned.phase === "won" ? "player" : tuned.phase,
      enemyHp: tuned.phase === "won" ? Math.max(1, tuned.enemyHp) : tuned.enemyHp,
      enemyShield: tuned.enemyShield + rule.shield,
      bossPhaseId: rule.id,
      bossPhaseTriggeredIds: Array.from(triggered),
      log: [...tuned.log, `Фаза Арбитра: ${rule.title}. ${rule.effect}`].slice(-8)
    }, rule.energyPenalty, rule.id);
  }

  return crossedRules.length > 0 ? tuned : next;
}

function isActTwoMiniBossPhaseId(value: string): value is ActTwoMiniBossPhaseId {
  return value === "opening" || value === "verdict" || value === "derailment";
}

export function applyActTwoAfterEndTurn(contract: ActTwoContract | null, previous: CombatState, next: CombatState): CombatState {
  if (!contract || next.phase !== "player") {
    return next;
  }

  let tuned = next;
  if (contract.rule === "speed-shield" && previous.energy > 0) {
    tuned = {
      ...tuned,
      enemyShield: tuned.enemyShield + 4,
      log: [...tuned.log, "Контракт скорости: оставленная энергия дала врагу +4 щита."].slice(-8)
    };
  }

  // At the new split turn boundary the enemy has not acted and the following
  // hand has not been drawn yet. Time-tax belongs to the newly opened turn and
  // is therefore applied only by the legacy post-enemy path (or explicitly by
  // the caller after resolveEnemyTurn()).
  return next.turn > previous.turn ? applyActTwoStartOfTurn(contract, tuned) : tuned;
}

export function applyActTwoStartOfTurn(contract: ActTwoContract, state: CombatState): CombatState {
  if (contract.rule !== "time-tax" || state.phase !== "player" || state.turn % 3 !== 0 || state.hand.length === 0) {
    return state;
  }

  return {
    ...state,
    hand: state.hand.map((card, index) =>
      index === 0
        ? {
            ...card,
            tempCost: getCardCost(card) + 1 + (card.passiveCostReduction ?? 0)
          }
        : card
    ),
    log: [...state.log, "Контракт времени: первая карта хода стоит на 1 дороже."].slice(-8)
  };
}
