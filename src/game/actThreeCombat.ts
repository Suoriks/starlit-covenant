import { createCombat, getEnemy } from "./combat";
import { applyRosterBonuses } from "./rosterCombat";
import { applyBossPhaseEnergyPenalty } from "./bossPhase";
import { applyEnergyPenalty } from "./energyPenalty";
import type {
  AccountState,
  ActThreeBossDefinition,
  ActThreeBossPhaseId,
  ActThreeDive,
  ActThreeRouteEffectId,
  CombatState,
  RewardBundle
} from "./types";

export const ACT_THREE_PRESSURE_DAMAGE = 3;
export const ACT_THREE_STARTING_SHIELD = 4;
export const ACT_THREE_OXYGEN_SHIELD = 5;
export const ACT_THREE_FOCUS_ECHO_DAMAGE = 6;
export const ACT_THREE_FOCUS_THRESHOLD = 2;
export const ACT_THREE_BOSS_STARTING_SHIELD = 14;
export const ACT_THREE_BOSS_WEAK = 2;
export const ACT_THREE_BOSS_BREATH_ENERGY = 1;
export const ACT_THREE_BOSS_BREATH_FOCUS = 2;
export const ACT_THREE_BOSS_SHIELD_BREAK = 10;

export function createActThreeDiveCombat(dive: ActThreeDive, account: AccountState): CombatState {
  const base = createCombat(dive.enemyId, account.deck, account.campaignIndex + account.completedActThreeDives.length + 73);
  return applyRosterBonuses(
    {
      ...base,
      maxEnergy: base.maxEnergy + 1,
      energy: base.energy + 1,
      shield: base.shield + ACT_THREE_STARTING_SHIELD,
      log: [
        `Act III: ${dive.title}.`,
        `${dive.combatRule.title}: стартовый купол дает +${ACT_THREE_STARTING_SHIELD} щита и +1 энергию.`,
        ...base.log
      ].slice(-8)
    },
    account
  );
}

export function getActThreeReward(dive: ActThreeDive): RewardBundle {
  return dive.reward;
}

export function createActThreeBossCombat(boss: ActThreeBossDefinition, account: AccountState): CombatState {
  const base = createCombat(boss.enemyId, account.deck, account.campaignIndex + account.completedActThreeDives.length + 173);
  const routeSelection = account.actThreeRouteEventLedger.find((entry) => entry.eventId === boss.requiredRouteEventId);
  let tuned: CombatState = {
    ...base,
    maxEnergy: base.maxEnergy + 1,
    energy: base.energy + 1,
    enemyShield: base.enemyShield + ACT_THREE_BOSS_STARTING_SHIELD,
    bossPhaseId: "descent",
    bossPhaseTriggeredIds: ["descent"],
    log: [
      `Act III finale: ${boss.title}.`,
      `Фаза Сердца: ${boss.phaseRules[0].title}. Стартовый щит Сердца +${ACT_THREE_BOSS_STARTING_SHIELD}.`,
      ...base.log
    ].slice(-8)
  };

  if (routeSelection?.effectId === "boss-weak") {
    tuned = {
      ...tuned,
      enemyWeak: tuned.enemyWeak + ACT_THREE_BOSS_WEAK,
      log: [...tuned.log, `Нижний купол: имя Весты дает Сердцу +${ACT_THREE_BOSS_WEAK} Слабости.`].slice(-8)
    };
  } else if (routeSelection?.effectId === "player-breath") {
    tuned = {
      ...tuned,
      maxEnergy: tuned.maxEnergy + ACT_THREE_BOSS_BREATH_ENERGY,
      energy: tuned.energy + ACT_THREE_BOSS_BREATH_ENERGY,
      playerFocus: tuned.playerFocus + ACT_THREE_BOSS_BREATH_FOCUS,
      log: [...tuned.log, `Нижний купол: кислородный колокол дает +${ACT_THREE_BOSS_BREATH_ENERGY} энергию и +${ACT_THREE_BOSS_BREATH_FOCUS} Фокуса.`].slice(-8)
    };
  } else if (routeSelection?.effectId === "boss-shield-break") {
    tuned = {
      ...tuned,
      enemyShield: Math.max(0, tuned.enemyShield - ACT_THREE_BOSS_SHIELD_BREAK),
      log: [...tuned.log, `Нижний купол: соленая книга срывает ${ACT_THREE_BOSS_SHIELD_BREAK} стартового щита Сердца.`].slice(-8)
    };
  }

  return applyRosterBonuses(tuned, account);
}

export function applyActThreeBossPhaseRules(boss: ActThreeBossDefinition, previous: CombatState, next: CombatState): CombatState {
  if (previous.enemyId !== boss.enemyId || next.enemyId !== boss.enemyId) {
    return next;
  }
  if (next.phase === "lost" || next.playerHp <= 0) {
    return next;
  }

  const enemy = getEnemy(boss.enemyId);
  const seededPhases = (next.bossPhaseTriggeredIds ?? previous.bossPhaseTriggeredIds ?? ["descent"]).filter(isActThreeBossPhaseId);
  const triggered = new Set<ActThreeBossPhaseId>(seededPhases.length > 0 ? seededPhases : ["descent"]);
  let tuned = next;
  const crossedRules = boss.phaseRules
    .filter((rule) => rule.threshold < 1 && !triggered.has(rule.id))
    .filter((rule) => previous.enemyHp > enemy.hp * rule.threshold && next.enemyHp <= enemy.hp * rule.threshold)
    .sort((left, right) => right.threshold - left.threshold);

  for (const rule of crossedRules) {
    triggered.add(rule.id);
    const phaseInterruptedVictory = tuned.phase === "won";
    const prePhaseHp = phaseInterruptedVictory ? Math.max(1, tuned.enemyHp) : tuned.enemyHp;
    const enemyHp = Math.max(0, prePhaseHp - (rule.selfDamage ?? 0));
    tuned = applyBossPhaseEnergyPenalty(previous, {
      ...tuned,
      phase: enemyHp <= 0 ? "won" : phaseInterruptedVictory ? "player" : tuned.phase,
      enemyHp,
      enemyShield: tuned.enemyShield + rule.shield,
      bossPhaseId: rule.id,
      bossPhaseTriggeredIds: Array.from(triggered),
      log: [...tuned.log, `Фаза Сердца: ${rule.title}. ${rule.effect}`].slice(-8)
    }, rule.energyPenalty, rule.id);
  }

  return crossedRules.length > 0 ? tuned : next;
}

export function summarizeActThreeRouteEffects(account: AccountState, eventId?: string) {
  return account.actThreeRouteEventLedger
    .filter((entry) => !eventId || entry.eventId === eventId)
    .map((entry) => ({
      eventId: entry.eventId,
      choiceId: entry.choiceId,
      effectId: entry.effectId,
      title: entry.title,
      text: actThreeRouteEffectText(entry.effectId)
    }));
}

export function applyActThreeAfterEndTurn(dive: ActThreeDive | null, previous: CombatState, next: CombatState): CombatState {
  if (!dive || next.phase !== "player") {
    return next;
  }

  if (dive.rule === "pressure-tide") {
    if (previous.shield <= 0) {
      const playerHp = Math.max(0, next.playerHp - ACT_THREE_PRESSURE_DAMAGE);
      return {
        ...next,
        playerHp,
        phase: playerHp <= 0 ? "lost" : next.phase,
        log: [...next.log, `Давление глубины: ход без щита срывает ${ACT_THREE_PRESSURE_DAMAGE} HP.`].slice(-8)
      };
    }

    return {
      ...next,
      log: [...next.log, "Давление глубины: щит удержал купол архива."].slice(-8)
    };
  }

  if (dive.rule === "oxygen-debt") {
    if (previous.energy > 0) {
      return {
        ...next,
        enemyShield: next.enemyShield + ACT_THREE_OXYGEN_SHIELD,
        log: [...next.log, `Кислородный долг: ${previous.energy} лишней энергии превращается в +${ACT_THREE_OXYGEN_SHIELD} щита врага.`].slice(-8)
      };
    }

    return {
      ...next,
      playerFocus: Math.min(5, next.playerFocus + 1),
      log: [...next.log, "Кислородный долг: энергия потрачена точно, команда получает +1 Фокус."].slice(-8)
    };
  }

  if (dive.rule === "focus-echo") {
    if (previous.playerFocus >= ACT_THREE_FOCUS_THRESHOLD) {
      const enemyHp = Math.max(0, next.enemyHp - ACT_THREE_FOCUS_ECHO_DAMAGE);
      return {
        ...next,
        enemyHp,
        phase: enemyHp <= 0 ? "won" : next.phase,
        log: [...next.log, `Эхо Фокуса: риф отвечает резонансом и наносит ${ACT_THREE_FOCUS_ECHO_DAMAGE} урона.`].slice(-8)
      };
    }

    if (previous.playerFocus <= 0) {
      return applyEnergyPenalty(previous, {
        ...next,
        log: [...next.log, "Эхо Фокуса: пустой резонанс срывает 1 энергию следующего хода."].slice(-8)
      }, 1, `act3-focus-echo:${previous.enemyId}:${previous.turn}`);
    }
  }

  return next;
}

function isActThreeBossPhaseId(value: string): value is ActThreeBossPhaseId {
  return value === "descent" || value === "heart" || value === "breach";
}

function actThreeRouteEffectText(effectId: ActThreeRouteEffectId): string {
  if (effectId === "boss-weak") {
    return `Сердце начинает с +${ACT_THREE_BOSS_WEAK} Слабости.`;
  }
  if (effectId === "player-breath") {
    return `Команда начинает с +${ACT_THREE_BOSS_BREATH_ENERGY} энергии и +${ACT_THREE_BOSS_BREATH_FOCUS} Фокуса.`;
  }
  return `Сердце теряет ${ACT_THREE_BOSS_SHIELD_BREAK} стартового щита.`;
}
