import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { actFourBoss, actFourNodes } from "../src/data/actFour";
import { actThreeBoss, actThreeDives, actThreeRouteEvent } from "../src/data/actThree";
import { actTwoContracts, actTwoMiniBoss, actTwoPrepChoices, actTwoRouteEvents } from "../src/data/actTwo";
import { cards, dailyQuestDefinitions, enemyDefinitions, heroines, operationDefinitions, questDefinitions, seasonPassMilestones, shopProducts } from "../src/data/gameData";
import {
  ACT_THREE_PRESSURE_DAMAGE,
  ACT_THREE_STARTING_SHIELD,
  applyActThreeAfterEndTurn,
  ACT_THREE_BOSS_BREATH_ENERGY,
  ACT_THREE_BOSS_BREATH_FOCUS,
  ACT_THREE_BOSS_SHIELD_BREAK,
  ACT_THREE_BOSS_STARTING_SHIELD,
  ACT_THREE_BOSS_WEAK,
  ACT_THREE_FOCUS_ECHO_DAMAGE,
  ACT_THREE_FOCUS_THRESHOLD,
  ACT_THREE_OXYGEN_SHIELD,
  applyActThreeBossPhaseRules,
  createActThreeBossCombat,
  createActThreeDiveCombat
} from "../src/game/actThreeCombat";
import {
  ACT_FOUR_BOSS_STARTING_BURN,
  ACT_FOUR_BOSS_STARTING_SHIELD,
  ACT_FOUR_METEOR_DAMAGE,
  ACT_FOUR_METEOR_SHIELD,
  ACT_FOUR_STARTING_ENERGY,
  ACT_FOUR_STARTING_SHIELD,
  ACT_FOUR_TAILWIND_BURN,
  ACT_FOUR_TAILWIND_FOCUS,
  applyActFourAfterEndTurn,
  applyActFourBossPhaseRules,
  createActFourBossCombat,
  createActFourCombat
} from "../src/game/actFourCombat";
import {
  applyActTwoAfterEndTurn,
  applyActTwoMiniBossPhaseRules,
  applyActTwoStartOfTurn,
  createActTwoCombat,
  createActTwoMiniBossCombat,
  getActTwoReward,
  summarizeActTwoRouteConsequences
} from "../src/game/actTwoCombat";
import { createCombat, endTurn, getCardCost, playCard } from "../src/game/combat";
import { summarizeCombatMoment } from "../src/game/combatPresentation";
import { analyzeDeck } from "../src/game/deckAnalysis";
import { createInitialAccount, getDisplayedRates, rollMany } from "../src/game/gacha";
import {
  addCardToDeck,
  awardCardToLibrary,
  canClaimDailyLogin,
  canClaimDailyQuest,
  canClaimQuest,
  canClaimSeasonReward,
  canAddCardToDeck,
  canRemoveCardFromDeck,
  canResolveActThreeRouteEvent,
  canStartActFourBoss,
  canStartActFourNode,
  canStartActThreeBoss,
  canStartActThreeDive,
  canStartActTwoContract,
  canStartActTwoMiniBoss,
  claimDailyLogin,
  claimDailyQuest,
  claimQuest,
  claimSeasonReward,
  completeActTwoContract,
  completeActTwoMiniBoss,
  completeActTwoRouteEvent,
  completeActThreeBoss,
  completeActThreeDive,
  completeActFourBoss,
  completeActFourNode,
  completeOperation,
  DECK_MIN_SIZE,
  deckSize,
  dailyQuestProgress,
  enableSeasonPremiumPreview,
  heroUpgradeCost,
  isOperationUnlocked,
  operationMasteryRank,
  operationReadiness,
  operationScore,
  refreshDailyState,
  rosterPower,
  removeCardFromDeck,
  resolveActThreeRouteEvent,
  seasonPassProgress,
  upgradeHero
} from "../src/game/progression";
import { loadAccount } from "../src/game/save";

describe("combat engine", () => {
  it("starts a battle with the first enemy and a five-card hand", () => {
    const battle = createCombat(enemyDefinitions[0].id, undefined, 42);

    expect(battle.enemyHp).toBe(enemyDefinitions[0].hp);
    expect(battle.playerHp).toBe(56);
    expect(battle.energy).toBe(3);
    expect(battle.hand).toHaveLength(5);
  });

  it("plays affordable cards and advances enemy turns", () => {
    let battle = createCombat("street_duelist", [{ cardId: "quick_slash", count: 5 }], 1);
    const firstCard = battle.hand[0];

    battle = playCard(battle, firstCard.instanceId);
    expect(battle.enemyHp).toBeLessThan(32);
    expect(battle.energy).toBe(2);

    battle = endTurn(battle);
    expect(battle.turn).toBe(2);
    expect(battle.playerHp).toBeLessThanOrEqual(56);
  });

  it("summarizes combat result moments from real before/after state", () => {
    const deck = [
      { cardId: "weak_spot", count: 2 },
      { cardId: "spark", count: 2 },
      { cardId: "lunar_cut", count: 2 },
      { cardId: "mist_seal", count: 2 },
      { cardId: "barrier", count: 2 }
    ];
    let battle = createCombat("void_queen", deck, 10);
    const weakSpot = battle.hand.find((card) => card.cardId === "weak_spot")!;
    let next = playCard(battle, weakSpot.instanceId);
    const firstMoment = summarizeCombatMoment(battle, next, weakSpot.instanceId);

    expect(firstMoment?.cardName).toBe("Слабое место");
    expect(firstMoment?.weakAdded).toBe(1);
    expect(firstMoment?.chain).toEqual(["Слабое место"]);

    battle = next;
    const spark = battle.hand.find((card) => card.cardId === "spark")!;
    next = playCard(battle, spark.instanceId);
    const comboMoment = summarizeCombatMoment(battle, next, spark.instanceId, firstMoment?.chain);

    expect(comboMoment?.cardName).toBe("Искра");
    expect(comboMoment?.damage).toBeGreaterThan(0);
    expect(comboMoment?.energyRecovered).toBe(1);
    expect(comboMoment?.comboBonus).toBe(true);
    expect(comboMoment?.chain).toEqual(["Слабое место", "Искра"]);
  });

  it("applies playable Act II contract rules inside combat", () => {
    const account = createInitialAccount();
    const memoryContract = actTwoContracts.find((contract) => contract.rule === "memory-bargain")!;
    const memoryBattle = createActTwoCombat(memoryContract, account);

    expect(memoryBattle.enemyId).toBe(memoryContract.enemyId);
    expect(memoryBattle.playerMaxHp).toBe(48);
    expect(memoryBattle.energy).toBe(4);
    expect(memoryBattle.log.some((line) => line.includes("Контракт памяти"))).toBe(true);

    const timeContract = actTwoContracts.find((contract) => contract.rule === "time-tax")!;
    const beforeTax = createActTwoCombat(timeContract, account);
    const firstCost = getCardCost(beforeTax.hand[0]);
    const taxed = applyActTwoStartOfTurn(timeContract, { ...beforeTax, turn: 3 });

    expect(getCardCost(taxed.hand[0])).toBe(firstCost + 1);
    expect(taxed.log.some((line) => line.includes("Контракт времени"))).toBe(true);

    const speedContract = actTwoContracts.find((contract) => contract.rule === "speed-shield")!;
    const speedBattle = createActTwoCombat(speedContract, account);
    const afterEnemyTurn = applyActTwoAfterEndTurn(speedContract, speedBattle, endTurn(speedBattle));

    expect(afterEnemyTurn.phase).toBe("player");
    expect(afterEnemyTurn.enemyShield).toBeGreaterThanOrEqual(4);
    expect(afterEnemyTurn.log.some((line) => line.includes("Контракт скорости"))).toBe(true);
  });

  it("keeps Act II prep choices unique and gameplay-relevant", () => {
    expect(actTwoPrepChoices.map((choice) => choice.id)).toEqual(["safe-route", "express-route", "memory-wager"]);

    for (const choice of actTwoPrepChoices) {
      expect(choice.title.length, `${choice.id} title`).toBeGreaterThan(4);
      expect(choice.intent.length, `${choice.id} intent`).toBeGreaterThan(6);
      expect(choice.description.length, `${choice.id} description`).toBeGreaterThan(40);
      expect(choice.combatPreview.length, `${choice.id} combat preview`).toBeGreaterThan(12);
      expect(choice.rewardPreview.length, `${choice.id} reward preview`).toBeGreaterThan(12);
    }
  });

  it("applies Act II prep choice deltas to combat starts", () => {
    const account = createInitialAccount();
    const contract = actTwoContracts.find((entry) => entry.rule === "time-tax")!;
    const base = createActTwoCombat(contract, account);
    const safe = createActTwoCombat(contract, account, actTwoPrepChoices.find((choice) => choice.id === "safe-route")!);
    const express = createActTwoCombat(contract, account, actTwoPrepChoices.find((choice) => choice.id === "express-route")!);
    const memory = createActTwoCombat(contract, account, actTwoPrepChoices.find((choice) => choice.id === "memory-wager")!);

    expect(safe.playerMaxHp).toBe(base.playerMaxHp + 4);
    expect(safe.playerHp).toBe(base.playerHp + 4);
    expect(safe.shield).toBeGreaterThanOrEqual(8);

    expect(express.maxEnergy).toBe(base.maxEnergy + 1);
    expect(express.energy).toBe(base.energy + 1);
    expect(express.enemyShield).toBeGreaterThanOrEqual(6);

    expect(memory.playerMaxHp).toBe(base.playerMaxHp - 6);
    expect(memory.playerHp).toBe(base.playerHp - 6);
    expect(memory.maxEnergy).toBe(base.maxEnergy + 1);
    expect(memory.energy).toBe(base.energy + 1);
  });

  it("computes Act II prep reward deltas without mutating base rewards", () => {
    const contract = actTwoContracts[0];
    const baseReward = { ...contract.reward };
    const safeReward = getActTwoReward(contract, actTwoPrepChoices.find((choice) => choice.id === "safe-route")!);
    const expressReward = getActTwoReward(contract, actTwoPrepChoices.find((choice) => choice.id === "express-route")!);
    const memoryReward = getActTwoReward(contract, actTwoPrepChoices.find((choice) => choice.id === "memory-wager")!);

    expect(safeReward).toEqual(contract.reward);
    expect(expressReward.crystals).toBe(Math.round(contract.reward.crystals! * 1.2));
    expect(expressReward.exp).toBe(Math.round(contract.reward.exp! * 1.2));
    expect(memoryReward.memorySigils).toBe((contract.reward.memorySigils ?? 0) + 10);
    expect(contract.reward).toEqual(baseReward);
  });
});

describe("gacha engine", () => {
  it("guarantees UR on hard pity", () => {
    const account = createInitialAccount();
    account.pity = 89;

    const result = rollMany(account, 1, () => 0.99);

    expect(result.results).toHaveLength(1);
    expect(result.results[0].rarity).toBe("UR");
    expect(result.account.pity).toBe(0);
  });

  it("uses tickets before crystals", () => {
    const account = createInitialAccount();
    const result = rollMany(account, 2, () => 0.99);

    expect(result.account.tickets).toBe(account.tickets - 2);
    expect(result.account.crystals).toBe(account.crystals);
  });

  it("forces at least SR in a ten-pull streak", () => {
    const account = createInitialAccount();
    account.tickets = 10;
    account.crystals = 0;

    const result = rollMany(account, 10, () => 0.99);

    expect(result.results).toHaveLength(10);
    expect(result.results.some((pull) => ["SR", "SSR", "UR"].includes(pull.rarity))).toBe(true);
    expect(result.results[9].rarity).toBe("SR");
    expect(result.account.tenCounter).toBe(0);
  });

  it("converts duplicate heroines into copies and memory sigils", () => {
    const account = createInitialAccount();
    const randomValues = [0.2, 0.8];
    const result = rollMany(account, 1, () => randomValues.shift() ?? 0.4);

    expect(result.results[0]).toMatchObject({
      heroineId: "yuna",
      rarity: "SR",
      isDuplicate: true,
      memorySigils: 15
    });
    expect(result.account.collection.yuna.copies).toBe(account.collection.yuna.copies + 1);
    expect(result.account.memorySigils).toBe(account.memorySigils + 15);
  });

  it("records recent pull history and caps it at 50 entries", () => {
    const account = createInitialAccount();
    account.tickets = 55;
    account.crystals = 0;

    const result = rollMany(account, 55, () => 0.99);

    expect(result.results).toHaveLength(55);
    expect(result.account.pullHistory).toHaveLength(50);
    expect(result.account.stats.summons).toBe(55);
  });
});

describe("deck analysis", () => {
  it("identifies weakness burst decks and actionable warnings", () => {
    const analysis = analyzeDeck([
      { cardId: "weak_spot", count: 2 },
      { cardId: "lunar_cut", count: 2 },
      { cardId: "spark", count: 2 },
      { cardId: "barrier", count: 1 }
    ]);

    expect(analysis.title).toBe("Цепь слабости готова");
    expect(analysis.comboSteps).toContain("Лунный Разрез");
    expect(analysis.metrics.find((metric) => metric.label === "Слабость")?.status).toBe("good");
    expect(analysis.warnings.some((warning) => warning.includes("Колода ниже минимума"))).toBe(true);
  });
});

describe("card art assets", () => {
  it("keeps signature card art files present and sized for card surfaces", async () => {
    const signatureCards = cards.filter((card) => card.art);

    expect(signatureCards).toHaveLength(12);

    for (const card of signatureCards) {
      const assetPath = path.resolve(process.cwd(), "public", card.art!);
      expect(existsSync(assetPath), `${card.id} art exists`).toBe(true);

      const metadata = await sharp(assetPath).metadata();
      expect(metadata.width, `${card.id} art width`).toBe(768);
      expect(metadata.height, `${card.id} art height`).toBe(1024);
    }
  });

  it("keeps the Act III enemy portraits present for live combat", async () => {
    for (const enemyId of ["abyss_scribe", "oxygen_warden", "echo_reef_siren", "drowned_star_heart"]) {
      const assetPath = path.resolve(process.cwd(), "public", "assets", "enemies", `${enemyId}.png`);

      expect(existsSync(assetPath), `${enemyId} enemy art exists`).toBe(true);

      const metadata = await sharp(assetPath).metadata();
      expect(metadata.width).toBe(768);
      expect(metadata.height).toBe(1024);
    }
  });

  it("keeps the Act IV enemy portraits and Comet Edge background present for live combat", async () => {
    for (const enemyId of ["comet_cartographer", "perihelion_dancer", "comet_sister_finale"]) {
      const assetPath = path.resolve(process.cwd(), "public", "assets", "enemies", `${enemyId}.png`);

      expect(existsSync(assetPath), `${enemyId} enemy art exists`).toBe(true);

      const metadata = await sharp(assetPath).metadata();
      expect(metadata.width).toBe(768);
      expect(metadata.height).toBe(1024);
    }

    const backgroundPath = path.resolve(process.cwd(), "public", "assets", "generated", "starlit-covenant-comet-edge-codex.png");
    expect(existsSync(backgroundPath), "Comet Edge background exists").toBe(true);

    const metadata = await sharp(backgroundPath).metadata();
    expect(metadata.width).toBe(1920);
    expect(metadata.height).toBe(1080);
  });

  it("keeps the summon chamber background present and wide", async () => {
    const assetPath = path.resolve(process.cwd(), "public", "assets", "generated", "starlit-covenant-summon-chamber-codex.png");

    expect(existsSync(assetPath), "summon chamber background exists").toBe(true);

    const metadata = await sharp(assetPath).metadata();
    expect(metadata.width).toBe(1920);
    expect(metadata.height).toBe(1080);
  });
});

describe("progression engine", () => {
  it("creates accounts with accessibility and audio defaults", () => {
    const account = createInitialAccount();

    expect(account.tutorialStep).toBe(0);
    expect(account.tutorialCompleted).toBe(false);
    expect(account.settings.language).toBe("ru");
    expect(account.settings.reducedMotion).toBe(false);
    expect(account.settings.highContrast).toBe(false);
    expect(account.settings.musicVolume).toBeGreaterThan(0);
    expect(account.settings.sfxVolume).toBeGreaterThan(0);
    expect(account.daily.loginClaimed).toBe(false);
    expect(account.daily.streak).toBe(0);
  });

  it("starts with a card library matching the starter deck", () => {
    const account = createInitialAccount();

    expect(account.cardInventory.quick_slash).toBe(4);
    expect(account.cardInventory.guard_stance).toBe(4);
    expect(deckSize(account.deck)).toBe(20);
    expect(canAddCardToDeck(account, "quick_slash")).toBe(false);
    expect(canAddCardToDeck(account, "thunder_sting")).toBe(false);
  });

  it("allows deck edits only within owned copies and deck size limits", () => {
    const account = createInitialAccount();

    const trimmed = removeCardFromDeck(account, "quick_slash");
    expect(deckSize(trimmed.deck)).toBe(19);
    expect(trimmed.cardInventory.quick_slash).toBe(4);
    expect(canAddCardToDeck(trimmed, "quick_slash")).toBe(true);

    const restored = addCardToDeck(trimmed, "quick_slash");
    expect(deckSize(restored.deck)).toBe(20);
    expect(canAddCardToDeck(restored, "quick_slash")).toBe(false);

    const minimumDeck = {
      ...account,
      cardInventory: { quick_slash: DECK_MIN_SIZE },
      deck: [{ cardId: "quick_slash", count: DECK_MIN_SIZE }]
    };
    expect(canRemoveCardFromDeck(minimumDeck, "quick_slash")).toBe(false);
    expect(removeCardFromDeck(minimumDeck, "quick_slash")).toBe(minimumDeck);
  });

  it("adds rewarded cards to the library and auto-slots them while there is room", () => {
    const account = createInitialAccount();
    const rewarded = awardCardToLibrary(account, "thunder_sting", true);

    expect(rewarded.cardInventory.thunder_sting).toBe(1);
    expect(rewarded.deck.find((entry) => entry.cardId === "thunder_sting")?.count).toBe(1);
    expect(deckSize(rewarded.deck)).toBe(21);
  });

  it("claims daily login once and carries the streak into the next day", () => {
    const account = refreshDailyState(createInitialAccount(), new Date("2026-06-17T12:00:00"));

    expect(canClaimDailyLogin(account, new Date("2026-06-17T12:00:00"))).toBe(true);
    const claimed = claimDailyLogin(account, new Date("2026-06-17T12:00:00"));
    expect(claimed.daily.loginClaimed).toBe(true);
    expect(claimed.daily.streak).toBe(1);
    expect(claimed.stella).toBeGreaterThan(account.stella);
    expect(canClaimDailyLogin(claimed, new Date("2026-06-17T18:00:00"))).toBe(false);

    const nextDay = refreshDailyState(claimed, new Date("2026-06-18T09:00:00"));
    expect(nextDay.daily.loginClaimed).toBe(false);
    expect(nextDay.daily.streak).toBe(1);
    expect(canClaimDailyLogin(nextDay, new Date("2026-06-18T09:00:00"))).toBe(true);
  });

  it("tracks daily quest progress from the daily baseline and resets it on a new day", () => {
    const quest = dailyQuestDefinitions.find((entry) => entry.id === "daily_card_flow")!;
    const account = refreshDailyState(createInitialAccount(), new Date("2026-06-17T08:00:00"));
    const progressed = {
      ...account,
      stats: {
        ...account.stats,
        cardsPlayed: account.stats.cardsPlayed + quest.target
      }
    };

    expect(dailyQuestProgress(progressed, quest, new Date("2026-06-17T09:00:00"))).toBe(quest.target);
    expect(canClaimDailyQuest(progressed, quest, new Date("2026-06-17T09:00:00"))).toBe(true);

    const claimed = claimDailyQuest(progressed, quest, new Date("2026-06-17T09:00:00"));
    expect(claimed.daily.claimedQuestIds).toContain(quest.id);
    expect(claimed.crystals).toBeGreaterThan(progressed.crystals);
    expect(canClaimDailyQuest(claimed, quest, new Date("2026-06-17T10:00:00"))).toBe(false);

    const nextDay = refreshDailyState(claimed, new Date("2026-06-18T08:00:00"));
    expect(nextDay.daily.claimedQuestIds).toEqual([]);
    expect(dailyQuestProgress(nextDay, quest, new Date("2026-06-18T08:00:00"))).toBe(0);
  });

  it("claims completed quests once and grants rewards", () => {
    const account = createInitialAccount();
    account.stats.battlesWon = 1;
    const quest = questDefinitions.find((entry) => entry.id === "q_first_rift")!;

    expect(canClaimQuest(account, quest)).toBe(true);
    const claimed = claimQuest(account, quest);

    expect(claimed.claimedQuestIds).toContain(quest.id);
    expect(claimed.stella).toBeGreaterThan(account.stella);
    expect(canClaimQuest(claimed, quest)).toBe(false);
  });

  it("completes every Act II contract once and grants exact rewards", () => {
    let account = createInitialAccount();

    for (const contract of actTwoContracts) {
      const before = account;
      const completed = completeActTwoContract(before, contract);

      expect(completed.completedActTwoContracts).toContain(contract.id);
      expect(completed.stella, `${contract.id} stella`).toBe(before.stella + contract.reward.stella);
      expect(completed.crystals, `${contract.id} crystals`).toBe(before.crystals + (contract.reward.crystals ?? 0));
      expect(completed.tickets, `${contract.id} tickets`).toBe(before.tickets + (contract.reward.tickets ?? 0));
      expect(completed.memorySigils, `${contract.id} sigils`).toBe(before.memorySigils + (contract.reward.memorySigils ?? 0));
      expect(completed.accountLevel, `${contract.id} level`).toBeGreaterThanOrEqual(before.accountLevel);
      expect(
        completed.accountLevel > before.accountLevel || completed.accountExp >= before.accountExp + (contract.reward.exp ?? 0),
        `${contract.id} account experience advanced`
      ).toBe(true);
      expect(completed.stats.eventsResolved).toBe(before.stats.eventsResolved + 1);

      const repeated = completeActTwoContract(completed, contract);
      expect(repeated.stella).toBe(completed.stella);
      expect(repeated.completedActTwoContracts.filter((id) => id === contract.id)).toHaveLength(1);
      account = completed;
    }

    expect(account.completedActTwoContracts).toHaveLength(actTwoContracts.length);
  });

  it("lets Act II contract rewards add a chosen card to the library", () => {
    const account = createInitialAccount();
    const contract = actTwoContracts[0];
    const completed = completeActTwoContract(account, contract, "thunder_sting");

    expect(completed.cardInventory.thunder_sting).toBe(1);
    expect(completed.deck.find((entry) => entry.cardId === "thunder_sting")?.count).toBe(1);
    expect(completed.stats.cardsAdded).toBe(account.stats.cardsAdded + 1);
    expect(completed.completedActTwoContracts).toContain(contract.id);
  });

  it("completes Act II contracts with modified prep rewards", () => {
    const account = createInitialAccount();
    const contract = actTwoContracts[0];
    const reward = getActTwoReward(contract, actTwoPrepChoices.find((choice) => choice.id === "memory-wager")!);
    const completed = completeActTwoContract(account, contract, undefined, reward);

    expect(completed.memorySigils).toBe(account.memorySigils + reward.memorySigils!);
    expect(completed.memorySigils).toBe(account.memorySigils + contract.reward.memorySigils! + 10);
  });

  it("records Act II prep choices into a persistent route ledger exactly once", () => {
    let account = createInitialAccount();

    for (let index = 0; index < actTwoContracts.length; index += 1) {
      const contract = actTwoContracts[index];
      const prep = actTwoPrepChoices[index];
      account = completeActTwoContract(account, contract, undefined, getActTwoReward(contract, prep), prep);
    }

    expect(account.actTwoPrepLedger).toHaveLength(actTwoContracts.length);
    expect(account.actTwoPrepLedger.map((entry) => entry.prepChoiceId)).toEqual(["safe-route", "express-route", "memory-wager"]);
    expect(account.actTwoPrepLedger.map((entry) => entry.consequenceId)).toEqual(["safety-seal", "express-heat", "memory-debt"]);

    const repeated = completeActTwoContract(account, actTwoContracts[0], undefined, getActTwoReward(actTwoContracts[0], actTwoPrepChoices[0]), actTwoPrepChoices[0]);
    expect(repeated.actTwoPrepLedger).toHaveLength(actTwoContracts.length);
    expect(repeated.actTwoPrepLedger.filter((entry) => entry.contractId === actTwoContracts[0].id)).toHaveLength(1);
  });

  it("summarizes route-long Act II consequences deterministically", () => {
    const ledger = actTwoContracts.map((contract, index) => ({
      contractId: contract.id,
      prepChoiceId: actTwoPrepChoices[index].id,
      consequenceId: actTwoPrepChoices[index].consequence.id,
      title: actTwoPrepChoices[index].title
    }));

    const summary = summarizeActTwoRouteConsequences(ledger);

    expect(summary.map((entry) => entry.consequenceId)).toEqual(["safety-seal", "express-heat", "memory-debt"]);
    expect(summary.every((entry) => entry.count === 1)).toBe(true);
    expect(summary.find((entry) => entry.consequenceId === "express-heat")?.text).toContain("Арбитру");
  });

  it("defines route events between Act II stations and before the Arbiter", () => {
    const contractIds = new Set(actTwoContracts.map((contract) => contract.id));
    const eventIds = new Set(actTwoRouteEvents.map((event) => event.id));
    const choiceIds = new Set(actTwoRouteEvents.flatMap((event) => event.choices.map((choice) => choice.id)));

    expect(actTwoRouteEvents).toHaveLength(3);
    expect(eventIds.size).toBe(actTwoRouteEvents.length);
    expect(choiceIds.size).toBe(actTwoRouteEvents.flatMap((event) => event.choices).length);
    for (const event of actTwoRouteEvents) {
      expect(contractIds.has(event.afterContractId), `${event.id} after contract exists`).toBe(true);
      expect(contractIds.has(event.targetId) || event.targetId === actTwoMiniBoss.id, `${event.id} target exists`).toBe(true);
      expect(event.line.length, `${event.id} line`).toBeGreaterThan(80);
      expect(event.stakes.length, `${event.id} stakes`).toBeGreaterThan(70);
      expect(event.choices).toHaveLength(2);
      for (const choice of event.choices) {
        expect(choice.effectPreview.length, `${choice.id} preview`).toBeGreaterThan(20);
        expect(choice.reward.stella, `${choice.id} reward`).toBeGreaterThan(0);
      }
    }
  });

  it("locks the next Act II contract until its route event is resolved once", () => {
    let account = createInitialAccount();

    expect(canStartActTwoContract(account, actTwoContracts[0], actTwoRouteEvents)).toBe(true);
    account = completeActTwoContract(account, actTwoContracts[0], undefined, getActTwoReward(actTwoContracts[0], actTwoPrepChoices[0]), actTwoPrepChoices[0]);
    expect(canStartActTwoContract(account, actTwoContracts[1], actTwoRouteEvents)).toBe(false);

    const event = actTwoRouteEvents[0];
    const choice = event.choices[0];
    const beforeStella = account.stella;
    account = completeActTwoRouteEvent(account, event, choice);

    expect(account.stella).toBe(beforeStella + choice.reward.stella);
    expect(account.actTwoRouteEventLedger).toHaveLength(1);
    expect(account.actTwoRouteEventLedger[0]).toMatchObject({
      eventId: event.id,
      choiceId: choice.id,
      effectId: choice.effectId,
      targetId: event.targetId
    });
    expect(canStartActTwoContract(account, actTwoContracts[1], actTwoRouteEvents)).toBe(true);

    const repeated = completeActTwoRouteEvent(account, event, choice);
    expect(repeated.stella).toBe(account.stella);
    expect(repeated.actTwoRouteEventLedger).toHaveLength(1);
  });

  it("locks the Act II mini-boss until all contracts and prep ledger entries are complete", () => {
    let account = createInitialAccount();
    expect(canStartActTwoMiniBoss(account, actTwoMiniBoss)).toBe(false);

    account = completeActTwoContract(account, actTwoContracts[0], undefined, getActTwoReward(actTwoContracts[0], actTwoPrepChoices[0]), actTwoPrepChoices[0]);
    account = completeActTwoContract(account, actTwoContracts[1], undefined, getActTwoReward(actTwoContracts[1], actTwoPrepChoices[1]), actTwoPrepChoices[1]);
    expect(canStartActTwoMiniBoss(account, actTwoMiniBoss)).toBe(false);

    account = completeActTwoContract(account, actTwoContracts[2], undefined, getActTwoReward(actTwoContracts[2], actTwoPrepChoices[2]), actTwoPrepChoices[2]);
    expect(canStartActTwoMiniBoss(account, actTwoMiniBoss)).toBe(true);
  });

  it("requires route events for the strict Act II mini-boss unlock", () => {
    let account = createInitialAccount();
    for (let index = 0; index < actTwoContracts.length; index += 1) {
      account = completeActTwoContract(
        account,
        actTwoContracts[index],
        undefined,
        getActTwoReward(actTwoContracts[index], actTwoPrepChoices[index]),
        actTwoPrepChoices[index]
      );
      const event = actTwoRouteEvents.find((candidate) => candidate.afterContractId === actTwoContracts[index].id);
      if (event && index < actTwoContracts.length - 1) {
        account = completeActTwoRouteEvent(account, event, event.choices[0]);
      }
    }

    expect(account.actTwoRouteEventLedger).toHaveLength(2);
    expect(canStartActTwoMiniBoss(account, actTwoMiniBoss, actTwoRouteEvents.length)).toBe(false);

    const finalEvent = actTwoRouteEvents[2];
    account = completeActTwoRouteEvent(account, finalEvent, finalEvent.choices[1]);
    expect(account.actTwoRouteEventLedger).toHaveLength(3);
    expect(canStartActTwoMiniBoss(account, actTwoMiniBoss, actTwoRouteEvents.length)).toBe(true);
  });

  it("applies the full route ledger to the Act II mini-boss combat start", () => {
    let account = createInitialAccount();
    for (let index = 0; index < actTwoContracts.length; index += 1) {
      account = completeActTwoContract(
        account,
        actTwoContracts[index],
        undefined,
        getActTwoReward(actTwoContracts[index], actTwoPrepChoices[index]),
        actTwoPrepChoices[index]
      );
    }

    const battle = createActTwoMiniBossCombat(actTwoMiniBoss, account);

    expect(battle.enemyId).toBe("sky_railway_arbiter");
    expect(battle.playerMaxHp).toBe(58);
    expect(battle.playerHp).toBe(58);
    expect(battle.maxEnergy).toBe(5);
    expect(battle.energy).toBe(5);
    expect(battle.shield).toBeGreaterThanOrEqual(6);
    expect(battle.enemyShield).toBeGreaterThanOrEqual(8);
    expect(battle.playerFocus).toBeGreaterThanOrEqual(1);
    expect(battle.log.some((line) => line.includes("ledger"))).toBe(true);
  });

  it("applies route event choices to the next contract and Arbiter starts", () => {
    let account = createInitialAccount();
    account = completeActTwoContract(account, actTwoContracts[0], undefined, getActTwoReward(actTwoContracts[0], actTwoPrepChoices[0]), actTwoPrepChoices[0]);
    account = completeActTwoRouteEvent(account, actTwoRouteEvents[0], actTwoRouteEvents[0].choices[0]);
    const ticketHunter = createActTwoCombat(actTwoContracts[1], account, actTwoPrepChoices[1]);
    expect(ticketHunter.shield).toBeGreaterThanOrEqual(7);

    account = completeActTwoContract(account, actTwoContracts[1], undefined, getActTwoReward(actTwoContracts[1], actTwoPrepChoices[1]), actTwoPrepChoices[1]);
    account = completeActTwoRouteEvent(account, actTwoRouteEvents[1], actTwoRouteEvents[1].choices[0]);
    const conductor = createActTwoCombat(actTwoContracts[2], account, actTwoPrepChoices[2]);
    expect(conductor.enemyWeak).toBeGreaterThanOrEqual(1);

    account = completeActTwoContract(account, actTwoContracts[2], undefined, getActTwoReward(actTwoContracts[2], actTwoPrepChoices[2]), actTwoPrepChoices[2]);
    account = completeActTwoRouteEvent(account, actTwoRouteEvents[2], actTwoRouteEvents[2].choices[1]);
    const arbiter = createActTwoMiniBossCombat(actTwoMiniBoss, account);
    expect(arbiter.bossPhaseId).toBe("opening");
    expect(arbiter.bossPhaseTriggeredIds).toContain("opening");
    expect(arbiter.maxEnergy).toBeGreaterThanOrEqual(6);
    expect(arbiter.energy).toBeGreaterThanOrEqual(6);
    expect(arbiter.enemyShield).toBeGreaterThanOrEqual(14);
    expect(arbiter.playerFocus).toBeGreaterThanOrEqual(2);
  });

  it("applies Act II Arbiter phase rules once at HP thresholds", () => {
    const account = createInitialAccount();
    const battle = createActTwoMiniBossCombat(actTwoMiniBoss, account);
    const verdictInput = { ...battle, enemyHp: 45 };
    const verdict = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, battle, verdictInput);

    expect(verdict.bossPhaseId).toBe("verdict");
    expect(verdict.bossPhaseTriggeredIds).toEqual(["opening", "verdict"]);
    expect(verdict.enemyShield).toBe(battle.enemyShield + 5);
    expect(verdict.nextTurnEnergyPenalty).toBe(1);

    const repeated = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, verdict, { ...verdict, enemyHp: 44 });
    expect(repeated.enemyShield).toBe(verdict.enemyShield);
    expect(repeated.bossPhaseTriggeredIds).toEqual(["opening", "verdict"]);

    const derailment = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, repeated, { ...repeated, enemyHp: 20 });
    expect(derailment.bossPhaseId).toBe("derailment");
    expect(derailment.bossPhaseTriggeredIds).toEqual(["opening", "verdict", "derailment"]);
    expect(derailment.enemyShield).toBe(repeated.enemyShield + 7);
  });

  it("completes the Act II mini-boss once and grants its finale reward", () => {
    let account = createInitialAccount();
    for (let index = 0; index < actTwoContracts.length; index += 1) {
      account = completeActTwoContract(
        account,
        actTwoContracts[index],
        undefined,
        getActTwoReward(actTwoContracts[index], actTwoPrepChoices[index]),
        actTwoPrepChoices[index]
      );
    }

    const completed = completeActTwoMiniBoss(account, actTwoMiniBoss, "thunder_sting");

    expect(completed.actTwoMiniBossDefeated).toBe(true);
    expect(completed.stella).toBe(account.stella + actTwoMiniBoss.reward.stella);
    expect(completed.tickets).toBe(account.tickets + actTwoMiniBoss.reward.tickets!);
    expect(completed.stats.bossesDefeated).toBe(account.stats.bossesDefeated + 1);
    expect(completed.cardInventory.thunder_sting).toBe(1);

    const repeated = completeActTwoMiniBoss(completed, actTwoMiniBoss, "thunder_sting");
    expect(repeated.stella).toBe(completed.stella);
    expect(repeated.cardInventory.thunder_sting).toBe(1);
  });

  it("keeps Act III as a three-dive mini-location with story, enemies, heroines, rules, and rewards", () => {
    const enemyIds = new Set(enemyDefinitions.map((enemy) => enemy.id));
    const heroineIds = new Set(heroines.map((heroine) => heroine.id));
    const rules = new Set(actThreeDives.map((dive) => dive.rule));
    const enemies = new Set(actThreeDives.map((dive) => dive.enemyId));

    expect(actThreeDives).toHaveLength(3);
    expect([...rules]).toEqual(["pressure-tide", "oxygen-debt", "focus-echo"]);
    expect(enemies.size).toBe(3);
    expect(actThreeDives[1].requiredDiveId).toBe(actThreeDives[0].id);
    expect(actThreeDives[2].requiredDiveId).toBe(actThreeDives[1].id);

    for (const dive of actThreeDives) {
      expect(dive.district).toBe("Подводный архив");
      expect(dive.enemyId).not.toBe(actTwoMiniBoss.enemyId);
      expect(enemyIds.has(dive.enemyId)).toBe(true);
      expect(heroineIds.has(dive.heroineId)).toBe(true);
      expect(dive.briefing.line.length).toBeGreaterThan(90);
      expect(dive.aftermath.stakes.length).toBeGreaterThan(90);
      expect(dive.combatRule.effect.length).toBeGreaterThan(40);
      expect(dive.reward.cardChoice).toBe(true);
    }
  });

  it("locks Act III before the Act II mini-boss and routes later dives behind previous clears", () => {
    const [firstDive, secondDive, thirdDive] = actThreeDives;
    const account = createInitialAccount();

    expect(canStartActThreeDive(account, firstDive)).toBe(false);

    const afterArbiter = completeActTwoMiniBoss(account, actTwoMiniBoss);
    expect(canStartActThreeDive(afterArbiter, firstDive)).toBe(true);
    expect(canStartActThreeDive(afterArbiter, secondDive)).toBe(false);
    expect(canStartActThreeDive(afterArbiter, thirdDive)).toBe(false);

    const afterFirstDive = completeActThreeDive(afterArbiter, firstDive);
    expect(canStartActThreeDive(afterFirstDive, firstDive)).toBe(false);
    expect(canStartActThreeDive(afterFirstDive, secondDive)).toBe(true);
    expect(canStartActThreeDive(afterFirstDive, thirdDive)).toBe(false);

    const afterSecondDive = completeActThreeDive(afterFirstDive, secondDive);
    expect(canStartActThreeDive(afterSecondDive, thirdDive)).toBe(true);
  });

  it("creates Act III live combat with pressure-tide starting resources", () => {
    const dive = actThreeDives[0];
    const account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);
    const battle = createActThreeDiveCombat(dive, account);

    expect(battle.enemyId).toBe("abyss_scribe");
    expect(battle.enemyId).not.toBe("sky_railway_arbiter");
    expect(battle.maxEnergy).toBe(4);
    expect(battle.energy).toBe(4);
    expect(battle.shield).toBe(ACT_THREE_STARTING_SHIELD);
    expect(battle.hand.length).toBeGreaterThan(0);
    expect(battle.log.join(" ")).toContain(dive.combatRule.title);
  });

  it("applies Act III pressure as a numeric HP delta only when the previous turn had no shield", () => {
    const dive = actThreeDives[0];
    const battle = createActThreeDiveCombat(dive, completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss));
    const nextTurn = { ...battle, playerHp: 40, shield: 0, phase: "player" as const };

    const punished = applyActThreeAfterEndTurn(dive, { ...battle, shield: 0 }, nextTurn);
    expect(punished.playerHp).toBe(40 - ACT_THREE_PRESSURE_DAMAGE);
    expect(punished.log.join(" ")).toContain("ход без щита");

    const held = applyActThreeAfterEndTurn(dive, { ...battle, shield: 2 }, nextTurn);
    expect(held.playerHp).toBe(40);
    expect(held.log.join(" ")).toContain("щит удержал");
  });

  it("applies Act III oxygen debt as numeric enemy shield or player focus delta", () => {
    const dive = actThreeDives.find((entry) => entry.rule === "oxygen-debt")!;
    const battle = createActThreeDiveCombat(dive, completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss));
    const nextTurn = { ...battle, enemyShield: 2, playerFocus: 0, phase: "player" as const };

    const punished = applyActThreeAfterEndTurn(dive, { ...battle, energy: 1 }, nextTurn);
    expect(punished.enemyShield).toBe(2 + ACT_THREE_OXYGEN_SHIELD);
    expect(punished.log.join(" ")).toContain("Кислородный долг");

    const focused = applyActThreeAfterEndTurn(dive, { ...battle, energy: 0 }, nextTurn);
    expect(focused.playerFocus).toBe(1);
    expect(focused.enemyShield).toBe(2);
  });

  it("applies Act III focus echo as numeric enemy HP or energy delta", () => {
    const dive = actThreeDives.find((entry) => entry.rule === "focus-echo")!;
    const battle = createActThreeDiveCombat(dive, completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss));
    const nextTurn = { ...battle, enemyHp: 30, energy: 4, phase: "player" as const };

    const echoed = applyActThreeAfterEndTurn(dive, { ...battle, playerFocus: ACT_THREE_FOCUS_THRESHOLD }, nextTurn);
    expect(echoed.enemyHp).toBe(30 - ACT_THREE_FOCUS_ECHO_DAMAGE);
    expect(echoed.log.join(" ")).toContain("Эхо Фокуса");

    const starved = applyActThreeAfterEndTurn(dive, { ...battle, playerFocus: 0 }, nextTurn);
    expect(starved.energy).toBe(4);
    expect(starved.nextTurnEnergyPenalty).toBe(1);
  });

  it("completes the first Act III dive once and persists its reward ledger", () => {
    const dive = actThreeDives[0];
    const account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);
    const completed = completeActThreeDive(account, dive, "golden_barrier");

    expect(completed.completedActThreeDives).toEqual([dive.id]);
    expect(completed.stella).toBe(account.stella + dive.reward.stella);
    expect(completed.memorySigils).toBe(account.memorySigils + dive.reward.memorySigils!);
    expect(completed.cardInventory.golden_barrier).toBe(1);
    expect(completed.stats.battlesWon).toBe(account.stats.battlesWon + 1);

    const repeated = completeActThreeDive(completed, dive, "golden_barrier");
    expect(repeated.completedActThreeDives).toEqual([dive.id]);
    expect(repeated.stella).toBe(completed.stella);
    expect(repeated.cardInventory.golden_barrier).toBe(1);
  });

  it("defines the Act III route event and final boss as a playable chapter finale", () => {
    expect(actThreeRouteEvent.requiredDiveIds).toEqual(actThreeDives.map((dive) => dive.id));
    expect(actThreeRouteEvent.choices.map((choice) => choice.effectId)).toEqual(["boss-weak", "player-breath", "boss-shield-break"]);
    expect(actThreeRouteEvent.line.length).toBeGreaterThan(100);
    expect(actThreeRouteEvent.stakes.length).toBeGreaterThan(100);

    expect(actThreeBoss.requiredRouteEventId).toBe(actThreeRouteEvent.id);
    expect(actThreeBoss.requiredDiveIds).toEqual(actThreeRouteEvent.requiredDiveIds);
    expect(actThreeBoss.enemyId).toBe("drowned_star_heart");
    expect(actThreeBoss.phaseRules.map((rule) => rule.id)).toEqual(["descent", "heart", "breach"]);
    expect(actThreeBoss.reward.cardChoice).toBe(true);
    expect(actThreeBoss.aftermath.stakes.length).toBeGreaterThan(100);
  });

  it("locks the Act III route event and final boss until the full dive route is resolved", () => {
    let account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);

    expect(canResolveActThreeRouteEvent(account, actThreeRouteEvent)).toBe(false);
    expect(canStartActThreeBoss(account, actThreeBoss)).toBe(false);

    for (const dive of actThreeDives) {
      account = completeActThreeDive(account, dive);
    }

    expect(canResolveActThreeRouteEvent(account, actThreeRouteEvent)).toBe(true);
    expect(canStartActThreeBoss(account, actThreeBoss)).toBe(false);

    const choice = actThreeRouteEvent.choices[0];
    const beforeStella = account.stella;
    account = resolveActThreeRouteEvent(account, actThreeRouteEvent, choice);

    expect(account.stella).toBe(beforeStella + choice.reward.stella);
    expect(account.actThreeRouteEventLedger).toEqual([
      {
        eventId: actThreeRouteEvent.id,
        choiceId: choice.id,
        effectId: choice.effectId,
        title: choice.title
      }
    ]);
    expect(canResolveActThreeRouteEvent(account, actThreeRouteEvent)).toBe(false);
    expect(canStartActThreeBoss(account, actThreeBoss)).toBe(true);

    const repeated = resolveActThreeRouteEvent(account, actThreeRouteEvent, choice);
    expect(repeated.actThreeRouteEventLedger).toHaveLength(1);
    expect(repeated.stella).toBe(account.stella);
  });

  it("applies each Act III route choice as a numeric final-boss combat delta", () => {
    function accountForChoice(choiceIndex: number) {
      let account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);
      for (const dive of actThreeDives) {
        account = completeActThreeDive(account, dive);
      }
      return resolveActThreeRouteEvent(account, actThreeRouteEvent, actThreeRouteEvent.choices[choiceIndex]);
    }

    const weakBattle = createActThreeBossCombat(actThreeBoss, accountForChoice(0));
    expect(weakBattle.enemyWeak).toBeGreaterThanOrEqual(ACT_THREE_BOSS_WEAK);
    expect(weakBattle.enemyShield).toBe(ACT_THREE_BOSS_STARTING_SHIELD);

    const breathBattle = createActThreeBossCombat(actThreeBoss, accountForChoice(1));
    expect(breathBattle.maxEnergy).toBe(3 + 1 + ACT_THREE_BOSS_BREATH_ENERGY);
    expect(breathBattle.energy).toBe(3 + 1 + ACT_THREE_BOSS_BREATH_ENERGY);
    expect(breathBattle.playerFocus).toBeGreaterThanOrEqual(ACT_THREE_BOSS_BREATH_FOCUS);

    const brokenShieldBattle = createActThreeBossCombat(actThreeBoss, accountForChoice(2));
    expect(brokenShieldBattle.enemyShield).toBe(ACT_THREE_BOSS_STARTING_SHIELD - ACT_THREE_BOSS_SHIELD_BREAK);
    expect(brokenShieldBattle.bossPhaseId).toBe("descent");
    expect(brokenShieldBattle.bossPhaseTriggeredIds).toEqual(["descent"]);
  });

  it("triggers Act III final-boss phases once at HP thresholds", () => {
    let account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);
    for (const dive of actThreeDives) {
      account = completeActThreeDive(account, dive);
    }
    account = resolveActThreeRouteEvent(account, actThreeRouteEvent, actThreeRouteEvent.choices[0]);

    const battle = createActThreeBossCombat(actThreeBoss, account);
    const heartPhase = applyActThreeBossPhaseRules(actThreeBoss, { ...battle, enemyHp: 80 }, { ...battle, enemyHp: 66, enemyShield: 0 });

    expect(heartPhase.bossPhaseId).toBe("heart");
    expect(heartPhase.bossPhaseTriggeredIds).toContain("heart");
    expect(heartPhase.enemyShield).toBe(9);
    expect(heartPhase.nextTurnEnergyPenalty).toBe(1);

    const breachPhase = applyActThreeBossPhaseRules(actThreeBoss, { ...heartPhase, enemyHp: 40 }, { ...heartPhase, enemyHp: 32, enemyShield: 0 });

    expect(breachPhase.bossPhaseId).toBe("breach");
    expect(breachPhase.bossPhaseTriggeredIds).toEqual(["descent", "heart", "breach"]);
    expect(breachPhase.enemyShield).toBe(5);
    expect(breachPhase.enemyHp).toBe(24);

    const repeated = applyActThreeBossPhaseRules(actThreeBoss, breachPhase, { ...breachPhase, enemyHp: 20, enemyShield: 0 });
    expect(repeated.bossPhaseTriggeredIds).toEqual(["descent", "heart", "breach"]);
  });

  it("completes the Act III boss once and persists the chapter-finale reward", () => {
    let account = completeActTwoMiniBoss(createInitialAccount(), actTwoMiniBoss);
    for (const dive of actThreeDives) {
      account = completeActThreeDive(account, dive);
    }
    account = resolveActThreeRouteEvent(account, actThreeRouteEvent, actThreeRouteEvent.choices[1]);

    const completed = completeActThreeBoss(account, actThreeBoss, "empty_star");

    expect(completed.actThreeBossDefeated).toBe(true);
    expect(completed.stella).toBe(account.stella + actThreeBoss.reward.stella);
    expect(completed.crystals).toBe(account.crystals + actThreeBoss.reward.crystals!);
    expect(completed.tickets).toBe(account.tickets + actThreeBoss.reward.tickets!);
    expect(completed.cardInventory.empty_star).toBe(1);
    expect(completed.stats.bossesDefeated).toBe(account.stats.bossesDefeated + 1);

    const repeated = completeActThreeBoss(completed, actThreeBoss, "empty_star");
    expect(repeated.stella).toBe(completed.stella);
    expect(repeated.cardInventory.empty_star).toBe(1);
  });

  it("keeps Act IV as a playable Comet Edge route with story, enemies, rules, and a finale boss", () => {
    const enemyIds = new Set(enemyDefinitions.map((enemy) => enemy.id));
    const heroineIds = new Set(heroines.map((heroine) => heroine.id));
    const rules = new Set(actFourNodes.map((node) => node.rule));

    expect(actFourNodes).toHaveLength(2);
    expect([...rules]).toEqual(["meteor-countdown", "tailwind-burn"]);
    expect(actFourNodes[1].requiredNodeId).toBe(actFourNodes[0].id);

    for (const node of actFourNodes) {
      expect(node.district).toBe("Кометный край");
      expect(enemyIds.has(node.enemyId), `${node.id} enemy exists`).toBe(true);
      expect(heroineIds.has(node.heroineId), `${node.id} heroine exists`).toBe(true);
      expect(node.briefing.line.length).toBeGreaterThan(100);
      expect(node.aftermath.stakes.length).toBeGreaterThan(100);
      expect(node.combatRule.effect.length).toBeGreaterThan(40);
      expect(node.reward.cardChoice).toBe(true);
    }

    expect(actFourBoss.enemyId).toBe("comet_sister_finale");
    expect(actFourBoss.requiredNodeIds).toEqual(actFourNodes.map((node) => node.id));
    expect(actFourBoss.phaseRules.map((rule) => rule.id)).toEqual(["approach", "perihelion", "impact"]);
    expect(actFourBoss.reward.cardChoice).toBe(true);
    expect(actFourBoss.aftermath.stakes.length).toBeGreaterThan(100);
  });

  it("locks Act IV before the Act III finale and routes later nodes behind previous clears", () => {
    const [firstNode, secondNode] = actFourNodes;
    let account = createInitialAccount();

    expect(canStartActFourNode(account, firstNode)).toBe(false);
    expect(canStartActFourBoss(account, actFourBoss)).toBe(false);

    account = completeActTwoMiniBoss(account, actTwoMiniBoss);
    for (const dive of actThreeDives) {
      account = completeActThreeDive(account, dive);
    }
    account = resolveActThreeRouteEvent(account, actThreeRouteEvent, actThreeRouteEvent.choices[0]);
    account = completeActThreeBoss(account, actThreeBoss);

    expect(canStartActFourNode(account, firstNode)).toBe(true);
    expect(canStartActFourNode(account, secondNode)).toBe(false);
    expect(canStartActFourBoss(account, actFourBoss)).toBe(false);

    const afterFirstNode = completeActFourNode(account, firstNode);
    expect(canStartActFourNode(afterFirstNode, firstNode)).toBe(false);
    expect(canStartActFourNode(afterFirstNode, secondNode)).toBe(true);
  });

  it("creates Act IV live combat with starting orbit resources", () => {
    const node = actFourNodes[0];
    const account = { ...createInitialAccount(), actThreeBossDefeated: true };
    const battle = createActFourCombat(node, account);

    expect(battle.enemyId).toBe("comet_cartographer");
    expect(battle.maxEnergy).toBe(3 + ACT_FOUR_STARTING_ENERGY);
    expect(battle.energy).toBe(3 + ACT_FOUR_STARTING_ENERGY);
    expect(battle.shield).toBe(ACT_FOUR_STARTING_SHIELD);
    expect(battle.log.join(" ")).toContain(node.combatRule.title);
  });

  it("applies Act IV meteor countdown as enemy damage or shield deltas", () => {
    const node = actFourNodes.find((entry) => entry.rule === "meteor-countdown")!;
    const battle = createActFourCombat(node, { ...createInitialAccount(), actThreeBossDefeated: true });
    const nextTurn = { ...battle, enemyHp: 40, enemyShield: 1, phase: "player" as const };

    const burned = applyActFourAfterEndTurn(node, { ...battle, enemyBurn: 2 }, nextTurn);
    expect(burned.enemyHp).toBe(40 - ACT_FOUR_METEOR_DAMAGE);
    expect(burned.enemyShield).toBe(1);
    expect(burned.log.join(" ")).toContain("Метеорный отсчет");

    const shielded = applyActFourAfterEndTurn(node, { ...battle, enemyBurn: 0 }, nextTurn);
    expect(shielded.enemyHp).toBe(40);
    expect(shielded.enemyShield).toBe(1 + ACT_FOUR_METEOR_SHIELD);
  });

  it("applies Act IV tailwind as burn or focus and energy-penalty deltas", () => {
    const node = actFourNodes.find((entry) => entry.rule === "tailwind-burn")!;
    const battle = createActFourCombat(node, { ...createInitialAccount(), actThreeBossDefeated: true });
    const nextTurn = { ...battle, enemyBurn: 1, playerFocus: 0, nextTurnEnergyPenalty: 0, phase: "player" as const };

    const burned = applyActFourAfterEndTurn(node, { ...battle, energy: 1 }, nextTurn);
    expect(burned.enemyBurn).toBe(1 + ACT_FOUR_TAILWIND_BURN);
    expect(burned.log.join(" ")).toContain("Попутный жар");

    const focused = applyActFourAfterEndTurn(node, { ...battle, energy: 2 }, nextTurn);
    expect(focused.playerFocus).toBe(ACT_FOUR_TAILWIND_FOCUS);
    expect(focused.nextTurnEnergyPenalty).toBe(1);
  });

  it("triggers Act IV final-boss phases once at HP thresholds", () => {
    const battle = createActFourBossCombat(actFourBoss, {
      ...createInitialAccount(),
      actThreeBossDefeated: true,
      completedActFourNodes: actFourBoss.requiredNodeIds
    });

    expect(battle.enemyShield).toBe(ACT_FOUR_BOSS_STARTING_SHIELD);
    expect(battle.enemyBurn).toBe(ACT_FOUR_BOSS_STARTING_BURN);

    const perihelion = applyActFourBossPhaseRules(actFourBoss, { ...battle, enemyHp: 90 }, { ...battle, enemyHp: 68, enemyShield: 0 });
    expect(perihelion.bossPhaseId).toBe("perihelion");
    expect(perihelion.bossPhaseTriggeredIds).toContain("perihelion");
    expect(perihelion.enemyShield).toBe(8);
    expect(perihelion.enemyBurn).toBe(ACT_FOUR_BOSS_STARTING_BURN + 3);
    expect(perihelion.nextTurnEnergyPenalty).toBe(1);

    const impact = applyActFourBossPhaseRules(actFourBoss, { ...perihelion, enemyHp: 44 }, { ...perihelion, enemyHp: 33, enemyShield: 0 });
    expect(impact.bossPhaseId).toBe("impact");
    expect(impact.bossPhaseTriggeredIds).toEqual(["approach", "perihelion", "impact"]);
    expect(impact.enemyShield).toBe(5);
    expect(impact.enemyHp).toBe(23);

    const repeated = applyActFourBossPhaseRules(actFourBoss, impact, { ...impact, enemyHp: 12, enemyShield: 0 });
    expect(repeated.bossPhaseTriggeredIds).toEqual(["approach", "perihelion", "impact"]);
  });

  it("completes Act IV nodes and boss once with persistent rewards", () => {
    let account = { ...createInitialAccount(), actThreeBossDefeated: true };
    const firstNode = actFourNodes[0];
    const completedNode = completeActFourNode(account, firstNode, "ash_march");

    expect(completedNode.completedActFourNodes).toEqual([firstNode.id]);
    expect(completedNode.stella).toBe(account.stella + firstNode.reward.stella);
    expect(completedNode.cardInventory.ash_march).toBe(1);
    expect(completedNode.stats.battlesWon).toBe(account.stats.battlesWon + 1);

    const repeatedNode = completeActFourNode(completedNode, firstNode, "ash_march");
    expect(repeatedNode.completedActFourNodes).toEqual([firstNode.id]);
    expect(repeatedNode.cardInventory.ash_march).toBe(1);

    account = {
      ...completedNode,
      completedActFourNodes: actFourBoss.requiredNodeIds
    };
    const completedBoss = completeActFourBoss(account, actFourBoss, "empty_star");

    expect(completedBoss.actFourBossDefeated).toBe(true);
    expect(completedBoss.stella).toBe(account.stella + actFourBoss.reward.stella);
    expect(completedBoss.tickets).toBe(account.tickets + actFourBoss.reward.tickets!);
    expect(completedBoss.cardInventory.empty_star).toBe(1);
    expect(completedBoss.stats.bossesDefeated).toBe(account.stats.bossesDefeated + 1);

    const repeatedBoss = completeActFourBoss(completedBoss, actFourBoss, "empty_star");
    expect(repeatedBoss.stella).toBe(completedBoss.stella);
    expect(repeatedBoss.cardInventory.empty_star).toBe(1);
  });

  it("migrates older saves with safe Act II route defaults", () => {
    window.localStorage.clear();
    window.localStorage.setItem(
      "starlit-covenant-save-v1",
      JSON.stringify({
        completedActTwoContracts: [actTwoContracts[0].id]
      })
    );

    const loaded = loadAccount();

    expect(loaded.completedActTwoContracts).toEqual([actTwoContracts[0].id]);
    expect(loaded.actTwoPrepLedger).toEqual([]);
    expect(loaded.actTwoRouteEventLedger).toEqual([]);
    expect(loaded.actTwoMiniBossDefeated).toBe(false);
    expect(loaded.completedActThreeDives).toEqual([]);
    expect(loaded.actThreeRouteEventLedger).toEqual([]);
    expect(loaded.actThreeBossDefeated).toBe(false);
    expect(loaded.completedActFourNodes).toEqual([]);
    expect(loaded.actFourBossDefeated).toBe(false);
  });


  it("keeps Act II contracts backed by unique playable enemies, heroines, and rules", () => {
    const enemyIds = new Set(enemyDefinitions.map((enemy) => enemy.id));
    const heroineIds = new Set(heroines.map((heroine) => heroine.id));
    const contractIds = new Set(actTwoContracts.map((contract) => contract.id));
    const contractTitles = new Set(actTwoContracts.map((contract) => contract.title));
    const contractRules = new Set(actTwoContracts.map((contract) => contract.rule));

    expect(actTwoContracts).toHaveLength(3);
    expect(contractIds.size).toBe(actTwoContracts.length);
    expect(contractTitles.size).toBe(actTwoContracts.length);
    expect(contractRules).toEqual(new Set(["time-tax", "speed-shield", "memory-bargain"]));
    for (const contract of actTwoContracts) {
      expect(enemyIds.has(contract.enemyId), `${contract.id} enemy exists`).toBe(true);
      expect(heroineIds.has(contract.heroineId), `${contract.id} heroine exists`).toBe(true);
      expect(["time-tax", "speed-shield", "memory-bargain"]).toContain(contract.rule);
      expect(contract.reward.cardChoice, `${contract.id} card choice reward`).toBe(true);
      expect(contract.briefing.mood.length, `${contract.id} briefing mood`).toBeGreaterThan(8);
      expect(contract.briefing.line.length, `${contract.id} briefing line`).toBeGreaterThan(80);
      expect(contract.briefing.stakes.length, `${contract.id} briefing stakes`).toBeGreaterThan(70);
      expect(contract.aftermath.mood.length, `${contract.id} aftermath mood`).toBeGreaterThan(8);
      expect(contract.aftermath.line.length, `${contract.id} aftermath line`).toBeGreaterThan(70);
      expect(contract.aftermath.stakes.length, `${contract.id} aftermath stakes`).toBeGreaterThan(70);
      expect(contract.premise.length, `${contract.id} premise`).toBeGreaterThan(80);
      expect(contract.payoff.length, `${contract.id} payoff`).toBeGreaterThan(70);
    }
  });

  it("upgrades owned heroines by spending progression currency", () => {
    const account = createInitialAccount();
    const cost = heroUpgradeCost(account.collection.yuna.level);
    account.stella = cost.stella;
    account.memorySigils = cost.memorySigils;

    const upgraded = upgradeHero(account, "yuna");

    expect(upgraded.collection.yuna.level).toBe(2);
    expect(upgraded.stella).toBe(0);
  });

  it("tracks season pass progress from account activity and claims free rewards", () => {
    const account = createInitialAccount();
    account.stats.battlesWon = 2;
    account.stats.cardsPlayed = 15;

    const milestone = seasonPassMilestones[1];
    expect(seasonPassProgress(account)).toBeGreaterThanOrEqual(milestone.xp);
    expect(canClaimSeasonReward(account, milestone, "free")).toBe(true);

    const claimed = claimSeasonReward(account, milestone, "free");
    expect(claimed.seasonPass.claimedFreeLevels).toContain(milestone.level);
    expect(claimed.stella).toBeGreaterThan(account.stella);
    expect(canClaimSeasonReward(claimed, milestone, "free")).toBe(false);
  });

  it("keeps premium season rewards locked until preview is enabled", () => {
    const account = createInitialAccount();
    account.stats.battlesWon = 5;
    const milestone = seasonPassMilestones[2];

    expect(canClaimSeasonReward(account, milestone, "premium")).toBe(false);

    const preview = enableSeasonPremiumPreview(account);
    expect(preview.seasonPass.premiumPreview).toBe(true);
    expect(canClaimSeasonReward(preview, milestone, "premium")).toBe(true);

    const claimed = claimSeasonReward(preview, milestone, "premium");
    expect(claimed.seasonPass.claimedPremiumLevels).toContain(milestone.level);
    expect(claimed.memorySigils).toBeGreaterThan(preview.memorySigils);
  });

  it("completes repeatable operations and records account progress", () => {
    const account = createInitialAccount();
    const operation = operationDefinitions[0];

    expect(rosterPower(account)).toBeGreaterThan(0);
    expect(operationReadiness(account, operation)).toBeGreaterThan(0);
    expect(operationScore(account, operation)).toBeGreaterThan(0);

    const completed = completeOperation(account, operation, "2026-06-17T00:00:00.000Z");
    expect(completed.stats.operationsCleared).toBe(1);
    expect(completed.stats.bestOperationScore).toBeGreaterThan(0);
    expect(completed.completedOperations).toContain(operation.id);
    expect(operationMasteryRank(completed, operation)).toBe(1);
    expect(completed.operationHistory).toHaveLength(1);
    expect(completed.operationHistory[0].operationId).toBe(operation.id);
    expect(completed.operationHistory[0].firstClear).toBe(true);
    expect(completed.stella).toBeGreaterThan(account.stella);
    expect(seasonPassProgress(completed)).toBeGreaterThan(seasonPassProgress(account));

    const repeated = completeOperation(completed, operation, "2026-06-17T00:05:00.000Z");
    expect(operationMasteryRank(repeated, operation)).toBe(2);
    expect(repeated.completedOperations.filter((id) => id === operation.id)).toHaveLength(1);
    expect(repeated.operationHistory[0].firstClear).toBe(false);
    expect(operationScore(repeated, operation)).toBeGreaterThan(operationScore(completed, operation));
  });

  it("locks Act IV endgame operations until the finale and tracks first-clear mastery", () => {
    const operation = operationDefinitions.find((candidate) => candidate.id === "op_comet_tail_salvage");
    if (!operation) {
      throw new Error("Missing op_comet_tail_salvage test fixture.");
    }
    const account = createInitialAccount();

    expect(isOperationUnlocked(account, operation)).toBe(false);
    expect(completeOperation(account, operation)).toBe(account);

    const unlockedAccount = { ...account, actFourBossDefeated: true };
    const completed = completeOperation(unlockedAccount, operation, "2026-06-17T01:00:00.000Z");

    expect(isOperationUnlocked(unlockedAccount, operation)).toBe(true);
    expect(completed.completedOperations).toContain(operation.id);
    expect(operationMasteryRank(completed, operation)).toBe(1);
    expect(completed.operationHistory[0]).toMatchObject({
      operationId: operation.id,
      firstClear: true,
      endgame: true,
      rank: 1,
      masteryLabel: "Кометный ранг"
    });
    expect(completed.tickets).toBe(unlockedAccount.tickets + 1);
    expect(completed.memorySigils).toBeGreaterThan(unlockedAccount.memorySigils);

    const repeated = completeOperation(completed, operation, "2026-06-17T01:05:00.000Z");
    expect(operationMasteryRank(repeated, operation)).toBe(2);
    expect(repeated.operationHistory[0]).toMatchObject({
      operationId: operation.id,
      firstClear: false,
      endgame: true,
      rank: 2
    });
    expect(repeated.completedOperations.filter((id) => id === operation.id)).toHaveLength(1);
  });
});

describe("shop preview data", () => {
  it("keeps real-money purchases disabled and exposes a charity SKU", () => {
    const account = createInitialAccount();

    expect(account.spendLimitUsd).toBeGreaterThan(0);
    expect(account.purchasePreviewHistory).toEqual([]);
    expect(shopProducts.some((product) => product.charityEligible)).toBe(true);
    expect(shopProducts.every((product) => product.disabledReason.length > 0)).toBe(true);
  });
});

describe("disclosure helpers", () => {
  it("keeps displayed gacha rates normalized", () => {
    const rates = getDisplayedRates(0);
    const sum = Object.values(rates).reduce((total, value) => total + value, 0);

    expect(sum).toBeCloseTo(1, 5);
  });

  it("shows hard pity as guaranteed UR", () => {
    expect(getDisplayedRates(89).UR).toBe(1);
  });
});
