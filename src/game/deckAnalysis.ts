import { cards } from "../data/gameData";
import type { CardDefinition, DeckEntry } from "./types";

export interface DeckArchetypeAnalysis {
  title: string;
  subtitle: string;
  comboSteps: string[];
  strengths: string[];
  warnings: string[];
  metrics: Array<{
    label: string;
    value: string;
    status: "good" | "warn" | "neutral";
  }>;
}

const cardById = new Map(cards.map((card) => [card.id, card]));

export function analyzeDeck(entries: DeckEntry[]): DeckArchetypeAnalysis {
  const expanded = entries.flatMap((entry) =>
    Array.from({ length: entry.count }, () => cardById.get(entry.cardId)).filter(Boolean)
  ) as CardDefinition[];
  const total = expanded.length;
  const attackCards = expanded.filter((card) => Boolean(card.attack));
  const weakCards = expanded.filter((card) => Boolean(card.weak));
  const drawCards = expanded.filter((card) => Boolean(card.draw));
  const blockCards = expanded.filter((card) => Boolean(card.block));
  const focusCards = expanded.filter((card) => Boolean(card.focus));
  const burstCards = expanded.filter((card) => (card.attack ?? 0) >= 12);
  const averageCost = total > 0 ? expanded.reduce((sum, card) => sum + card.cost, 0) / total : 0;
  const hasWeakBurst = weakCards.length > 0 && burstCards.length > 0;
  const hasTempo = drawCards.length > 0 || expanded.some((card) => Boolean(card.energy) || Boolean(card.costDown));
  const hasDefense = blockCards.length >= Math.max(2, Math.floor(total * 0.18));

  return {
    title: hasWeakBurst ? "Цепь слабости готова" : hasTempo ? "Темповая цепочка" : "Сбалансированный контракт",
    subtitle: hasWeakBurst
      ? "Вскрыть слабость, затем ударить SSR-атакой до ответа архива."
      : "Соберите слабость + тяжелый удар, чтобы комбо читалось с первого хода.",
    comboSteps: buildComboSteps(hasWeakBurst, hasTempo, hasDefense),
    strengths: buildStrengths(hasWeakBurst, hasTempo, hasDefense, focusCards.length),
    warnings: buildWarnings(total, weakCards.length, burstCards.length, blockCards.length, averageCost),
    metrics: [
      {
        label: "Слабость",
        value: `${weakCards.length}`,
        status: weakCards.length >= 2 ? "good" : "warn"
      },
      {
        label: "Тяжелый удар",
        value: `${burstCards.length}`,
        status: burstCards.length >= 2 ? "good" : "warn"
      },
      {
        label: "Добор/темп",
        value: `${drawCards.length + expanded.filter((card) => Boolean(card.energy) || Boolean(card.costDown)).length}`,
        status: hasTempo ? "good" : "neutral"
      },
      {
        label: "Защита",
        value: `${blockCards.length}`,
        status: hasDefense ? "good" : "warn"
      },
      {
        label: "Средняя цена",
        value: averageCost.toFixed(1),
        status: averageCost <= 1.6 ? "good" : averageCost <= 2 ? "neutral" : "warn"
      },
      {
        label: "Атак",
        value: `${attackCards.length}`,
        status: attackCards.length >= 4 ? "good" : "neutral"
      }
    ]
  };
}

function buildComboSteps(hasWeakBurst: boolean, hasTempo: boolean, hasDefense: boolean): string[] {
  const steps = hasWeakBurst
    ? ["Слабое место", "Лунный Разрез", "Закрепить темп"]
    : ["Наложить Слабость", "Добавить тяжелый удар", "Закрыть окно босса"];
  if (hasTempo) {
    steps.push("Вернуть энергию");
  }
  if (hasDefense) {
    steps.push("Пережить ответ");
  }
  return steps.slice(0, 5);
}

function buildStrengths(hasWeakBurst: boolean, hasTempo: boolean, hasDefense: boolean, focusCards: number): string[] {
  const strengths = [];
  if (hasWeakBurst) {
    strengths.push("Основное комбо готово: слабость усиливает тяжелый удар.");
  }
  if (hasTempo) {
    strengths.push("Есть добор или возврат энергии для длинной цепочки.");
  }
  if (hasDefense) {
    strengths.push("Щит позволяет пережить ответ босса после burst-хода.");
  }
  if (focusCards > 0) {
    strengths.push("Фокус повышает следующий удар и делает финишер заметнее.");
  }
  return strengths.length > 0 ? strengths : ["База собрана, но архетип еще не выражен."];
}

function buildWarnings(total: number, weak: number, burst: number, block: number, averageCost: number): string[] {
  const warnings = [];
  if (total < 10) {
    warnings.push("Колода ниже минимума: добавьте карты до выхода в акт.");
  }
  if (weak < 2) {
    warnings.push("Мало слабости: тяжелые атаки не получают стабильный combo-множитель.");
  }
  if (burst < 2) {
    warnings.push("Мало тяжелых ударов: после вскрытия слабости нечем завершить окно.");
  }
  if (block < 2) {
    warnings.push("Мало защиты: ответ босса может сбить темп до финишера.");
  }
  if (averageCost > 2) {
    warnings.push("Средняя цена высока: цепочка часто остановится на 1-2 картах.");
  }
  return warnings;
}
