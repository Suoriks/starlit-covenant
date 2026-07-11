import { createCombat } from "./combat";
import { createRosterPassiveState, getRosterCombatBonuses } from "./combatPassives";
import type { AccountState, CombatState } from "./types";

export function createAccountCombat(enemyId: string, account: AccountState, seed = Date.now()): CombatState {
  return applyRosterBonuses(createCombat(enemyId, account.deck, seed), account);
}

export function applyRosterBonuses(state: CombatState, account: AccountState): CombatState {
  if (state.passives?.rosterApplied) {
    return state;
  }

  const bonuses = getRosterCombatBonuses(account);
  const passives = createRosterPassiveState(account);
  const firstCardReduction = passives.effects.firstCardCostReduction;
  const bonusSummary = [
    bonuses.maxHp > 0 ? `+${bonuses.maxHp} max HP` : null,
    bonuses.startingShield > 0 ? `+${bonuses.startingShield} щита` : null,
    bonuses.startingFocus > 0 ? `+${bonuses.startingFocus} Фокуса` : null,
    bonuses.maxEnergy > 0 ? `+${bonuses.maxEnergy} энергии` : null
  ].filter((entry): entry is string => Boolean(entry));

  return {
    ...state,
    playerMaxHp: state.playerMaxHp + bonuses.maxHp,
    playerHp: state.playerHp + bonuses.maxHp,
    shield: state.shield + bonuses.startingShield,
    playerFocus: Math.min(5, state.playerFocus + bonuses.startingFocus),
    maxEnergy: state.maxEnergy + bonuses.maxEnergy,
    energy: state.energy + bonuses.maxEnergy,
    hand: state.hand.map((card) =>
      firstCardReduction > 0
        ? {
            ...card,
            passiveCostReduction: firstCardReduction
          }
        : card
    ),
    passives,
    log: [
      ...state.log,
      `Отряд активирует ${passives.activeHeroineIds.length} пассивных талантов${bonusSummary.length > 0 ? `: ${bonusSummary.join(", ")}` : "."}`
    ].slice(-8)
  };
}
