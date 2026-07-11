import { cards, enemyDefinitions, starterDeck } from "../data/gameData";
import type { CardDefinition, CombatCard, CombatState, DeckEntry, EnemyDefinition, EnemyIntent } from "./types";
import {
  createEmptyCombatPassiveState,
  hasActivePassive,
  hasUntriggeredPassive,
  markPassiveTriggered
} from "./combatPassives";
import { queueEnergyPenalty } from "./energyPenalty";
import { mulberry32, shuffle } from "./rng";

const cardById = new Map(cards.map((card) => [card.id, card]));
const enemyById = new Map(enemyDefinitions.map((enemy) => [enemy.id, enemy]));
const MAX_WEAK = 3;
const MAX_BURN = 10;
const PLAYER_WEAK_DAMAGE_MULTIPLIER = 0.75;

export function getCard(cardId: string): CardDefinition {
  const card = cardById.get(cardId);
  if (!card) {
    throw new Error(`Unknown card: ${cardId}`);
  }
  return card;
}

export function getEnemy(enemyId: string): EnemyDefinition {
  const enemy = enemyById.get(enemyId);
  if (!enemy) {
    throw new Error(`Unknown enemy: ${enemyId}`);
  }
  return enemy;
}

export function getIntent(state: CombatState): EnemyIntent {
  const enemy = getEnemy(state.enemyId);
  return enemy.intents[(state.turn - 1) % enemy.intents.length];
}

export function createDeck(entries: DeckEntry[] = starterDeck): CombatCard[] {
  let serial = 0;
  return entries.flatMap((entry) =>
    Array.from({ length: entry.count }, () => {
      serial += 1;
      return {
        instanceId: `${entry.cardId}-${serial}`,
        cardId: entry.cardId
      };
    })
  );
}

export function createCombat(enemyId: string, entries: DeckEntry[] = starterDeck, seed = Date.now()): CombatState {
  const enemy = getEnemy(enemyId);
  const shuffleSeed = seed >>> 0;
  const random = mulberry32(shuffleSeed);
  const drawPile = shuffle(createDeck(entries), random);
  const state: CombatState = {
    enemyId,
    enemyHp: enemy.hp,
    enemyShield: 0,
    playerHp: 56,
    playerMaxHp: 56,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    shield: 0,
    drawPile,
    hand: [],
    discardPile: [],
    exhausted: [],
    playerFocus: 0,
    playerFortify: 0,
    playerWeak: 0,
    playerBurn: 0,
    enemyWeak: 0,
    enemyBurn: 0,
    nextTurnEnergyPenalty: 0,
    energyPenaltyAppliedThisTurn: 0,
    pendingEnergyPenaltySourceIds: [],
    appliedEnergyPenaltySourceIds: [],
    shuffleSeed,
    reshuffleCount: 0,
    passives: createEmptyCombatPassiveState(),
    phase: "player",
    log: [`${enemy.name} выходит из разлома.`]
  };

  return drawCards(state, 5);
}

export function drawCards(state: CombatState, amount: number): CombatState {
  const next: CombatState = cloneState(state);
  for (let index = 0; index < amount; index += 1) {
    if (next.hand.length >= 8) {
      break;
    }
    if (next.drawPile.length === 0) {
      if (next.discardPile.length === 0) {
        break;
      }
      next.reshuffleCount += 1;
      next.drawPile = shuffle(next.discardPile, mulberry32(reshuffleSeed(next.shuffleSeed, next.reshuffleCount)));
      next.discardPile = [];
      next.log = pushLog(next.log, "Сброс замешан в колоду.");
    }
    const drawn = next.drawPile.shift();
    if (drawn) {
      const firstCardReduction =
        next.passives.cardsPlayed === 0 && hasUntriggeredPassive(next.passives, "tomoe")
          ? next.passives.effects.firstCardCostReduction
          : 0;
      next.hand.push(
        firstCardReduction > 0
          ? {
              ...drawn,
              passiveCostReduction: firstCardReduction
            }
          : drawn
      );
    }
  }
  return next;
}

export function getCardCost(card: CombatCard): number {
  const definition = getCard(card.cardId);
  return Math.max(0, (card.tempCost ?? definition.cost) - (card.passiveCostReduction ?? 0));
}

export function playCard(state: CombatState, instanceId: string): CombatState {
  if (state.phase !== "player") {
    return state;
  }

  const handIndex = state.hand.findIndex((card) => card.instanceId === instanceId);
  if (handIndex < 0) {
    return state;
  }

  const card = state.hand[handIndex];
  const definition = getCard(card.cardId);
  const cost = getCardCost(card);
  if (cost > state.energy) {
    return {
      ...state,
      log: pushLog(state.log, `Не хватает энергии для "${definition.name}".`)
    };
  }

  let next = cloneState(state);
  const firstCardOfCombat = next.passives.cardsPlayed === 0;
  next.energy -= cost;
  next.hand.splice(handIndex, 1);
  next.log = pushLog(next.log, `Сыграно: ${definition.name}.`);
  const wasEnemyWeak = next.enemyWeak > 0;

  if (firstCardOfCombat && hasUntriggeredPassive(next.passives, "tomoe")) {
    markPassiveTriggered(next.passives, "tomoe");
    next.hand = next.hand.map((entry) => ({ ...entry, passiveCostReduction: undefined }));
    next.log = pushLog(next.log, "Громовой путь Томоэ: первая карта боя стоит на 1 энергию меньше.");
  }
  next.passives.cardsPlayed += 1;

  if (definition.attack) {
    let passiveAttackBonus = 0;
    if (hasUntriggeredPassive(next.passives, "yuna")) {
      passiveAttackBonus = next.passives.effects.firstAttackDamage;
      markPassiveTriggered(next.passives, "yuna");
      next.log = pushLog(next.log, `Малый Спутник Юны усиливает первую атаку на ${passiveAttackBonus}.`);
    }
    const focusBonus = next.playerFocus;
    const weakMultiplier = wasEnemyWeak ? 1.25 : 1;
    const playerWeakMultiplier = next.playerWeak > 0 ? PLAYER_WEAK_DAMAGE_MULTIPLIER : 1;
    const rawDamage = Math.floor((definition.attack + focusBonus + passiveAttackBonus) * weakMultiplier * playerWeakMultiplier);
    const damage = dealEnemyDamage(next, rawDamage);
    next.log = pushLog(next.log, `Нанесено ${damage} урона.`);
    if (next.enemyWeak > 0) {
      next.enemyWeak -= 1;
    }
    if (next.playerWeak > 0) {
      next.playerWeak -= 1;
      next.log = pushLog(next.log, "Слабость отряда снижает эту атаку на 25% и теряет 1 заряд.");
    }
    if (focusBonus > 0) {
      next.playerFocus = 0;
    }
  }

  if (definition.block) {
    let passiveBlockBonus = 0;
    if (hasUntriggeredPassive(next.passives, "karen")) {
      passiveBlockBonus = next.passives.effects.firstBlockBonus;
      markPassiveTriggered(next.passives, "karen");
      next.log = pushLog(next.log, `Северный Дозор Карен усиливает первый щит на ${passiveBlockBonus}.`);
    }
    const gained = definition.block + next.playerFortify + passiveBlockBonus;
    next.shield += gained;
    next.log = pushLog(next.log, `Получено ${gained} щита.`);
    if (next.playerFortify > 0) {
      next.playerFortify = 0;
    }
    next.passives.blockCardsPlayed += 1;
    const counterInterval = next.passives.effects.shieldCardInterval;
    if (
      hasActivePassive(next.passives, "elisa") &&
      counterInterval > 0 &&
      next.passives.blockCardsPlayed % counterInterval === 0
    ) {
      const counterCharges = next.passives.effects.shieldCounterCharges;
      next.passives.counterCharges += counterCharges;
      next.log = pushLog(next.log, `Золотой Барьер Элисы готовит ${counterCharges} контратаки.`);
    }
  }

  if (definition.heal) {
    const before = next.playerHp;
    next.playerHp = Math.min(next.playerMaxHp, next.playerHp + definition.heal);
    const healed = next.playerHp - before;
    next.log = pushLog(next.log, `Восстановлено ${healed} HP.`);
    if (definition.heal > healed && hasUntriggeredPassive(next.passives, "nao")) {
      const overhealShield = next.passives.effects.overhealShield;
      next.shield += overhealShield;
      markPassiveTriggered(next.passives, "nao");
      next.log = pushLog(next.log, `Орбитальная Арфа Нао превращает первое избыточное лечение в ${overhealShield} щита.`);
    }
  }

  if (definition.weak) {
    let weakAmount = definition.weak;
    if (getEnemy(next.enemyId).type === "boss" && hasUntriggeredPassive(next.passives, "rin")) {
      weakAmount += next.passives.effects.bossWeakBonus;
      markPassiveTriggered(next.passives, "rin");
      next.log = pushLog(next.log, "Туманные Печати Рин продлевают первую Слабость босса на 1 заряд.");
    }
    next.enemyWeak = Math.min(MAX_WEAK, next.enemyWeak + weakAmount);
    next.log = pushLog(next.log, `Слабость врага: ${next.enemyWeak}.`);
  }

  if (definition.burn) {
    next.enemyBurn = Math.min(MAX_BURN, next.enemyBurn + definition.burn);
    next.log = pushLog(next.log, `Горение врага: ${next.enemyBurn}.`);
    if (hasUntriggeredPassive(next.passives, "lilia")) {
      const weakAmount = next.passives.effects.firstBurnWeak;
      next.enemyWeak = Math.min(MAX_WEAK, next.enemyWeak + weakAmount);
      markPassiveTriggered(next.passives, "lilia");
      next.log = pushLog(next.log, `Тихая Роща Лилии добавляет к первому Горению ${weakAmount} Слабость.`);
    }
  }

  if (definition.focus) {
    next.playerFocus = Math.min(5, next.playerFocus + definition.focus);
  }

  if (definition.fortify) {
    next.playerFortify = Math.min(5, next.playerFortify + definition.fortify);
  }

  if (definition.energy && (definition.id !== "spark" || wasEnemyWeak)) {
    const gained = restoreEnergy(next, definition.energy);
    if (gained > 0) {
      next.log = pushLog(next.log, `Возвращено ${gained} энергии.`);
    }
  }

  if (definition.attack && (definition.rarity === "SSR" || definition.rarity === "UR") && hasUntriggeredPassive(next.passives, "aya")) {
    const focus = next.passives.effects.criticalCardFocus;
    next.playerFocus = Math.min(5, next.playerFocus + focus);
    markPassiveTriggered(next.passives, "aya");
    next.log = pushLog(next.log, `Серп Луны Аи: первая критическая карта дает ${focus} Фокуса.`);
  }

  if (definition.exhaust && hasUntriggeredPassive(next.passives, "sera")) {
    const gained = restoreEnergy(next, next.passives.effects.firstExhaustEnergy);
    markPassiveTriggered(next.passives, "sera");
    next.log = pushLog(next.log, `Зеркальный Протокол Сэры возвращает ${gained} энергии за первую исчерпываемую карту.`);
  }

  if (definition.costDown && next.hand.length > 0) {
    next.hand[0] = {
      ...next.hand[0],
      tempCost: Math.max(0, getCardCost(next.hand[0]) - definition.costDown)
    };
  }

  if (definition.draw) {
    next = drawCards(next, definition.draw);
  }

  if (firstCardOfCombat && hasUntriggeredPassive(next.passives, "iris")) {
    next = applyIrisAdaptation(next);
  }

  if (
    hasUntriggeredPassive(next.passives, "mira") &&
    next.passives.effects.cardChainDrawThreshold > 0 &&
    next.passives.cardsPlayed === next.passives.effects.cardChainDrawThreshold
  ) {
    markPassiveTriggered(next.passives, "mira");
    next = drawCards(next, 1);
    next.log = pushLog(next.log, "Комета Миры выходит на бис после третьей карты: добрана 1 карта.");
  }

  if (definition.exhaust) {
    next.exhausted.push({ ...card, tempCost: undefined, passiveCostReduction: undefined });
  } else {
    next.discardPile.push({ ...card, tempCost: undefined, passiveCostReduction: undefined });
  }

  return checkBattleEnd(next);
}

export function endTurn(state: CombatState): CombatState {
  return resolveEnemyTurn(finishPlayerTurn(state));
}

/**
 * Resolves effects that belong to the end of the player's turn, but deliberately
 * stops before the enemy intent. Act-specific end-turn rules can safely run on
 * the returned state and win the battle before the enemy is allowed to attack.
 */
export function finishPlayerTurn(state: CombatState): CombatState {
  if (state.phase !== "player") {
    return state;
  }

  const next = cloneState(state);
  if (next.energyPenaltyAppliedThisTurn > 0) {
    next.nextTurnEnergyPenalty = Math.max(0, next.nextTurnEnergyPenalty - next.energyPenaltyAppliedThisTurn);
  }
  next.energyPenaltyAppliedThisTurn = 0;
  next.appliedEnergyPenaltySourceIds = [];
  next.discardPile.push(...next.hand.map((card) => ({ ...card, tempCost: undefined, passiveCostReduction: undefined })));
  next.hand = [];

  if (next.enemyBurn > 0) {
    const eliteBurnBonus =
      getEnemy(next.enemyId).type === "elite" && hasActivePassive(next.passives, "vesta")
        ? next.passives.effects.eliteBurnBonus
        : 0;
    const burnDamage = next.enemyBurn + eliteBurnBonus;
    next.enemyHp = Math.max(0, next.enemyHp - burnDamage);
    next.log = pushLog(
      next.log,
      `Горение наносит ${burnDamage} урона${eliteBurnBonus > 0 ? " (+1 от Пепельного Марша Весты)" : ""}.`
    );
  }

  if (next.playerBurn > 0) {
    const burnDamage = next.playerBurn;
    next.playerHp = Math.max(0, next.playerHp - burnDamage);
    next.log = pushLog(next.log, `Горение отряда наносит ${burnDamage} урона, игнорируя щит.`);
  }

  return checkBattleEnd(next);
}

/** Resolves the enemy intent and opens the following player turn. */
export function resolveEnemyTurn(state: CombatState): CombatState {
  if (state.phase !== "player") {
    return state;
  }

  let next = checkBattleEnd(cloneState(state));
  if (next.phase !== "player") {
    return next;
  }

  const intent = getIntent(next);
  if (intent.shield) {
    next.enemyShield += intent.shield;
    next.log = pushLog(next.log, `${getEnemy(next.enemyId).name}: +${intent.shield} щита.`);
  }

  if (intent.damage) {
    const hits = intent.hits ?? 1;
    for (let hit = 0; hit < hits; hit += 1) {
      const blocked = Math.min(next.shield, intent.damage);
      next.shield -= blocked;
      const damage = intent.damage - blocked;
      next.playerHp = Math.max(0, next.playerHp - damage);
      next.log = pushLog(next.log, `Враг наносит ${damage} урона.`);
      if (next.playerHp <= 0) {
        break;
      }
      if (next.passives.counterCharges > 0) {
        next.passives.counterCharges -= 1;
        const counterDamage = dealEnemyDamage(next, next.passives.effects.counterDamage);
        next.log = pushLog(next.log, `Контратака Элисы наносит ${counterDamage} урона.`);
        if (next.enemyHp <= 0) {
          break;
        }
      }
    }
  }

  next = checkBattleEnd(next);
  if (next.phase !== "player") {
    return next;
  }

  if (intent.weak) {
    next.playerWeak = Math.min(MAX_WEAK, next.playerWeak + intent.weak);
    next.log = pushLog(
      next.log,
      `Слабость отряда: ${next.playerWeak}. Следующая атака наносит на 25% меньше урона за заряд.`
    );
  }

  if (intent.energyTax) {
    next = queueEnergyPenalty(next, intent.energyTax, `enemy-intent:${next.enemyId}:${next.turn}`);
    next.log = pushLog(next.log, `Следующий ход: -${intent.energyTax} энергия.`);
  }

  if (intent.burn) {
    next.playerBurn = Math.min(MAX_BURN, next.playerBurn + intent.burn);
    next.log = pushLog(
      next.log,
      `Горение отряда: ${next.playerBurn}. В конце каждого хода оно наносит столько же урона, игнорируя щит.`
    );
  }

  next.shield = 0;
  next.turn += 1;
  const penalty = next.nextTurnEnergyPenalty;
  next.energy = Math.max(1, next.maxEnergy - penalty);
  next.energyPenaltyAppliedThisTurn = penalty;
  next.appliedEnergyPenaltySourceIds = [...next.pendingEnergyPenaltySourceIds];
  next.pendingEnergyPenaltySourceIds = [];
  next = drawCards(next, 5);

  return checkBattleEnd(next);
}

function checkBattleEnd(state: CombatState): CombatState {
  // A squad at 0 HP cannot be rescued by a counterattack or simultaneous Burn.
  // This explicit loss-first policy prevents a lethal enemy hit from becoming
  // a victory merely because Elisa had a counter charge queued.
  if (state.playerHp <= 0) {
    return {
      ...state,
      phase: "lost",
      log: pushLog(state.log, "Отряд отступает к Обсерватории.")
    };
  }

  if (state.enemyHp <= 0) {
    return {
      ...state,
      phase: "won",
      log: pushLog(state.log, "Разлом стабилизирован.")
    };
  }

  return state;
}

function cloneState(state: CombatState): CombatState {
  const passives = state.passives ?? createEmptyCombatPassiveState();
  return {
    ...state,
    playerWeak: state.playerWeak ?? 0,
    playerBurn: state.playerBurn ?? 0,
    energyPenaltyAppliedThisTurn: state.energyPenaltyAppliedThisTurn ?? 0,
    pendingEnergyPenaltySourceIds: [...(state.pendingEnergyPenaltySourceIds ?? [])],
    appliedEnergyPenaltySourceIds: [...(state.appliedEnergyPenaltySourceIds ?? [])],
    shuffleSeed: state.shuffleSeed ?? hashString(state.enemyId),
    reshuffleCount: state.reshuffleCount ?? 0,
    drawPile: state.drawPile.map((card) => ({ ...card })),
    hand: state.hand.map((card) => ({ ...card })),
    discardPile: state.discardPile.map((card) => ({ ...card })),
    exhausted: state.exhausted.map((card) => ({ ...card })),
    passives: {
      ...passives,
      activeHeroineIds: [...passives.activeHeroineIds],
      triggeredHeroineIds: [...passives.triggeredHeroineIds],
      effects: { ...passives.effects }
    },
    bossPhaseTriggeredIds: state.bossPhaseTriggeredIds ? [...state.bossPhaseTriggeredIds] : undefined,
    log: [...state.log]
  };
}

function restoreEnergy(state: CombatState, amount: number): number {
  const gained = Math.max(0, Math.min(state.maxEnergy, state.energy + amount) - state.energy);
  state.energy += gained;
  return gained;
}

function dealEnemyDamage(state: CombatState, rawDamage: number): number {
  let damage = Math.max(0, rawDamage - getEnemy(state.enemyId).armor);
  const shieldDamage = Math.min(state.enemyShield, damage);
  state.enemyShield -= shieldDamage;
  damage -= shieldDamage;
  state.enemyHp = Math.max(0, state.enemyHp - damage);
  return damage;
}

function applyIrisAdaptation(state: CombatState): CombatState {
  const archetype = state.passives.irisAdaptation ?? "Combo";
  markPassiveTriggered(state.passives, "iris");
  let next = state;
  let effect: string;

  if (archetype === "Burst") {
    const damage = dealEnemyDamage(next, 2);
    effect = `${damage} дополнительного урона`;
  } else if (archetype === "Control") {
    next.enemyWeak = Math.min(MAX_WEAK, next.enemyWeak + 1);
    effect = "+1 Слабость врагу";
  } else if (archetype === "Tempo") {
    const gained = restoreEnergy(next, 1);
    effect = `+${gained} энергия`;
  } else if (archetype === "Barrier") {
    next.shield += 3;
    effect = "+3 щита";
  } else if (archetype === "Summon") {
    next = drawCards(next, 1);
    effect = "+1 карта";
  } else {
    next.playerFocus = Math.min(5, next.playerFocus + 1);
    effect = "+1 Фокус";
  }

  next.log = pushLog(next.log, `Пустая Звезда Ирис адаптирует первую карту под ${archetype}: ${effect}.`);
  return next;
}

function reshuffleSeed(seed: number, reshuffleCount: number): number {
  return (seed ^ Math.imul(reshuffleCount, 0x9e3779b9)) >>> 0;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pushLog(log: string[], line: string): string[] {
  return [...log, line].slice(-8);
}
