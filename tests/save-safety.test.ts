import { beforeEach, describe, expect, it, vi } from "vitest";
import { campaignNodes, shopProducts, starterDeck } from "../src/data/gameData";
import { actTwoContracts } from "../src/data/actTwo";
import { createInitialAccount } from "../src/game/gacha";
import {
  ACCOUNT_RESET_BACKUP_KEY,
  ACCOUNT_RECOVERY_SOURCE_KEY,
  ACCOUNT_SAVE_KEY,
  CURRENT_SAVE_SCHEMA_VERSION,
  backupAccountBeforeReset,
  clearRecoverySource,
  clearResetBackup,
  exportAccount,
  getLastAccountLoadMetadata,
  importAccount,
  loadAccount,
  loadAccountWithStatus,
  loadResetBackup,
  loadRecoverySource,
  saveAccount
} from "../src/game/save";

describe("save safety", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearRecoverySource();
    window.localStorage.clear();
  });

  it("persists and loads a versioned payload", () => {
    const account = createInitialAccount();
    account.crystals = 777;

    expect(saveAccount(account)).toEqual({ ok: true, schemaVersion: CURRENT_SAVE_SCHEMA_VERSION });
    const persisted = JSON.parse(window.localStorage.getItem(ACCOUNT_SAVE_KEY)!);

    expect(persisted.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(persisted.account.crystals).toBe(777);
    expect(persisted.crystals).toBeUndefined();

    const loaded = loadAccountWithStatus();
    expect(loaded.status).toBe("loaded");
    expect(loaded.account.crystals).toBe(777);
    expect(loaded.recovery).toEqual({
      status: "loaded",
      reason: "none",
      sourceSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      targetSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      repairedFields: []
    });
  });

  it("migrates partial unversioned v1 saves and clamps campaign progress", () => {
    window.localStorage.setItem(
      ACCOUNT_SAVE_KEY,
      JSON.stringify({
        crystals: 912,
        campaignIndex: 99_999,
        completedActTwoContracts: [actTwoContracts[0].id]
      })
    );

    const loaded = loadAccountWithStatus();

    expect(loaded.status).toBe("migrated");
    expect(loaded.recovery.reason).toBe("legacy-version");
    expect(loaded.recovery.sourceSchemaVersion).toBe(1);
    expect(loaded.account.crystals).toBe(912);
    expect(loaded.account.campaignIndex).toBe(campaignNodes.length - 1);
    expect(loaded.account.completedActTwoContracts).toEqual([actTwoContracts[0].id]);
    expect(loaded.account.deck).toEqual(starterDeck);
  });

  it.each([
    ["invalid JSON", "{not-json", "invalid-json"],
    ["null shape", "null", "invalid-shape"],
    ["array shape", "[]", "invalid-shape"],
    ["empty foreign object", "{}", "invalid-shape"],
    ["unrelated foreign object", JSON.stringify({ foo: 1 }), "invalid-shape"],
    ["empty current envelope", JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, account: {} }), "invalid-shape"],
    ["future schema", JSON.stringify({ schemaVersion: 999, account: {} }), "unsupported-version"]
  ])("recovers safely from %s", (_label, raw, reason) => {
    window.localStorage.setItem(ACCOUNT_SAVE_KEY, raw);

    const loaded = loadAccountWithStatus();

    expect(loaded.status).toBe("recovered");
    expect(loaded.recovery.reason).toBe(reason);
    expect(loaded.account).toEqual(createInitialAccount());
    expect(loadAccount()).toEqual(createInitialAccount());
    expect(loadRecoverySource()).toBe(raw);
    expect(window.localStorage.getItem(ACCOUNT_RECOVERY_SOURCE_KEY)).toBe(raw);
  });

  it("keeps an unsupported future save after the recovered profile is written", () => {
    const futureRaw = JSON.stringify({ schemaVersion: 999, account: { crystals: 12345 } });
    window.localStorage.setItem(ACCOUNT_SAVE_KEY, futureRaw);

    expect(loadAccountWithStatus().recovery.reason).toBe("unsupported-version");
    expect(saveAccount(createInitialAccount()).ok).toBe(true);

    expect(window.localStorage.getItem(ACCOUNT_SAVE_KEY)).not.toBe(futureRaw);
    expect(loadRecoverySource()).toBe(futureRaw);
    expect(window.localStorage.getItem(ACCOUNT_RECOVERY_SOURCE_KEY)).toBe(futureRaw);
  });

  it("sanitizes numbers, booleans, arrays, and known entity ids without leaking values to diagnostics", () => {
    const account = createInitialAccount() as unknown as Record<string, unknown>;
    account.stella = -20;
    account.crystals = Number.NaN;
    account.tickets = 2.8;
    account.tutorialCompleted = "yes";
    account.collection = {
      yuna: { copies: -3, level: 500, trust: 2 },
      "private-name": { copies: 1, level: 1, trust: 1 }
    };
    account.completedNodes = [campaignNodes[0].id, "private-node", campaignNodes[0].id];
    account.completedEncounters = ["street_duelist", "private-enemy"];
    account.completedActFourNodes = "not-an-array";
    account.spendLimitUsd = 999;
    account.purchasePreviewHistory = [
      {
        productId: shopProducts[0].id,
        title: "Поддельная цена",
        priceUsd: 999_999,
        at: new Date().toISOString(),
        mode: "preview"
      }
    ];

    window.localStorage.setItem(
      ACCOUNT_SAVE_KEY,
      JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, account })
    );

    const loaded = loadAccountWithStatus();

    expect(loaded.status).toBe("recovered");
    expect(loaded.recovery.reason).toBe("sanitized");
    expect(loaded.account.stella).toBe(0);
    expect(loaded.account.crystals).toBe(createInitialAccount().crystals);
    expect(loaded.account.tickets).toBe(2);
    expect(loaded.account.tutorialCompleted).toBe(false);
    expect(loaded.account.collection).toEqual({ yuna: { copies: 1, level: 10, trust: 2 } });
    expect(loaded.account.completedNodes).toEqual([campaignNodes[0].id]);
    expect(loaded.account.completedEncounters).toEqual(["street_duelist"]);
    expect(loaded.account.completedActFourNodes).toEqual([]);
    expect(loaded.account.spendLimitUsd).toBe(100);
    expect(loaded.account.purchasePreviewHistory[0]).toMatchObject({
      productId: shopProducts[0].id,
      title: shopProducts[0].title,
      priceUsd: shopProducts[0].priceUsd
    });
    expect(JSON.stringify(loaded.recovery)).not.toContain("private-");
    expect(getLastAccountLoadMetadata()).toEqual(loaded.recovery);
  });

  it("enforces deck size and owned-card counts", () => {
    const oversized = createInitialAccount();
    oversized.cardInventory = { quick_slash: 100 };
    oversized.deck = [{ cardId: "quick_slash", count: 100 }];
    window.localStorage.setItem(
      ACCOUNT_SAVE_KEY,
      JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, account: oversized })
    );

    const capped = loadAccountWithStatus();
    expect(capped.account.deck).toEqual([{ cardId: "quick_slash", count: 30 }]);
    expect(capped.account.deck[0].count).toBeLessThanOrEqual(capped.account.cardInventory.quick_slash);

    const undersized = createInitialAccount();
    undersized.cardInventory = { quick_slash: 1, unknown_card: 500 };
    undersized.deck = [{ cardId: "quick_slash", count: 9 }, { cardId: "unknown_card", count: 50 }];
    window.localStorage.setItem(
      ACCOUNT_SAVE_KEY,
      JSON.stringify({ schemaVersion: CURRENT_SAVE_SCHEMA_VERSION, account: undersized })
    );

    const recovered = loadAccountWithStatus();
    const deckSize = recovered.account.deck.reduce((total, entry) => total + entry.count, 0);
    expect(deckSize).toBeGreaterThanOrEqual(15);
    expect(deckSize).toBeLessThanOrEqual(30);
    expect(recovered.account.cardInventory.unknown_card).toBeUndefined();
    for (const entry of recovered.account.deck) {
      expect(entry.count).toBeLessThanOrEqual(recovered.account.cardInventory[entry.cardId]);
    }
  });

  it("returns quota/storage failures instead of throwing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });

    expect(() => saveAccount(createInitialAccount())).not.toThrow();
    expect(saveAccount(createInitialAccount())).toEqual({
      ok: false,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      error: "quota-exceeded"
    });
  });

  it("exports and imports through the same schema without writing storage", () => {
    const account = createInitialAccount();
    account.memorySigils = 42;

    const exported = exportAccount(account);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const imported = importAccount(exported.data);
    expect(imported.status).toBe("loaded");
    expect(imported.account.memorySigils).toBe(42);
    expect(window.localStorage.getItem(ACCOUNT_SAVE_KEY)).toBeNull();
  });

  it("backs up a normalized account before reset without replacing the active save", () => {
    const active = createInitialAccount();
    active.crystals = 111;
    expect(saveAccount(active).ok).toBe(true);

    const beforeReset = createInitialAccount();
    beforeReset.crystals = 222;
    beforeReset.memorySigils = 9;
    expect(backupAccountBeforeReset(beforeReset)).toEqual({
      ok: true,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION
    });

    const persistedBackup = JSON.parse(window.localStorage.getItem(ACCOUNT_RESET_BACKUP_KEY)!);
    expect(persistedBackup.schemaVersion).toBe(CURRENT_SAVE_SCHEMA_VERSION);
    expect(persistedBackup.account.crystals).toBe(222);
    expect(loadResetBackup()?.account).toMatchObject({ crystals: 222, memorySigils: 9 });
    expect(loadAccountWithStatus().account.crystals).toBe(111);
  });

  it("clears the optional reset backup and tolerates cleanup storage errors", () => {
    expect(loadResetBackup()).toBeNull();
    expect(backupAccountBeforeReset(createInitialAccount()).ok).toBe(true);
    expect(loadResetBackup()).not.toBeNull();

    clearResetBackup();
    expect(window.localStorage.getItem(ACCOUNT_RESET_BACKUP_KEY)).toBeNull();
    expect(loadResetBackup()).toBeNull();

    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(() => clearResetBackup()).not.toThrow();
  });

  it("ignores a malformed reset backup without touching the active save", () => {
    const active = createInitialAccount();
    active.stella = 321;
    expect(saveAccount(active).ok).toBe(true);
    window.localStorage.setItem(ACCOUNT_RESET_BACKUP_KEY, "{broken-json");

    expect(loadResetBackup()).toBeNull();
    expect(loadAccountWithStatus().account.stella).toBe(321);
  });
});
