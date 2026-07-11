import type { CSSProperties } from "react";
import type { Archetype, CardDefinition, EnemyIntent, RewardBundle } from "../game/types";
import { assetPath } from "./assets";

export function formatReward(reward: RewardBundle): string {
  const parts = [`+${reward.stella} стеллы`];
  if (reward.crystals) {
    parts.push(`+${reward.crystals} кристаллов`);
  }
  if (reward.tickets) {
    parts.push(`+${reward.tickets} билет`);
  }
  if (reward.memorySigils) {
    parts.push(`+${reward.memorySigils} сигилов`);
  }
  if (reward.exp) {
    parts.push(`+${reward.exp} опыта`);
  }
  return parts.join(", ");
}

export function metricLabel(metric: string): string {
  const labels: Record<string, string> = {
    battlesWon: "Победы",
    bossesDefeated: "Боссы",
    cardsPlayed: "Карты",
    summons: "Призывы",
    cardsAdded: "Колода",
    eventsResolved: "События",
    collectionSize: "Коллекция",
    deckSize: "Размер колоды"
  };
  return labels[metric] ?? metric;
}

export function formatIntent(intent: EnemyIntent): string {
  const parts = [];
  if (intent.damage) {
    parts.push(`${intent.damage}${intent.hits ? ` x${intent.hits}` : ""} урона`);
  }
  if (intent.shield) {
    parts.push(`+${intent.shield} щита`);
  }
  if (intent.weak) {
    parts.push(`${intent.weak} слабость`);
  }
  if (intent.energyTax) {
    parts.push(`-${intent.energyTax} энергия`);
  }
  return parts.join(", ") || "подготовка";
}

export function accentStyle(color: string): CSSProperties {
  return { "--accent": color } as CSSProperties;
}

export function heroinePortraitSrc(heroineId: string): string {
  return assetPath(`assets/heroines/${heroineId}.png`);
}

export const cardTypeLabels: Record<CardDefinition["type"], string> = {
  attack: "Атака",
  skill: "Навык",
  ultimate: "Ультимейт"
};

export const archetypeLabels: Record<Archetype, string> = {
  Burst: "Мощный удар",
  Control: "Контроль",
  Tempo: "Темп",
  Barrier: "Защита",
  Summon: "Призыв",
  Combo: "Комбо"
};

export function cardArtSrc(card: CardDefinition): string {
  if (card.art) {
    return assetPath(card.art);
  }
  if (card.heroineId) {
    return heroinePortraitSrc(card.heroineId);
  }
  if (card.type === "attack") {
    return assetPath("assets/generated/starlit-covenant-enemy-sheet-codex.png");
  }
  if (card.id === "barrier" || card.id === "guard_stance" || card.id === "respite") {
    return assetPath("assets/portrait-pattern.png");
  }
  return assetPath("assets/generated/starlit-covenant-key-art-codex.png");
}
