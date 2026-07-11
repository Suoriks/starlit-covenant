import { getCard, getCardCost } from "./combat";
import type { CombatState, Rarity } from "./types";

export interface CombatMoment {
  cardName: string;
  rarity: Rarity;
  damage: number;
  shieldBreak: number;
  blockGained: number;
  healGained: number;
  weakAdded: number;
  burnAdded: number;
  energyRecovered: number;
  focusGained: number;
  comboBonus: boolean;
  finisher: boolean;
  chain: string[];
  headline: string;
  tags: string[];
}

export function summarizeCombatMoment(
  previous: CombatState,
  next: CombatState,
  playedInstanceId: string,
  previousChain: string[] = []
): CombatMoment | null {
  const playedCard = previous.hand.find((card) => card.instanceId === playedInstanceId);
  if (!playedCard || next.hand.some((card) => card.instanceId === playedInstanceId)) {
    return null;
  }

  const definition = getCard(playedCard.cardId);
  const cost = getCardCost(playedCard);
  const damage = Math.max(0, previous.enemyHp - next.enemyHp);
  const shieldBreak = Math.max(0, previous.enemyShield - next.enemyShield);
  const blockGained = Math.max(0, next.shield - previous.shield);
  const healGained = Math.max(0, next.playerHp - previous.playerHp);
  const weakAdded = Math.max(0, next.enemyWeak - previous.enemyWeak);
  const burnAdded = Math.max(0, next.enemyBurn - previous.enemyBurn);
  const focusGained = Math.max(0, next.playerFocus - previous.playerFocus);
  const expectedEnergy = previous.energy - cost;
  const energyRecovered = Math.max(0, next.energy - expectedEnergy);
  const comboBonus = Boolean(definition.attack && previous.enemyWeak > 0);
  const chain = [...previousChain, definition.name].slice(-3);
  const finisher = next.phase === "won";
  const tags = buildMomentTags({
    damage,
    shieldBreak,
    blockGained,
    healGained,
    weakAdded,
    burnAdded,
    energyRecovered,
    focusGained,
    comboBonus,
    finisher
  });

  return {
    cardName: definition.name,
    rarity: definition.rarity,
    damage,
    shieldBreak,
    blockGained,
    healGained,
    weakAdded,
    burnAdded,
    energyRecovered,
    focusGained,
    comboBonus,
    finisher,
    chain,
    headline: momentHeadline(damage, comboBonus, finisher, blockGained, weakAdded, energyRecovered),
    tags
  };
}

function buildMomentTags(moment: Omit<CombatMoment, "cardName" | "rarity" | "chain" | "headline" | "tags">): string[] {
  const tags = [];
  if (moment.damage > 0) {
    tags.push(`-${moment.damage} HP`);
  }
  if (moment.shieldBreak > 0) {
    tags.push(`-${moment.shieldBreak} щита`);
  }
  if (moment.weakAdded > 0) {
    tags.push(`Слабость +${moment.weakAdded}`);
  }
  if (moment.burnAdded > 0) {
    tags.push(`Горение +${moment.burnAdded}`);
  }
  if (moment.energyRecovered > 0) {
    tags.push(`Энергия +${moment.energyRecovered}`);
  }
  if (moment.focusGained > 0) {
    tags.push(`Фокус +${moment.focusGained}`);
  }
  if (moment.blockGained > 0) {
    tags.push(`Щит +${moment.blockGained}`);
  }
  if (moment.healGained > 0) {
    tags.push(`HP +${moment.healGained}`);
  }
  if (moment.comboBonus) {
    tags.push("Комбо x1.25");
  }
  if (moment.finisher) {
    tags.push("Финишер");
  }
  return tags;
}

function momentHeadline(
  damage: number,
  comboBonus: boolean,
  finisher: boolean,
  blockGained: number,
  weakAdded: number,
  energyRecovered: number
): string {
  if (finisher) {
    return "Разлом стабилизирован";
  }
  if (damage >= 12 && comboBonus) {
    return "Слабость раскрыла критический удар";
  }
  if (damage >= 12) {
    return "Крупный удар по разлому";
  }
  if (comboBonus) {
    return "Комбо усилило атаку";
  }
  if (weakAdded > 0) {
    return "Уязвимость открыта";
  }
  if (energyRecovered > 0) {
    return "Темп возвращает энергию";
  }
  if (blockGained > 0) {
    return "Защитная линия удержана";
  }
  return "Карта вошла в цепочку";
}
