import { cards, enemyDefinitions, starterDeck } from "../data/gameData";
import type { CardDefinition, CombatCard, CombatState, DeckEntry, EnemyDefinition, EnemyIntent } from "./types";
import { mulberry32, shuffle } from "./rng";

const cardById = new Map(cards.map((card) => [card.id, card]));
const enemyById = new Map(enemyDefinitions.map((enemy) => [enemy.id, enemy]));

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
  const random = mulberry32(seed);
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
    enemyWeak: 0,
    enemyBurn: 0,
    nextTurnEnergyPenalty: 0,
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
      next.drawPile = shuffle(next.discardPile);
      next.discardPile = [];
      next.log = pushLog(next.log, "Сброс замешан в колоду.");
    }
    const drawn = next.drawPile.shift();
    if (drawn) {
      next.hand.push(drawn);
    }
  }
  return next;
}

export function getCardCost(card: CombatCard): number {
  const definition = getCard(card.cardId);
  return Math.max(0, card.tempCost ?? definition.cost);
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
  next.energy -= cost;
  next.hand.splice(handIndex, 1);
  next.log = pushLog(next.log, `Сыграно: ${definition.name}.`);
  const wasEnemyWeak = next.enemyWeak > 0;

  if (definition.attack) {
    const focusBonus = next.playerFocus;
    const weakMultiplier = wasEnemyWeak ? 1.25 : 1;
    const rawDamage = Math.floor((definition.attack + focusBonus) * weakMultiplier);
    const enemy = getEnemy(next.enemyId);
    let damage = Math.max(0, rawDamage - enemy.armor);
    const shieldDamage = Math.min(next.enemyShield, damage);
    next.enemyShield -= shieldDamage;
    damage -= shieldDamage;
    next.enemyHp = Math.max(0, next.enemyHp - damage);
    next.log = pushLog(next.log, `Нанесено ${damage} урона.`);
    if (next.enemyWeak > 0) {
      next.enemyWeak -= 1;
    }
    if (focusBonus > 0) {
      next.playerFocus = 0;
    }
  }

  if (definition.block) {
    const gained = definition.block + next.playerFortify;
    next.shield += gained;
    next.log = pushLog(next.log, `Получено ${gained} щита.`);
    if (next.playerFortify > 0) {
      next.playerFortify = 0;
    }
  }

  if (definition.heal) {
    const before = next.playerHp;
    next.playerHp = Math.min(next.playerMaxHp, next.playerHp + definition.heal);
    next.log = pushLog(next.log, `Восстановлено ${next.playerHp - before} HP.`);
  }

  if (definition.weak) {
    next.enemyWeak = Math.min(3, next.enemyWeak + definition.weak);
    next.log = pushLog(next.log, `Слабость врага: ${next.enemyWeak}.`);
  }

  if (definition.burn) {
    next.enemyBurn = Math.min(10, next.enemyBurn + definition.burn);
    next.log = pushLog(next.log, `Горение врага: ${next.enemyBurn}.`);
  }

  if (definition.focus) {
    next.playerFocus = Math.min(5, next.playerFocus + definition.focus);
  }

  if (definition.fortify) {
    next.playerFortify = Math.min(5, next.playerFortify + definition.fortify);
  }

  if (definition.energy && (definition.id !== "spark" || wasEnemyWeak)) {
    const gained = Math.min(5, next.energy + definition.energy) - next.energy;
    next.energy += gained;
    if (gained > 0) {
      next.log = pushLog(next.log, `Возвращено ${gained} энергии.`);
    }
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

  if (definition.exhaust) {
    next.exhausted.push(card);
  } else {
    next.discardPile.push({ ...card, tempCost: undefined });
  }

  return checkBattleEnd(next);
}

export function endTurn(state: CombatState): CombatState {
  if (state.phase !== "player") {
    return state;
  }

  let next = cloneState(state);
  next.discardPile.push(...next.hand.map((card) => ({ ...card, tempCost: undefined })));
  next.hand = [];

  if (next.enemyBurn > 0) {
    const burnDamage = next.enemyBurn;
    next.enemyHp = Math.max(0, next.enemyHp - burnDamage);
    next.log = pushLog(next.log, `Горение наносит ${burnDamage} урона.`);
  }

  next = checkBattleEnd(next);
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
    }
  }

  if (intent.weak) {
    next.log = pushLog(next.log, `Враг помечает отряд слабостью x${intent.weak}.`);
  }

  if (intent.energyTax) {
    next.nextTurnEnergyPenalty = Math.max(next.nextTurnEnergyPenalty, intent.energyTax);
    next.log = pushLog(next.log, `Следующий ход: -${intent.energyTax} энергия.`);
  }

  if (intent.burn) {
    next.log = pushLog(next.log, `Разлом разгорается: ${intent.burn}.`);
  }

  next.shield = 0;
  next.turn += 1;
  const penalty = next.nextTurnEnergyPenalty;
  next.nextTurnEnergyPenalty = 0;
  next.energy = Math.max(1, next.maxEnergy - penalty);
  next = drawCards(next, 5);

  return checkBattleEnd(next);
}

function checkBattleEnd(state: CombatState): CombatState {
  if (state.enemyHp <= 0) {
    return {
      ...state,
      phase: "won",
      log: pushLog(state.log, "Разлом стабилизирован.")
    };
  }

  if (state.playerHp <= 0) {
    return {
      ...state,
      phase: "lost",
      log: pushLog(state.log, "Отряд отступает к Обсерватории.")
    };
  }

  return state;
}

function cloneState(state: CombatState): CombatState {
  return {
    ...state,
    drawPile: state.drawPile.map((card) => ({ ...card })),
    hand: state.hand.map((card) => ({ ...card })),
    discardPile: state.discardPile.map((card) => ({ ...card })),
    exhausted: state.exhausted.map((card) => ({ ...card })),
    bossPhaseTriggeredIds: state.bossPhaseTriggeredIds ? [...state.bossPhaseTriggeredIds] : undefined,
    log: [...state.log]
  };
}

function pushLog(log: string[], line: string): string[] {
  return [...log, line].slice(-8);
}
