import { afterEach, describe, expect, it } from "vitest";
import {
  localizeTemplate,
  registerTranslations,
  setI18nLanguage,
  translateRussianToEnglish
} from "../src/i18n/domTranslation";

afterEach(() => setI18nLanguage("ru"));

describe("semantic render-time localization", () => {
  it("uses curated English for save and reset controls", () => {
    expect(translateRussianToEnglish("Защита сохранения")).toBe("Save protection");
    expect(translateRussianToEnglish("Отменить сброс")).toBe("Undo reset");
    expect(translateRussianToEnglish("Пассивы отряда")).toBe("Squad passives");
  });

  it("keeps curated overrides ahead of lazy feature dictionaries", () => {
    registerTranslations({ "Цель": "Target" });
    expect(translateRussianToEnglish("Цель")).toBe("Objective");
  });

  it("localizes dynamic combat templates without transliterating their prose", () => {
    setI18nLanguage("en");
    expect(
      localizeTemplate(
        'Горение наносит ${burnDamage} урона${eliteBurnBonus > 0 ? " (+1 от Пепельного Марша Весты)" : ""}.',
        ["Горение наносит ", " урона", "."],
        [4, " (+1 от Пепельного Марша Весты)"]
      )
    ).toBe("Burn deals 4 damage (+1 from Vesta's Ashen March).");

    expect(translateRussianToEnglish("Малый Спутник Юны усиливает первую атаку на 2.")).toBe(
      "Yuna's Little Satellite adds 2 damage to the first attack."
    );
    expect(translateRussianToEnglish("Горение наносит 4 урона (+1 от Пепельного Марша Весты).")).toBe(
      "Burn deals 4 damage (+1 from Vesta's Ashen March)."
    );
    expect(
      translateRussianToEnglish("Отряд активирует 3 пассивных талантов: +18 max HP, +9 щита, +1 Фокуса, +1 энергии")
    ).toBe("The squad activates 3 passive talents: +18 max HP, +9 shield, +1 Focus, +1 energy");
    expect(
      translateRussianToEnglish("Повреждённое сохранение безопасно восстановлено: исправлено полей — 3.")
    ).toBe("The damaged save was recovered safely: 3 fields repaired.");
  });
});
