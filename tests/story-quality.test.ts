import { describe, expect, it } from "vitest";
import { actFourBoss, actFourNodes } from "../src/data/actFour";
import { actThreeBoss, actThreeDives, actThreeRouteEvent } from "../src/data/actThree";
import { actTwoContracts, actTwoMiniBoss, actTwoRouteEvents } from "../src/data/actTwo";
import { campaignNodes, storyChapters } from "../src/data/gameData";
import { finaleScene, introScene, preBattleScenes, storyScenes } from "../src/data/storyScenes";

const expectedPreBattleIds = [
  ...campaignNodes.map((node) => node.id),
  ...actTwoContracts.map((contract) => contract.id),
  actTwoMiniBoss.id,
  ...actThreeDives.map((dive) => dive.id),
  actThreeBoss.id,
  ...actFourNodes.map((node) => node.id),
  actFourBoss.id
];

const actNarratives = [
  ...actTwoContracts.flatMap((contract) => [
    contract.briefing.line,
    contract.briefing.stakes,
    contract.aftermath.line,
    contract.aftermath.stakes,
    contract.premise,
    contract.payoff
  ]),
  ...actTwoRouteEvents.flatMap((event) => [event.line, event.stakes]),
  actTwoMiniBoss.briefing.line,
  actTwoMiniBoss.briefing.stakes,
  actTwoMiniBoss.aftermath.line,
  actTwoMiniBoss.aftermath.stakes,
  actTwoMiniBoss.premise,
  actTwoMiniBoss.payoff,
  ...actThreeDives.flatMap((dive) => [
    dive.briefing.line,
    dive.briefing.stakes,
    dive.aftermath.line,
    dive.aftermath.stakes,
    dive.premise,
    dive.payoff
  ]),
  actThreeRouteEvent.line,
  actThreeRouteEvent.stakes,
  actThreeBoss.briefing.line,
  actThreeBoss.briefing.stakes,
  actThreeBoss.aftermath.line,
  actThreeBoss.aftermath.stakes,
  actThreeBoss.premise,
  actThreeBoss.payoff,
  ...actFourNodes.flatMap((node) => [
    node.briefing.line,
    node.briefing.stakes,
    node.aftermath.line,
    node.aftermath.stakes,
    node.premise,
    node.payoff
  ]),
  actFourBoss.briefing.line,
  actFourBoss.briefing.stakes,
  actFourBoss.aftermath.line,
  actFourBoss.aftermath.stakes,
  actFourBoss.premise,
  actFourBoss.payoff
];

describe("story continuity", () => {
  it("provides an intro, finale, and a VN scene for every playable encounter", () => {
    expect(introScene.id).toBe("intro");
    expect(finaleScene.id).toBe("finale");
    expect(Object.keys(preBattleScenes).sort()).toEqual([...expectedPreBattleIds].sort());
    expect(Object.keys(storyScenes)).toHaveLength(expectedPreBattleIds.length + 2);
  });

  it("keeps each VN insert short, voiced, and playable", () => {
    for (const [key, scene] of Object.entries(storyScenes)) {
      expect(scene.id, `${key} id`).toBe(key);
      expect(scene.title.trim().length, `${key} title`).toBeGreaterThan(4);
      expect(scene.beats.length, `${key} beat count`).toBeGreaterThanOrEqual(3);
      expect(scene.beats.length, `${key} beat count`).toBeLessThanOrEqual(6);

      const speakers = new Set<string>();
      for (const beat of scene.beats) {
        expect(beat.speaker.trim().length, `${key} speaker`).toBeGreaterThan(2);
        expect(beat.text.trim().length, `${key} dialogue`).toBeGreaterThan(24);
        speakers.add(beat.speaker);
      }
      expect(speakers.size, `${key} distinct speakers`).toBeGreaterThanOrEqual(2);
    }
  });

  it("carries the same named conflict from the first warning to the final choice", () => {
    const opening = introScene.beats.map((beat) => beat.text).join(" ");
    const ending = finaleScene.beats.map((beat) => beat.text).join(" ");
    const wholeStory = [
      ...storyChapters.map((chapter) => chapter.text),
      ...campaignNodes.flatMap((node) => [node.story, node.scene.line, node.scene.stakes]),
      ...actNarratives,
      ...Object.values(storyScenes).flatMap((scene) => scene.beats.map((beat) => beat.text))
    ].join(" ");

    expect(opening).toMatch(/2341|Тихая заря/);
    expect(ending).toMatch(/отмен|остановлен/iu);
    expect(wholeStory.match(/Ирис/gu)?.length ?? 0).toBeGreaterThan(15);
    expect(wholeStory.match(/Элиан/gu)?.length ?? 0).toBeGreaterThan(10);
    expect(wholeStory.match(/Мако|Рея/gu)?.length ?? 0).toBeGreaterThan(10);
  });

  it("keeps design notes and placeholder prose out of displayed narrative", () => {
    const displayedNarrative = [
      ...storyChapters.map((chapter) => chapter.text),
      ...campaignNodes.flatMap((node) => [node.story, node.scene.line, node.scene.stakes]),
      ...actNarratives,
      ...Object.values(storyScenes).flatMap((scene) => scene.beats.map((beat) => beat.text))
    ].join("\n");

    expect(displayedNarrative).not.toMatch(
      /route choice|reward|tease|ledger|\bUI\b|игрок (?:должен|получает)|полноценн(?:ый|ая)|не абстрактн/iu
    );
  });
});
