import { describe, expect, it } from "vitest";
import { tutorialSteps } from "../src/data/onboarding";
import {
  applyTutorialEvent,
  applyTutorialBattleWin,
  getTutorialProgress,
  matchesTutorialRequirement,
  skipTutorial,
  restoreTutorialSession,
  transitionTutorial,
  type TutorialEvent,
  type TutorialState
} from "../src/game/tutorial";

describe("functional tutorial", () => {
  it("does not advance on unrelated or wrong actions", () => {
    const initial: TutorialState = { tutorialStep: 0, tutorialCompleted: false };

    expect(applyTutorialEvent(initial, { type: "tab-opened", tab: "campaign" })).toBe(initial);
    expect(applyTutorialEvent(initial, { type: "story-completed", sceneId: "act-one-briefing" })).toBe(initial);

    const started = applyTutorialEvent(initial, { type: "story-completed", sceneId: "intro" });
    expect(started.tutorialStep).toBe(1);
    expect(applyTutorialEvent(started, { type: "battle-started", origin: "actTwo" })).toBe(started);
  });

  it("advances only after each real objective and completes on collection", () => {
    const events: TutorialEvent[] = [
      { type: "story-completed", sceneId: "intro" },
      { type: "battle-started", origin: "campaign" },
      { type: "card-played", cardType: "skill", block: 7 },
      { type: "turn-ended" },
      { type: "battle-won", origin: "campaign" },
      { type: "reward-claimed", source: "battle" },
      { type: "tab-opened", tab: "collection" }
    ];
    let state: TutorialState = { tutorialStep: 0, tutorialCompleted: false };

    events.forEach((event, index) => {
      const transition = transitionTutorial(state, event);
      expect(transition.advanced).toBe(true);
      state = transition.state;
      if (index < events.length - 1) {
        expect(state.tutorialStep).toBe(index + 1);
        expect(state.tutorialCompleted).toBe(false);
      }
    });

    expect(state).toEqual({ tutorialStep: tutorialSteps.length - 1, tutorialCompleted: true });
    expect(getTutorialProgress(state)).toMatchObject({
      current: tutorialSteps.length,
      total: tutorialSteps.length,
      completed: true
    });
  });

  it("accepts attack or defense, but not a utility-only card", () => {
    const requirement = { kind: "card-played", role: "attack-or-defense" } as const;

    expect(matchesTutorialRequirement(requirement, { type: "card-played", cardType: "skill" })).toBe(false);
    expect(matchesTutorialRequirement(requirement, { type: "card-played", cardType: "attack", attack: 6 })).toBe(true);
    expect(matchesTutorialRequirement(requirement, { type: "card-played", cardType: "skill", weak: 1 })).toBe(true);
  });

  it("keeps completed progress immutable and exposes an explicit skip", () => {
    const completed: TutorialState = { tutorialStep: tutorialSteps.length - 1, tutorialCompleted: true };
    expect(applyTutorialEvent(completed, { type: "tab-opened", tab: "campaign" })).toBe(completed);

    const skipped = skipTutorial({ tutorialStep: 2, tutorialCompleted: false });
    expect(skipped).toEqual({ tutorialStep: 2, tutorialCompleted: true });
    expect(skipTutorial(skipped)).toBe(skipped);
  });

  it("does not strand the tutorial when a card wins before End Turn", () => {
    const waitingForExchange: TutorialState = { tutorialStep: 3, tutorialCompleted: false };
    const afterLethal = applyTutorialBattleWin(waitingForExchange, "campaign");

    expect(afterLethal).toEqual({ tutorialStep: 5, tutorialCompleted: false });
    expect(tutorialSteps[afterLethal.tutorialStep].id).toBe("claim-first-reward");
  });

  it("rewinds battle-only objectives after restoring a session without combat", () => {
    for (const tutorialStep of [2, 3, 4, 5]) {
      expect(restoreTutorialSession({ tutorialStep, tutorialCompleted: false })).toEqual({
        tutorialStep: 1,
        tutorialCompleted: false
      });
    }
    const collectionStep = { tutorialStep: 6, tutorialCompleted: false };
    expect(restoreTutorialSession(collectionStep)).toBe(collectionStep);
  });

  it("reports stable progress metadata for the panel CTA", () => {
    expect(getTutorialProgress({ tutorialStep: 2, tutorialCompleted: false })).toEqual({
      current: 3,
      total: tutorialSteps.length,
      completed: false,
      label: tutorialSteps[2].progressLabel,
      objective: tutorialSteps[2].objective
    });
    expect(tutorialSteps.every((step) => step.cta.label.length > 0 && step.cta.tab === step.tab)).toBe(true);
  });
});
