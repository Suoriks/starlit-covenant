import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VisualNovelScene } from "../src/features/story";
import type { StoryScene } from "../src/features/story";

const scene: StoryScene = {
  id: "intro",
  title: "Последний поезд",
  location: "Астрея, нулевая платформа",
  backdrop: "/assets/key-art.png",
  tone: "tense",
  beats: [
    {
      id: "iris-warning",
      speaker: "Ирис",
      heroineId: "iris",
      text: "Если огни погаснут, считай вагоны. Их должно быть семь.",
      cue: "Состав скрипит на пустых рельсах."
    },
    {
      id: "curator-answer",
      speaker: "Куратор",
      text: "А если будет восемь?",
      mood: "ominous"
    }
  ]
};

describe("VisualNovelScene", () => {
  it("walks through beats, exposes progress, portrait resolution and completion", () => {
    const onComplete = vi.fn();
    const onBeatChange = vi.fn();
    render(
      <VisualNovelScene
        scene={scene}
        onComplete={onComplete}
        onBeatChange={onBeatChange}
        resolvePortrait={(heroineId) => `/assets/heroines/${heroineId}.png`}
      />
    );

    const dialog = screen.getByRole("dialog", { name: scene.title });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Далее" }));
    expect(screen.getByText(scene.location!)).toBeTruthy();
    expect(screen.getByText(scene.beats[0].text)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Ирис" }).getAttribute("src")).toBe("/assets/heroines/iris.png");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");

    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(screen.getByText(scene.beats[1].text)).toBeTruthy();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe("Реплика 2 из 2");
    expect(onBeatChange).toHaveBeenLastCalledWith(1, scene.beats[1]);

    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(screen.getByText(scene.beats[0].text)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Далее" }));
    fireEvent.click(screen.getByRole("button", { name: "Продолжить" }));
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("supports an explicit skip, Escape and reduced-motion presentation", () => {
    const onSkip = vi.fn();
    const { container } = render(
      <VisualNovelScene scene={scene} onComplete={vi.fn()} onSkip={onSkip} reducedMotion />
    );

    expect(container.querySelector(".vn-scene")?.getAttribute("data-motion")).toBe("reduced");
    fireEvent.click(screen.getByRole("button", { name: "Пропустить сцену" }));
    expect(onSkip).toHaveBeenCalledOnce();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  it("resets its cursor when the scene changes and handles an empty scene safely", () => {
    const onComplete = vi.fn();
    const { rerender } = render(<VisualNovelScene scene={scene} onComplete={onComplete} initialBeatIndex={1} />);
    expect(screen.getByText(scene.beats[1].text)).toBeTruthy();

    const emptyScene: StoryScene = { id: "empty", title: "Тишина", beats: [] };
    rerender(<VisualNovelScene scene={emptyScene} onComplete={onComplete} initialBeatIndex={1} />);
    expect(screen.getByRole("status").textContent).toContain("нет реплик");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
    fireEvent.click(screen.getByRole("button", { name: "Продолжить" }));
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
