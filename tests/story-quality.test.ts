import { existsSync, readdirSync } from "node:fs";
import { relative, resolve } from "node:path";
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

  it("keeps every referenced image present and every generated story image in use", () => {
    const imageRefs = new Set<string>();
    for (const scene of Object.values(storyScenes)) {
      if (scene.backdrop) imageRefs.add(scene.backdrop);
      for (const beat of scene.beats) {
        if (beat.background) imageRefs.add(beat.background);
        if (beat.portrait) imageRefs.add(beat.portrait);
        if (beat.illustration) imageRefs.add(beat.illustration);
      }
    }

    for (const imageRef of imageRefs) {
      expect(
        existsSync(resolve(process.cwd(), "public", imageRef)),
        `missing source image: ${imageRef}`
      ).toBe(true);
    }

    const storyRoot = resolve(process.cwd(), "public", "assets", "story");
    const storyFiles = readdirSync(storyRoot, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".png"))
      .map((entry) => relative(resolve(process.cwd(), "public"), resolve(entry.parentPath, entry.name)).replaceAll("\\", "/"))
      .sort();
    const usedStoryFiles = [...imageRefs].filter((imageRef) => imageRef.startsWith("assets/story/")).sort();

    expect(usedStoryFiles).toEqual(storyFiles);
  });

  it("keeps each VN insert concrete, voiced, and playable", () => {
    for (const [key, scene] of Object.entries(storyScenes)) {
      expect(scene.id, `${key} id`).toBe(key);
      expect(scene.title.trim().length, `${key} title`).toBeGreaterThan(4);
      expect(scene.chapter?.trim().length, `${key} chapter`).toBeGreaterThan(3);
      expect(scene.objective?.trim().length, `${key} objective`).toBeGreaterThan(12);
      expect(scene.beats.length, `${key} beat count`).toBeGreaterThanOrEqual(5);
      expect(scene.beats.length, `${key} beat count`).toBeLessThanOrEqual(7);

      const speakers = new Set<string>();
      for (const beat of scene.beats) {
        expect(beat.speaker.trim().length, `${key} speaker`).toBeGreaterThan(2);
        expect(beat.text.trim().length, `${key} dialogue`).toBeGreaterThan(24);
        speakers.add(beat.speaker);
      }
      expect(speakers.size, `${key} distinct speakers`).toBeGreaterThanOrEqual(2);
    }
  });

  it("gives every prebattle scene a stated fight objective and at least four story beats", () => {
    for (const [key, scene] of Object.entries(preBattleScenes)) {
      expect(scene.objective?.trim().length, `${key} objective`).toBeGreaterThan(12);
      expect(scene.beats.length, `${key} beat count`).toBeGreaterThanOrEqual(4);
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

  it("states the trigger, effect, deadline, and two-key cancellation rule plainly", () => {
    const displayedNarrative = [
      ...storyChapters.map((chapter) => chapter.text),
      ...campaignNodes.flatMap((node) => [node.story, node.scene.line, node.scene.stakes]),
      ...actNarratives,
      ...Object.values(storyScenes).flatMap((scene) => [scene.objective ?? "", ...scene.beats.map((beat) => beat.text)])
    ].join("\n");

    expect(displayedNarrative).toMatch(/триггер[^\n]*(?:окончани|истечени)[^\n]*секретност/iu);
    expect(displayedNarrative).toMatch(/эффект[^\n]*удалени[^\n]*(?:памят|узнаван)/iu);
    expect(displayedNarrative).toMatch(/07:17[^\n]*(?:следующ|завтра|день втор)/iu);
    expect(displayedNarrative).toMatch(/двухключев/iu);
    expect(displayedNarrative).toMatch(/подпис[^\n]*Элиан[^\n]*(?:запис|самопис)|(?:запис|самопис)[^\n]*подпис[^\n]*Элиан/iu);
  });

  it("does not revive the superseded mystery-box version of the plot", () => {
    const displayedNarrative = [
      ...storyChapters.map((chapter) => chapter.text),
      ...campaignNodes.flatMap((node) => [node.story, node.scene.line, node.scene.stakes]),
      ...actNarratives,
      ...Object.values(storyScenes).flatMap((scene) => scene.beats.map((beat) => beat.text))
    ].join("\n");

    expect(displayedNarrative).not.toMatch(
      /через три часа|Леви (?:подтверждает|может подтвердить) голос|Элиан заставил (?:Ирис|меня) произнести|единственн(?:ый|ая) ключ|перв(?:ый|ого) ст[ёе]рт(?:ый|ого) Куратор|запис[ияи] будущего|Ирис слышит голос Пустой Звезды/iu
    );
    expect(displayedNarrative).toMatch(/Мако[^\n]*(?:единственн[^\n]*гражданск[^\n]*свидетел|гражданск[^\n]*свидетел)/iu);
    expect(displayedNarrative).toMatch(/Леви[^\n]*(?:не (?:слышал|свидетел)|аутентифицир)[^\n]*код/iu);
    expect(displayedNarrative).toMatch(/Ирис[^\n]*(?:исходн|обычн|нормальн)[^\n]*эвакуационн|эвакуационн[^\n]*инструкци[^\n]*Ирис/iu);
  });

  it("keeps the two-key cancellation independent of Elian's consent", () => {
    const courierScene = preBattleScenes.node_04_ninja.beats.map((beat) => beat.text).join(" ");
    const ending = finaleScene.beats.map((beat) => `${beat.cue ?? ""} ${beat.text}`).join(" ");

    expect(courierScene).toMatch(/уничтож[^.]*самопис/iu);
    expect(ending).toMatch(/двух ключей достаточно[^.]*не могу отменить/iu);
    expect(ending).toMatch(/полномочия Элиана приостановлены/iu);
    expect(actFourBoss.aftermath.stakes).toMatch(/пятнадцать минут[^.]*девять[^.]*шесть/iu);
  });

  it("defines ordinary cards, Iris's exceptional copy, and her bodily autonomy", () => {
    const relevantStory = [
      ...introScene.beats.map((beat) => beat.text),
      ...preBattleScenes.node_09_signal.beats.map((beat) => beat.text),
      ...preBattleScenes.act3_oxygen_clock.beats.map((beat) => beat.text),
      ...finaleScene.beats.map((beat) => beat.text)
    ].join("\n");

    expect(relevantStory).toMatch(/обычн[^\n]*карт[^\n]*слепок навыка/iu);
    expect(relevantStory).toMatch(/белая карта[^\n]*полную личность/iu);
    expect(relevantStory).toMatch(/тело[^\n]*стазис/iu);
    expect(relevantStory).toMatch(/решение о возвращении принимает она/iu);
    expect(relevantStory).not.toMatch(/карты сохраняют наши подписанные воспоминания/iu);
  });

  it("keeps the rescue count, evidence chain, and personal stakes explicit", () => {
    const confession = finaleScene.beats.find((beat) => beat.id === "finale-elian")?.text ?? "";

    expect(confession).toMatch(/387.*42.*345/isu);
    expect(preBattleScenes.node_08_sister.title).toMatch(/фрагмент/iu);
    expect(preBattleScenes.act3_echo_reef.title).toMatch(/последний доклад Реи/iu);
    expect(actTwoMiniBoss.aftermath.line).toMatch(/Мако нашла Мэй.*первом вагоне.*203/isu);
    expect(actThreeDives[0].briefing.line).toMatch(/(?:двенадцать лет[^.]*воздух и еду|воздух и еду[^.]*двенадцать лет)/iu);
  });

  it("keeps removed meta-lines and symbolic shortcuts out of the rewrite", () => {
    const displayedNarrative = [
      ...storyChapters.map((chapter) => chapter.text),
      ...campaignNodes.flatMap((node) => [node.story, node.scene.line, node.scene.stakes]),
      ...actNarratives,
      ...Object.values(storyScenes).flatMap((scene) => [scene.title, scene.objective ?? "", ...scene.beats.map((beat) => beat.text)])
    ].join("\n");

    expect(displayedNarrative).not.toMatch(
      /сот(?:ая модель|ый вариант)|удобной развязки|Пламя дает имя|огнестойк|поджигаем ложные|самописец не трогай|добровольное свидетельство/iu
    );
  });
});
