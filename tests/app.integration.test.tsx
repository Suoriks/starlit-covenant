import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "../src/App";
import { createInitialAccount } from "../src/game/gacha";
import {
  ACCOUNT_RECOVERY_SOURCE_KEY,
  ACCOUNT_RESET_BACKUP_KEY,
  ACCOUNT_SAVE_KEY,
  clearRecoverySource,
  exportAccount,
  saveAccount
} from "../src/game/save";

beforeEach(() => {
  cleanup();
  clearRecoverySource();
  window.localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
});

describe("App integration regressions", () => {
  it("advances tutorial only after real scene and combat actions", async () => {
    render(<App />);

    expect(await screen.findByRole("dialog", { name: /Тринадцатый удар/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Дальше$/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(1);
    });

    fireEvent.click(screen.getByRole("button", { name: /К первому разлому/i }));
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(1);
    });

    fireEvent.click(screen.getByRole("button", { name: /Начать бой/i }));
    expect(await screen.findByRole("dialog", { name: /Белая печать на чайной/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(2);
    });

    const tacticalCard = document.querySelector<HTMLButtonElement>('.combat-card[data-tutorial-eligible="true"]:not(:disabled)');
    expect(tacticalCard).not.toBeNull();
    fireEvent.click(tacticalCard!);
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(3);
    });

    fireEvent.click(screen.getByRole("button", { name: /Завершить ход/i }));
    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(4);
    });
  });

  it("does not advance the tutorial when the player summons a hero", async () => {
    const account = createInitialAccount();
    account.tutorialStep = 1;
    account.seenStoryScenes = ["intro"];
    saveAccount(account);

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Призыв/i }));
    fireEvent.click(await screen.findByRole("button", { name: /1 призыв/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.tutorialStep).toBe(1);
      expect(persisted.account.tutorialCompleted).toBe(false);
    });
  });

  it("counts a successful draw card even when hand size stays unchanged", async () => {
    const account = createInitialAccount();
    account.tutorialCompleted = true;
    account.cardInventory = { concentration: 15 };
    account.deck = [{ cardId: "concentration", count: 15 }];
    saveAccount(account);

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Начать бой/i }));
    expect(await screen.findByRole("dialog", { name: /Белая печать на чайной/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));
    const drawCard = screen.getAllByRole("button", { name: /Концентрация/i })[0];
    fireEvent.click(drawCard);

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.stats.cardsPlayed).toBe(1);
      expect(persisted.account.tutorialCompleted).toBe(true);
    });
    expect(screen.getAllByText("Карта вошла в цепочку").length).toBeGreaterThan(0);
  });

  it("recovers a malformed legacy campaign index instead of blanking the root", async () => {
    window.localStorage.setItem(ACCOUNT_SAVE_KEY, JSON.stringify({ campaignIndex: -1 }));

    render(<App />);

    expect(await screen.findByText("Пустая Звезда пробудилась")).toBeTruthy();
    expect(screen.getByText(/Сохранение обновлено до схемы/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Начать бой/i })).toBeTruthy();
  });

  it("requires confirmation before reset and can restore the automatic backup", async () => {
    const account = createInitialAccount();
    account.stella = 777;
    saveAccount(account);
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Сброс/i }));
    expect(screen.getByRole("dialog", { name: /Сбросить весь локальный прогресс/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Оставить прогресс/i }));
    expect(screen.queryByRole("dialog", { name: /Сбросить весь локальный прогресс/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /Сброс/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Сбросить прогресс$/i }));
    expect(await screen.findByText("Локальный прогресс сброшен.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Отменить сброс/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.stella).toBe(777);
    });
  });

  it("clears a fresh active battle when undoing a progress reset", async () => {
    const account = createInitialAccount();
    account.stella = 777;
    account.tutorialCompleted = true;
    account.seenStoryScenes = ["intro"];
    saveAccount(account);
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Сброс/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Сбросить прогресс$/i }));
    expect(await screen.findByRole("dialog", { name: /Тринадцатый удар/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));

    fireEvent.click(screen.getByRole("button", { name: /Начать бой/i }));
    expect(await screen.findByRole("dialog", { name: /Белая печать на чайной/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));
    await waitFor(() => expect(container.querySelector(".combat-grid")).not.toBeNull());

    fireEvent.click(screen.getByRole("button", { name: /Отменить сброс/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.stella).toBe(777);
      expect(container.querySelector(".combat-grid")).toBeNull();
    });
  });

  it("shows an unseen finale once and persists its completion", async () => {
    const account = createInitialAccount();
    account.tutorialCompleted = true;
    account.actFourBossDefeated = true;
    account.seenStoryScenes = [];
    saveAccount(account);

    render(<App />);
    expect(await screen.findByRole("dialog", { name: /Имена на рассвете/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Пропустить сцену/i }));

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.seenStoryScenes).toContain("finale");
    });

    cleanup();
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByRole("dialog", { name: /Имена на рассвете/i })).toBeNull();
    });
  });

  it("discards a stale reset undo after a successful save import", async () => {
    const original = createInitialAccount();
    original.stella = 777;
    saveAccount(original);
    const { container } = render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Сброс/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Сбросить прогресс$/i }));
    expect(window.localStorage.getItem(ACCOUNT_RESET_BACKUP_KEY)).not.toBeNull();
    expect(await screen.findByText("Локальный прогресс сброшен.")).toBeTruthy();

    const imported = createInitialAccount();
    imported.stella = 321;
    const exported = exportAccount(imported);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    fireEvent.click(screen.getByRole("button", { name: /Настройки/i }));
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    const file = new File([exported.data], "save.json", { type: "application/json" });
    Object.defineProperty(file, "text", { value: async () => exported.data });
    fireEvent.change(input!, { target: { files: [file] } });

    expect(await screen.findByText("Сохранение импортировано.")).toBeTruthy();
    expect(window.localStorage.getItem(ACCOUNT_RESET_BACKUP_KEY)).toBeNull();
    expect(screen.queryByText("Локальный прогресс сброшен.")).toBeNull();
  });

  it("renders English at React render time and updates the document language", async () => {
    const account = createInitialAccount();
    account.tutorialCompleted = true;
    account.settings.language = "en";
    account.cardInventory = { quick_slash: 15 };
    account.deck = [{ cardId: "quick_slash", count: 15 }];
    saveAccount(account);

    render(<App />);

    const startButton = await waitFor(() => {
      const button = document.querySelector<HTMLButtonElement>(".pre-battle-panel .primary-action");
      expect(button).not.toBeNull();
      return button as HTMLButtonElement;
    });
    expect(startButton.textContent).toMatch(/Start the fight/i);
    expect(document.documentElement.lang).toBe("en");
    expect(document.body.textContent).not.toMatch(/[А-Яа-яЁё]/);
    fireEvent.click(startButton);
    expect(await screen.findByRole("dialog")).toBeTruthy();
    const skipScene = document.querySelector<HTMLButtonElement>(".vn-scene__skip");
    expect(skipScene).not.toBeNull();
    fireEvent.click(skipScene!);
    await waitFor(() => expect(document.querySelector(".combat-card")).not.toBeNull());
    expect(await screen.findByText(/The squad activates 3 passive talents/i)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: /Quick Strike/i })[0]);
    expect(await screen.findByText(/Yuna's Little Satellite adds 2 damage to the first attack/i)).toBeTruthy();
    expect((await screen.findAllByText("The card entered the chain")).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/[А-Яа-яЁё]/);

    fireEvent.click(screen.getByRole("button", { name: /^RU$/i }));
    await waitFor(() => expect(document.documentElement.lang).toBe("ru"));
    expect(screen.getAllByText("Карта вошла в цепочку").length).toBeGreaterThan(0);
  });

  it("closes the summon rates dialog with Escape and restores focus", async () => {
    render(<App />);
    const summonTab = screen.getByRole("button", { name: /Призыв/i });
    fireEvent.click(summonTab);
    const ratesButton = await screen.findByRole("button", { name: /Шансы, гарант и история/i });
    ratesButton.focus();
    fireEvent.click(ratesButton);
    expect(await screen.findByRole("dialog", { name: /Шансы призыва/i })).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: /Шансы призыва/i })).toBeNull());
    expect(document.activeElement).toBe(ratesButton);
  });

  it("applies comfort settings immediately and persists them", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Настройки/i }));

    fireEvent.click(screen.getByRole("checkbox", { name: /Сниженное движение/i }));
    fireEvent.change(screen.getByRole("slider", { name: /Интенсивность эффектов/i }), {
      target: { value: "25" }
    });
    fireEvent.change(screen.getByRole("slider", { name: /Скорость текста/i }), {
      target: { value: "100" }
    });

    const shell = document.querySelector<HTMLElement>(".app-shell");
    expect(shell?.classList.contains("settings-reduced-motion")).toBe(true);
    expect(shell?.style.getPropertyValue("--effect-intensity")).toBe("0.25");
    expect(shell?.style.getPropertyValue("--story-text-duration")).toBe("0ms");

    await waitFor(() => {
      const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY) ?? "null");
      expect(persisted.account.settings).toMatchObject({
        reducedMotion: true,
        effectIntensity: 25,
        textSpeed: 100
      });
    });
  });

  it("preserves a future-version save and exposes its recovery source", async () => {
    const futureRaw = JSON.stringify({ schemaVersion: 999, account: { stella: 9876 } });
    window.localStorage.setItem(ACCOUNT_SAVE_KEY, futureRaw);

    render(<App />);

    expect(await screen.findByText(/Сейв создан более новой версией/i)).toBeTruthy();
    await waitFor(() => expect(window.localStorage.getItem(ACCOUNT_RECOVERY_SOURCE_KEY)).toBe(futureRaw));
    expect(window.localStorage.getItem(ACCOUNT_SAVE_KEY)).toBe(futureRaw);
    expect(screen.getByRole("button", { name: /Начать заново/i })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Настройки/i }));
    expect(await screen.findByRole("button", { name: /Выгрузить исходник/i })).toBeTruthy();
  });

  it("does not overwrite an unsupported save when recovery-source backup storage fails", async () => {
    const futureRaw = JSON.stringify({ schemaVersion: 999, account: { stella: 4321 } });
    window.localStorage.setItem(ACCOUNT_SAVE_KEY, futureRaw);
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === ACCOUNT_RECOVERY_SOURCE_KEY) {
        throw new DOMException("Storage is full", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    });

    render(<App />);

    expect(await screen.findByText(/Автосохранение приостановлено/i)).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(window.localStorage.getItem(ACCOUNT_SAVE_KEY)).toBe(futureRaw);
  });

  it("offers a keyboard bypass to the main game content", () => {
    render(<App />);
    const skipLink = screen.getByRole("link", { name: /К содержанию/i });
    expect(skipLink.getAttribute("href")).toBe("#main-content");
    expect(screen.getByRole("main", { name: /Игровой экран/i }).getAttribute("tabindex")).toBe("-1");
  });
});
