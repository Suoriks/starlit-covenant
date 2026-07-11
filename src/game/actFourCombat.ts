import { createCombat, getEnemy } from "./combat";
import { applyRosterBonuses } from "./rosterCombat";
import { applyBossPhaseEnergyPenalty } from "./bossPhase";
import { applyEnergyPenalty } from "./energyPenalty";
import type {
  AccountState,
  ActFourBossDefinition,
  ActFourBossPhaseId,
  ActFourNode,
  CombatState,
  RewardBundle
} from "./types";

export const ACT_FOUR_STARTING_ENERGY = 1;
export const ACT_FOUR_STARTING_SHIELD = 5;
export const ACT_FOUR_METEOR_DAMAGE = 5;
export const ACT_FOUR_METEOR_SHIELD = 4;
export const ACT_FOUR_TAILWIND_BURN = 2;
export const ACT_FOUR_TAILWIND_FOCUS = 1;
export const ACT_FOUR_BOSS_STARTING_SHIELD = 12;
export const ACT_FOUR_BOSS_STARTING_BURN = 2;

export function createActFourCombat(node: ActFourNode, account: AccountState): CombatState {
  const base = createCombat(node.enemyId, account.deck, account.campaignIndex + account.completedActFourNodes.length + 271);
  return applyRosterBonuses(
    {
      ...base,
      maxEnergy: base.maxEnergy + ACT_FOUR_STARTING_ENERGY,
      energy: base.energy + ACT_FOUR_STARTING_ENERGY,
      shield: base.shield + ACT_FOUR_STARTING_SHIELD,
      log: [
        `Act IV: ${node.title}.`,
        `${node.combatRule.title}: стартовая орбита дает +${ACT_FOUR_STARTING_SHIELD} щита и +${ACT_FOUR_STARTING_ENERGY} энергию.`,
        ...base.log
      ].slice(-8)
    },
    account
  );
}

export function getActFourReward(node: ActFourNode): RewardBundle {
  return node.reward;
}

export function createActFourBossCombat(boss: ActFourBossDefinition, account: AccountState): CombatState {
  const base = createCombat(boss.enemyId, account.deck, account.campaignIndex + account.completedActFourNodes.length + 371);
  return applyRosterBonuses(
    {
      ...base,
      maxEnergy: base.maxEnergy + ACT_FOUR_STARTING_ENERGY,
      energy: base.energy + ACT_FOUR_STARTING_ENERGY,
      enemyShield: base.enemyShield + ACT_FOUR_BOSS_STARTING_SHIELD,
      enemyBurn: base.enemyBurn + ACT_FOUR_BOSS_STARTING_BURN,
      bossPhaseId: "approach",
      bossPhaseTriggeredIds: ["approach"],
      log: [
        `Act IV finale: ${boss.title}.`,
        `Фаза кометы: ${boss.phaseRules[0].title}. Сестра начинает с +${ACT_FOUR_BOSS_STARTING_SHIELD} щита и ${ACT_FOUR_BOSS_STARTING_BURN} Горения.`,
        ...base.log
      ].slice(-8)
    },
    account
  );
}

export function applyActFourAfterEndTurn(node: ActFourNode | null, previous: CombatState, next: CombatState): CombatState {
  if (!node || next.phase !== "player") {
    return next;
  }

  if (node.rule === "meteor-countdown") {
    if (previous.enemyBurn > 0) {
      const enemyHp = Math.max(0, next.enemyHp - ACT_FOUR_METEOR_DAMAGE);
      return {
        ...next,
        enemyHp,
        phase: enemyHp <= 0 ? "won" : next.phase,
        log: [...next.log, `Метеорный отсчет: горение наводит фрагмент, враг теряет ${ACT_FOUR_METEOR_DAMAGE} HP.`].slice(-8)
      };
    }

    return {
      ...next,
      enemyShield: next.enemyShield + ACT_FOUR_METEOR_SHIELD,
      log: [...next.log, `Метеорный отсчет: без Горения враг закрывается +${ACT_FOUR_METEOR_SHIELD} щита.`].slice(-8)
    };
  }

  if (node.rule === "tailwind-burn") {
    if (previous.energy <= 1) {
      return {
        ...next,
        enemyBurn: Math.min(10, next.enemyBurn + ACT_FOUR_TAILWIND_BURN),
        log: [...next.log, `Попутный жар: почти пустой ход дает врагу +${ACT_FOUR_TAILWIND_BURN} Горения.`].slice(-8)
      };
    }

    return applyEnergyPenalty(previous, {
      ...next,
      playerFocus: Math.min(5, next.playerFocus + ACT_FOUR_TAILWIND_FOCUS),
      log: [...next.log, `Попутный жар: осторожный ход дает +${ACT_FOUR_TAILWIND_FOCUS} Фокус, но следующий ход теряет 1 энергию.`].slice(-8)
    }, 1, `act4-tailwind:${previous.enemyId}:${previous.turn}`);
  }

  return next;
}

export function applyActFourBossPhaseRules(boss: ActFourBossDefinition, previous: CombatState, next: CombatState): CombatState {
  if (previous.enemyId !== boss.enemyId || next.enemyId !== boss.enemyId) {
    return next;
  }
  if (next.phase === "lost" || next.playerHp <= 0) {
    return next;
  }

  const enemy = getEnemy(boss.enemyId);
  const seededPhases = (next.bossPhaseTriggeredIds ?? previous.bossPhaseTriggeredIds ?? ["approach"]).filter(isActFourBossPhaseId);
  const triggered = new Set<ActFourBossPhaseId>(seededPhases.length > 0 ? seededPhases : ["approach"]);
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
      enemyBurn: Math.min(10, tuned.enemyBurn + (rule.burn ?? 0)),
      bossPhaseId: rule.id,
      bossPhaseTriggeredIds: Array.from(triggered),
      log: [...tuned.log, `Фаза кометы: ${rule.title}. ${rule.effect}`].slice(-8)
    }, rule.energyPenalty, rule.id);
  }

  return crossedRules.length > 0 ? tuned : next;
}

function isActFourBossPhaseId(value: string): value is ActFourBossPhaseId {
  return value === "approach" || value === "perihelion" || value === "impact";
}
