import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  announceCombatPresentation,
  buildCombatPresentationEvents,
  CombatPresentationOverlay
} from "../src/features/combat-presentation";

describe("combat presentation model", () => {
  it("maps a combat moment into action-specific events in a stable order", () => {
    const events = buildCombatPresentationEvents({
      cardName: "Пустая звезда",
      damage: 13,
      shieldBreak: 4,
      blockGained: 7,
      healGained: 3,
      weakAdded: 2,
      burnAdded: 5,
      finisher: true
    });

    expect(events.map((event) => event.kind)).toEqual(["attack", "weak", "burn", "shield", "heal", "victory"]);
    expect(events[0]).toMatchObject({ target: "enemy", value: 13, detail: "Слом щита: 4" });
    expect(announceCombatPresentation(events)).toContain("13 урона");
    expect(announceCombatPresentation(events)).toContain("Победа");
  });

  it("prioritizes defeat and ignores stale moment metrics", () => {
    const events = buildCombatPresentationEvents({
      damage: 12,
      blockGained: -10,
      healGained: Number.POSITIVE_INFINITY,
      finisher: true
    }, "lost");

    expect(events).toHaveLength(1);
    expect(events[0].kind).toBe("defeat");
  });
});

describe("CombatPresentationOverlay", () => {
  afterEach(() => vi.useRealTimers());

  it("renders an aria-live summary and event-specific visual hooks", () => {
    const events = buildCombatPresentationEvents({ damage: 9, burnAdded: 2, blockGained: 4 });
    const { container } = render(
      <CombatPresentationOverlay events={events} sequenceKey="turn-2-card-1" intensity={45} />
    );

    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("9 урона");
    expect(container.querySelector('[data-kind="attack"]')).toBeTruthy();
    expect(container.querySelector('[data-kind="burn"]')).toBeTruthy();
    expect(container.querySelector('[data-kind="shield"]')).toBeTruthy();
    expect((container.querySelector(".combat-presentation") as HTMLElement).style.getPropertyValue("--combat-presentation-intensity")).toBe("0.45");
  });

  it("shortens completion timing under reduced motion", () => {
    vi.useFakeTimers();
    const onSequenceEnd = vi.fn();
    const events = buildCombatPresentationEvents({ damage: 3 });
    const { container } = render(
      <CombatPresentationOverlay events={events} reducedMotion durationMs={1200} onSequenceEnd={onSequenceEnd} />
    );

    expect(container.querySelector(".combat-presentation")?.getAttribute("data-motion")).toBe("reduced");
    act(() => vi.advanceTimersByTime(79));
    expect(onSequenceEnd).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onSequenceEnd).toHaveBeenCalledOnce();
  });

  it("renders nothing for an empty event sequence", () => {
    const { container } = render(<CombatPresentationOverlay events={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("keeps announcements but disables visuals and motion at zero intensity", () => {
    const events = buildCombatPresentationEvents({ damage: 5 });
    const { container } = render(<CombatPresentationOverlay events={events} intensity={0} />);
    const overlay = container.querySelector<HTMLElement>(".combat-presentation");

    expect(overlay?.getAttribute("data-motion")).toBe("reduced");
    expect(overlay?.style.getPropertyValue("--combat-presentation-intensity")).toBe("0");
    expect(screen.getByRole("status").textContent).toContain("5");
  });
});
