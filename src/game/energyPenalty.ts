import type { CombatState } from "./types";

/**
 * Energy taxes are independent gameplay effects. Their source ids keep a
 * phase, intent, or route rule from charging twice while still allowing two
 * different effects to stack on the same turn.
 */
export function applyEnergyPenalty(
  previous: CombatState,
  state: CombatState,
  amount: number,
  sourceId: string
): CombatState {
  if (state.phase !== "player" || state.turn <= previous.turn) {
    return queueEnergyPenalty(state, amount, sourceId);
  }
  return applyEnergyPenaltyToOpenTurn(state, amount, sourceId);
}

export function queueEnergyPenalty(state: CombatState, amount: number, sourceId: string): CombatState {
  if (amount <= 0 || hasEnergyPenaltySource(state, sourceId)) {
    return state;
  }

  const appliedPenalty = Math.max(0, state.energyPenaltyAppliedThisTurn);
  const queuedPenalty = Math.max(0, state.nextTurnEnergyPenalty - appliedPenalty);
  const penalty = cappedPenalty(state, queuedPenalty + amount);
  return {
    ...state,
    // During an open player turn the numeric field temporarily carries both
    // the mirrored current-turn tax and the independently queued next-turn tax.
    // finishPlayerTurn removes the applied part before the enemy resolves.
    nextTurnEnergyPenalty: appliedPenalty + penalty,
    pendingEnergyPenaltySourceIds: [...(state.pendingEnergyPenaltySourceIds ?? []), sourceId]
  };
}

export function applyEnergyPenaltyToOpenTurn(
  state: CombatState,
  amount: number,
  sourceId: string
): CombatState {
  if (amount <= 0 || hasEnergyPenaltySource(state, sourceId)) {
    return state;
  }

  const appliedPenalty = Math.max(0, state.energyPenaltyAppliedThisTurn);
  const queuedPenalty = Math.max(0, state.nextTurnEnergyPenalty - appliedPenalty);
  const penalty = cappedPenalty(state, appliedPenalty + amount);
  const additionalPenalty = Math.max(0, penalty - appliedPenalty);
  return {
    ...state,
    energy: Math.max(1, state.energy - additionalPenalty),
    nextTurnEnergyPenalty: penalty + queuedPenalty,
    energyPenaltyAppliedThisTurn: penalty,
    appliedEnergyPenaltySourceIds: [...(state.appliedEnergyPenaltySourceIds ?? []), sourceId]
  };
}

export function hasEnergyPenaltySource(state: CombatState, sourceId: string): boolean {
  return (
    (state.pendingEnergyPenaltySourceIds ?? []).includes(sourceId) ||
    (state.appliedEnergyPenaltySourceIds ?? []).includes(sourceId)
  );
}

export function energyPenaltyCap(state: Pick<CombatState, "maxEnergy">): number {
  return Math.max(0, state.maxEnergy - 1);
}

function cappedPenalty(state: Pick<CombatState, "maxEnergy">, amount: number): number {
  return Math.min(energyPenaltyCap(state), Math.max(0, amount));
}
