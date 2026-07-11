import { tutorialSteps, type TutorialStep, type TutorialTabId } from "../data/onboarding";
import type { CardType } from "./types";

export type TutorialBattleOrigin =
  | "campaign"
  | "operation"
  | "actTwo"
  | "actTwoMiniBoss"
  | "actThree"
  | "actThreeBoss"
  | "actFour"
  | "actFourBoss";
export type TutorialRewardSource = "battle" | "event" | "mission" | "daily" | "season";
export type TutorialCardRole = "any" | "attack" | "defense" | "attack-or-defense";
export type TutorialCtaTarget = "story" | "battle" | "hand" | "end-turn" | "reward" | "collection";

export interface TutorialCta {
  label: string;
  tab: TutorialTabId;
  target: TutorialCtaTarget;
}

export type TutorialRequirement =
  | { kind: "tab-opened"; tab: TutorialTabId }
  | { kind: "story-completed"; sceneId?: string }
  | { kind: "battle-started"; origin?: TutorialBattleOrigin }
  | { kind: "card-played"; role: TutorialCardRole }
  | { kind: "turn-ended" }
  | { kind: "battle-won"; origin?: TutorialBattleOrigin }
  | { kind: "reward-claimed"; source?: TutorialRewardSource };

export type TutorialEvent =
  | { type: "tab-opened"; tab: TutorialTabId }
  | { type: "story-completed"; sceneId: string }
  | { type: "battle-started"; origin: TutorialBattleOrigin }
  | {
      type: "card-played";
      cardType: CardType;
      attack?: number;
      block?: number;
      heal?: number;
      weak?: number;
      burn?: number;
    }
  | { type: "turn-ended" }
  | { type: "battle-won"; origin: TutorialBattleOrigin }
  | { type: "reward-claimed"; source: TutorialRewardSource };

export interface TutorialState {
  tutorialStep: number;
  tutorialCompleted: boolean;
}

export interface TutorialProgress {
  current: number;
  total: number;
  completed: boolean;
  label: string;
  objective: string;
}

export interface TutorialTransition {
  state: TutorialState;
  advanced: boolean;
  completed: boolean;
  fromStepId?: string;
  toStepId?: string;
}

export function matchesTutorialRequirement(requirement: TutorialRequirement, event: TutorialEvent): boolean {
  switch (requirement.kind) {
    case "tab-opened":
      return event.type === "tab-opened" && event.tab === requirement.tab;
    case "story-completed":
      return event.type === "story-completed" && (!requirement.sceneId || event.sceneId === requirement.sceneId);
    case "battle-started":
      return event.type === "battle-started" && (!requirement.origin || event.origin === requirement.origin);
    case "card-played":
      return event.type === "card-played" && cardMatchesRole(event, requirement.role);
    case "turn-ended":
      return event.type === "turn-ended";
    case "battle-won":
      return event.type === "battle-won" && (!requirement.origin || event.origin === requirement.origin);
    case "reward-claimed":
      return event.type === "reward-claimed" && (!requirement.source || event.source === requirement.source);
  }
}

export function transitionTutorial(
  state: TutorialState,
  event: TutorialEvent,
  steps: readonly TutorialStep[] = tutorialSteps
): TutorialTransition {
  if (state.tutorialCompleted || steps.length === 0) {
    return unchangedTransition(state, steps);
  }

  const stepIndex = clampStep(state.tutorialStep, steps.length);
  const currentStep = steps[stepIndex];
  if (!matchesTutorialRequirement(currentStep.requirement, event)) {
    return unchangedTransition({ ...state, tutorialStep: stepIndex }, steps);
  }

  const nextStepIndex = stepIndex + 1;
  const completed = nextStepIndex >= steps.length;
  const nextState = {
    tutorialStep: completed ? stepIndex : nextStepIndex,
    tutorialCompleted: completed
  };

  return {
    state: nextState,
    advanced: true,
    completed,
    fromStepId: currentStep.id,
    toStepId: completed ? undefined : steps[nextStepIndex].id
  };
}

export function applyTutorialEvent<T extends TutorialState>(
  state: T,
  event: TutorialEvent,
  steps: readonly TutorialStep[] = tutorialSteps
): T {
  const transition = transitionTutorial(state, event, steps);
  if (!transition.advanced && transition.state.tutorialStep === state.tutorialStep) {
    return state;
  }
  return { ...state, ...transition.state };
}

/**
 * A lethal card can end combat before the player has an End Turn button.
 * Treat that clean win as completing the exchange, then record the victory,
 * so the functional tutorial can never strand the player on a vanished action.
 */
export function applyTutorialBattleWin<T extends TutorialState>(
  state: T,
  origin: TutorialBattleOrigin
): T {
  const currentStep = tutorialSteps[clampStep(state.tutorialStep, tutorialSteps.length)];
  const afterExchange = currentStep?.id === "survive-enemy-turn"
    ? applyTutorialEvent(state, { type: "turn-ended" })
    : state;
  return applyTutorialEvent(afterExchange, { type: "battle-won", origin });
}

/** Rewind battle-only objectives after a reload because combat itself is not persisted. */
export function restoreTutorialSession<T extends TutorialState>(state: T): T {
  if (state.tutorialCompleted || tutorialSteps.length === 0) {
    return state;
  }
  const currentIndex = clampStep(state.tutorialStep, tutorialSteps.length);
  const currentId = tutorialSteps[currentIndex]?.id;
  const requiresLiveBattle = new Set([
    "play-tactical-card",
    "survive-enemy-turn",
    "win-first-battle",
    "claim-first-reward"
  ]);
  if (!currentId || !requiresLiveBattle.has(currentId)) {
    return currentIndex === state.tutorialStep ? state : { ...state, tutorialStep: currentIndex };
  }
  const stableIndex = tutorialSteps.findIndex((step) => step.id === "start-first-battle");
  return { ...state, tutorialStep: Math.max(0, stableIndex) };
}

export function skipTutorial<T extends TutorialState>(state: T): T {
  if (state.tutorialCompleted) {
    return state;
  }
  return { ...state, tutorialCompleted: true };
}

export function getTutorialProgress(
  state: TutorialState,
  steps: readonly TutorialStep[] = tutorialSteps
): TutorialProgress {
  if (steps.length === 0) {
    return { current: 0, total: 0, completed: true, label: "", objective: "" };
  }
  const step = steps[clampStep(state.tutorialStep, steps.length)];
  return {
    current: state.tutorialCompleted ? steps.length : clampStep(state.tutorialStep, steps.length) + 1,
    total: steps.length,
    completed: state.tutorialCompleted,
    label: step.progressLabel,
    objective: step.objective
  };
}

function cardMatchesRole(event: Extract<TutorialEvent, { type: "card-played" }>, role: TutorialCardRole): boolean {
  if (role === "any") {
    return true;
  }
  const attacks = event.cardType === "attack" || (event.attack ?? 0) > 0 || (event.burn ?? 0) > 0;
  const defends = (event.block ?? 0) > 0 || (event.heal ?? 0) > 0 || (event.weak ?? 0) > 0;
  if (role === "attack") {
    return attacks;
  }
  if (role === "defense") {
    return defends;
  }
  return attacks || defends;
}

function clampStep(step: number, total: number): number {
  if (!Number.isFinite(step)) {
    return 0;
  }
  return Math.max(0, Math.min(Math.trunc(step), total - 1));
}

function unchangedTransition(state: TutorialState, steps: readonly TutorialStep[]): TutorialTransition {
  const step = steps.length > 0 ? steps[clampStep(state.tutorialStep, steps.length)] : undefined;
  return {
    state,
    advanced: false,
    completed: state.tutorialCompleted,
    fromStepId: step?.id,
    toStepId: step?.id
  };
}
