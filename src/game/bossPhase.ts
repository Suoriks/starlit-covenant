import type { CombatState } from "./types";
import { applyEnergyPenalty } from "./energyPenalty";

/**
 * Phase thresholds can be crossed either while a card is resolving or while
 * end-turn Burn is resolving. In the latter case the next player turn has
 * already been created, so its penalty must be applied immediately and marked
 * as consumed instead of being delayed for another full turn.
 */
export function applyBossPhaseEnergyPenalty(
  previous: CombatState,
  state: CombatState,
  penalty: number,
  phaseId: string
): CombatState {
  return applyEnergyPenalty(previous, state, penalty, `boss-phase:${state.enemyId}:${phaseId}`);
}
