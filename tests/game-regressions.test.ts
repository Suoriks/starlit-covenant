import { describe, expect, it } from "vitest";
import { actFourBoss, actFourNodes } from "../src/data/actFour";
import { actThreeBoss, actThreeDives } from "../src/data/actThree";
import { actTwoContracts, actTwoMiniBoss } from "../src/data/actTwo";
import { applyActFourAfterEndTurn, applyActFourBossPhaseRules, createActFourCombat } from "../src/game/actFourCombat";
import { applyActThreeAfterEndTurn, applyActThreeBossPhaseRules } from "../src/game/actThreeCombat";
import { applyActTwoMiniBossPhaseRules, applyActTwoStartOfTurn, createActTwoCombat } from "../src/game/actTwoCombat";
import {
  createCombat,
  endTurn,
  finishPlayerTurn,
  getCardCost,
  getEnemy,
  playCard,
  resolveEnemyTurn
} from "../src/game/combat";
import { getRosterCombatBonuses } from "../src/game/combatPassives";
import { summarizeCombatMoment } from "../src/game/combatPresentation";
import { applyEnergyPenaltyToOpenTurn } from "../src/game/energyPenalty";
import { canAffordRoll, createInitialAccount, rollMany } from "../src/game/gacha";
import {
  completeActFourBoss,
  completeActFourNode,
  completeActThreeBoss,
  completeActThreeDive,
  completeActTwoContract,
  completeActTwoMiniBoss
} from "../src/game/progression";
import { createAccountCombat } from "../src/game/rosterCombat";
import type { AccountState, CombatState, DeckEntry } from "../src/game/types";

const attackDeck: DeckEntry[] = [{ cardId: "quick_slash", count: 12 }];

describe("combat regressions", () => {
  it("turns enemy Weak intents into a capped player debuff that weakens and consumes on attacks", () => {
    const battle = createCombat("possessed_doll", attackDeck, 101);
    const weakened = endTurn({ ...battle, turn: 2, playerWeak: 3 });

    expect(weakened.playerWeak).toBe(3);
    expect(weakened.log.join(" ")).toContain("Следующая атака наносит на 25% меньше");

    const card = weakened.hand[0];
    const afterAttack = playCard(weakened, card.instanceId);

    expect(weakened.enemyHp - afterAttack.enemyHp).toBe(3);
    expect(afterAttack.playerWeak).toBe(2);
    expect(afterAttack.log.join(" ")).toContain("снижает эту атаку на 25%");
  });

  it("turns enemy Burn intents into persistent player damage that bypasses shield", () => {
    const battle = createCombat("comet_sister", attackDeck, 102);
    const marked = endTurn({ ...battle, turn: 2, playerWeak: 0, playerBurn: 9 });

    expect(marked.playerWeak).toBe(1);
    expect(marked.playerBurn).toBe(10);
    expect(marked.log.join(" ")).toContain("В конце каждого хода");

    const beforeTick = { ...marked, turn: 4, playerHp: 30, shield: 20 };
    const afterTick = endTurn(beforeTick);

    expect(afterTick.playerHp).toBe(20);
    expect(afterTick.log.join(" ")).toContain("игнорируя щит");
  });

  it("restores energy up to maxEnergy and never turns restoration into energy loss", () => {
    const battle = createCombat("void_queen", [{ cardId: "spark", count: 10 }], 103);
    const card = battle.hand[0];
    const empowered = {
      ...battle,
      energy: 7,
      maxEnergy: 7,
      enemyWeak: 1
    };

    const played = playCard(empowered, card.instanceId);

    expect(played.energy).toBe(7);
  });

  it("applies Act IV tailwind to the immediately-started turn without charging it again later", () => {
    const node = actFourNodes.find((entry) => entry.rule === "tailwind-burn")!;
    const battle = createActFourCombat(node, { ...createInitialAccount(), actThreeBossDefeated: true });
    const previous = { ...battle, energy: 2 };
    const coreNextTurn = endTurn(previous);
    const nextTurn = applyActFourAfterEndTurn(node, previous, coreNextTurn);

    expect(nextTurn.energy).toBe(coreNextTurn.energy - 1);
    expect(nextTurn.nextTurnEnergyPenalty).toBe(1);
    expect(nextTurn.energyPenaltyAppliedThisTurn).toBe(1);

    const followingCoreTurn = endTurn(nextTurn);
    expect(followingCoreTurn.energy).toBe(followingCoreTurn.maxEnergy);
    expect(followingCoreTurn.energyPenaltyAppliedThisTurn).toBe(0);
  });

  it.each([
    {
      name: "Act II Arbiter",
      enemyId: actTwoMiniBoss.enemyId,
      threshold: actTwoMiniBoss.phaseRules[1].threshold,
      initialPhase: "opening",
      apply: (previous: CombatState, next: CombatState) => applyActTwoMiniBossPhaseRules(actTwoMiniBoss, previous, next)
    },
    {
      name: "Act III Heart",
      enemyId: actThreeBoss.enemyId,
      threshold: actThreeBoss.phaseRules[1].threshold,
      initialPhase: "descent",
      apply: (previous: CombatState, next: CombatState) => applyActThreeBossPhaseRules(actThreeBoss, previous, next)
    },
    {
      name: "Act IV Comet Sister",
      enemyId: actFourBoss.enemyId,
      threshold: actFourBoss.phaseRules[1].threshold,
      initialPhase: "approach",
      apply: (previous: CombatState, next: CombatState) => applyActFourBossPhaseRules(actFourBoss, previous, next)
    }
  ])("applies $name phase energy tax to a turn already opened by end-turn Burn", ({ enemyId, threshold, initialPhase, apply }) => {
    const enemy = getEnemy(enemyId);
    const base = createCombat(enemyId, attackDeck, 150);
    const previous: CombatState = {
      ...base,
      enemyHp: enemy.hp,
      bossPhaseTriggeredIds: [initialPhase as "opening" | "descent" | "approach"]
    };
    const nextTurn: CombatState = {
      ...previous,
      turn: previous.turn + 1,
      energy: previous.maxEnergy,
      enemyHp: Math.floor(enemy.hp * threshold),
      phase: "player"
    };

    const immediate = apply(previous, nextTurn);
    expect(immediate.energy).toBe(immediate.maxEnergy - 1);
    expect(immediate.nextTurnEnergyPenalty).toBe(1);
    expect(immediate.energyPenaltyAppliedThisTurn).toBe(1);

    const crossedDuringCard = apply(previous, { ...nextTurn, turn: previous.turn });
    expect(crossedDuringCard.energy).toBe(crossedDuringCard.maxEnergy);
    expect(crossedDuringCard.nextTurnEnergyPenalty).toBe(1);
    expect(crossedDuringCard.energyPenaltyAppliedThisTurn).toBe(0);

    const simultaneousLoss: CombatState = { ...nextTurn, enemyHp: 0, playerHp: 0, phase: "lost" };
    expect(apply(previous, simultaneousLoss)).toBe(simultaneousLoss);
  });

  it("stacks a boss phase tax with an enemy intent tax and consumes both exactly once", () => {
    const enemy = getEnemy(actTwoMiniBoss.enemyId);
    const base = createCombat(actTwoMiniBoss.enemyId, attackDeck, 151);
    const previous: CombatState = {
      ...base,
      turn: 3,
      enemyHp: enemy.hp,
      bossPhaseTriggeredIds: ["opening"]
    };
    const finished = finishPlayerTurn(previous);
    const crossed = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, previous, {
      ...finished,
      enemyHp: Math.floor(enemy.hp * actTwoMiniBoss.phaseRules[1].threshold)
    });

    expect(crossed.nextTurnEnergyPenalty).toBe(1);
    expect(crossed.pendingEnergyPenaltySourceIds).toContain(`boss-phase:${enemy.id}:verdict`);

    const opened = resolveEnemyTurn(crossed);
    expect(opened.energy).toBe(opened.maxEnergy - 2);
    expect(opened.nextTurnEnergyPenalty).toBe(2);
    expect(opened.energyPenaltyAppliedThisTurn).toBe(2);
    expect(opened.appliedEnergyPenaltySourceIds).toEqual(
      expect.arrayContaining([`boss-phase:${enemy.id}:verdict`, `enemy-intent:${enemy.id}:3`])
    );

    const followingEnd = finishPlayerTurn(opened);
    expect(followingEnd.nextTurnEnergyPenalty).toBe(0);
    expect(followingEnd.energyPenaltyAppliedThisTurn).toBe(0);
    expect(followingEnd.appliedEnergyPenaltySourceIds).toEqual([]);
  });

  it("stacks two distinct boss phases crossed by one hit without charging either twice", () => {
    const enemy = getEnemy(actTwoMiniBoss.enemyId);
    const previous: CombatState = {
      ...createCombat(enemy.id, attackDeck, 152),
      enemyHp: enemy.hp,
      bossPhaseTriggeredIds: ["opening"]
    };
    const crossed = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, previous, {
      ...previous,
      enemyHp: 1
    });

    expect(crossed.nextTurnEnergyPenalty).toBe(2);
    expect(crossed.pendingEnergyPenaltySourceIds).toEqual(
      expect.arrayContaining([`boss-phase:${enemy.id}:verdict`, `boss-phase:${enemy.id}:derailment`])
    );
    expect(applyActTwoMiniBossPhaseRules(actTwoMiniBoss, previous, crossed).nextTurnEnergyPenalty).toBe(2);
  });

  it("keeps a newly queued phase tax when the current turn already opened at the penalty cap", () => {
    const enemy = getEnemy(actTwoMiniBoss.enemyId);
    const previous: CombatState = {
      ...createCombat(enemy.id, attackDeck, 156),
      energy: 1,
      enemyHp: enemy.hp,
      nextTurnEnergyPenalty: 2,
      energyPenaltyAppliedThisTurn: 2,
      appliedEnergyPenaltySourceIds: ["prior-turn-tax"],
      bossPhaseTriggeredIds: ["opening"]
    };
    const crossed = applyActTwoMiniBossPhaseRules(actTwoMiniBoss, previous, {
      ...previous,
      enemyHp: Math.floor(enemy.hp * actTwoMiniBoss.phaseRules[1].threshold)
    });

    expect(crossed.nextTurnEnergyPenalty).toBe(3);
    expect(crossed.energyPenaltyAppliedThisTurn).toBe(2);
    const finished = finishPlayerTurn(crossed);
    expect(finished.nextTurnEnergyPenalty).toBe(1);
    expect(finished.energyPenaltyAppliedThisTurn).toBe(0);
    expect(finished.pendingEnergyPenaltySourceIds).toContain(`boss-phase:${enemy.id}:verdict`);
  });

  it("deduplicates an already applied energy tax by its source id", () => {
    const battle = createCombat("street_duelist", attackDeck, 157);
    const opened = applyEnergyPenaltyToOpenTurn(battle, 1, "test-phase");
    const repeated = applyEnergyPenaltyToOpenTurn(opened, 1, "test-phase");

    expect(opened.energy).toBe(battle.energy - 1);
    expect(opened.energyPenaltyAppliedThisTurn).toBe(1);
    expect(repeated).toBe(opened);
  });

  it("does not let Elisa counter after a lethal hit and resolves the battle as a loss", () => {
    const account = accountWithRoster({ elisa: baseHeroine() }, attackDeck);
    const battle = createAccountCombat("neon_ninja", account, 153);
    const lethal: CombatState = {
      ...battle,
      playerHp: 1,
      enemyHp: 1,
      shield: 0,
      passives: {
        ...battle.passives,
        counterCharges: 1
      }
    };

    const result = endTurn(lethal);
    expect(result.phase).toBe("lost");
    expect(result.playerHp).toBe(0);
    expect(result.enemyHp).toBe(1);
    expect(result.passives.counterCharges).toBe(1);
    expect(result.log.join(" ")).not.toContain("Контратака Элисы");
  });

  it("lets lethal Act III Focus Echo resolve before the enemy intent", () => {
    const dive = actThreeDives.find((entry) => entry.rule === "focus-echo")!;
    const previous: CombatState = {
      ...createCombat(dive.enemyId, attackDeck, 154),
      playerHp: 1,
      enemyHp: 6,
      playerFocus: 2
    };

    const finished = finishPlayerTurn(previous);
    const echoed = applyActThreeAfterEndTurn(dive, previous, finished);
    expect(echoed.phase).toBe("won");
    expect(echoed.enemyHp).toBe(0);
    expect(resolveEnemyTurn(echoed)).toBe(echoed);
    expect(echoed.playerHp).toBe(1);
  });

  it("lets lethal Act IV meteor damage resolve before the enemy intent", () => {
    const node = actFourNodes.find((entry) => entry.rule === "meteor-countdown")!;
    const previous: CombatState = {
      ...createCombat(node.enemyId, attackDeck, 155),
      playerHp: 1,
      enemyHp: 6,
      enemyBurn: 1
    };

    const finished = finishPlayerTurn(previous);
    expect(finished.enemyHp).toBe(5);
    const struck = applyActFourAfterEndTurn(node, previous, finished);
    expect(struck.phase).toBe("won");
    expect(struck.enemyHp).toBe(0);
    expect(resolveEnemyTurn(struck)).toBe(struck);
    expect(struck.playerHp).toBe(1);
  });

  it("reshuffles discard deterministically from the combat seed", () => {
    const mixedDeck: DeckEntry[] = [
      { cardId: "quick_slash", count: 6 },
      { cardId: "guard_stance", count: 6 }
    ];

    const advanceThroughReshuffle = (seed: number) => {
      let battle = createCombat("street_duelist", mixedDeck, seed);
      battle = endTurn(battle);
      battle = endTurn(battle);
      return battle;
    };

    const first = advanceThroughReshuffle(777);
    const replay = advanceThroughReshuffle(777);

    expect(first.reshuffleCount).toBe(1);
    expect(first.hand.map((card) => card.instanceId)).toEqual(replay.hand.map((card) => card.instanceId));
    expect(first.drawPile.map((card) => card.instanceId)).toEqual(replay.drawPile.map((card) => card.instanceId));
  });

  it("recognizes a successfully played draw card even when hand size stays unchanged", () => {
    const battle = createCombat("street_duelist", [{ cardId: "concentration", count: 10 }], 104);
    const card = battle.hand[0];
    const played = playCard(battle, card.instanceId);

    expect(played.hand).toHaveLength(battle.hand.length);
    expect(played.hand.some((entry) => entry.instanceId === card.instanceId)).toBe(false);
    expect(summarizeCombatMoment(battle, played, card.instanceId)?.cardName).toBe("Концентрация");
  });
});

describe("progression regressions", () => {
  it("counts every completed combat and boss as one battle victory, exactly once", () => {
    const completions: Array<(account: AccountState) => AccountState> = [
      (account) => completeActTwoContract(account, actTwoContracts[0]),
      (account) => completeActTwoMiniBoss(account, actTwoMiniBoss),
      (account) => completeActThreeDive(account, actThreeDives[0]),
      (account) => completeActThreeBoss(account, actThreeBoss),
      (account) => completeActFourNode(account, actFourNodes[0]),
      (account) => completeActFourBoss(account, actFourBoss)
    ];

    for (const complete of completions) {
      const account = createInitialAccount();
      const completed = complete(account);
      const repeated = complete(completed);

      expect(completed.stats.battlesWon).toBe(account.stats.battlesWon + 1);
      expect(repeated.stats.battlesWon).toBe(completed.stats.battlesWon);
    }
  });

  it("rejects every rollMany count that is not a positive safe integer without touching the account", () => {
    const account = createInitialAccount();
    const invalidCounts = [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1];

    for (const count of invalidCounts) {
      expect(canAffordRoll(account, count)).toBe(false);
      const result = rollMany(account, count, () => {
        throw new Error("invalid roll count must not consume randomness");
      });
      expect(result.account).toBe(account);
      expect(result.results).toEqual([]);
    }
  });
});

describe("heroine roster combat", () => {
  it("turns levels, trust, and copies into bounded starting combat resources", () => {
    const account = accountWithRoster(
      {
        yuna: { copies: 2, level: 7, trust: 4 },
        karen: { copies: 1, level: 7, trust: 1 }
      },
      attackDeck
    );
    const bonuses = getRosterCombatBonuses(account);
    const battle = createAccountCombat("street_duelist", account, 201);

    expect(bonuses).toMatchObject({
      levelGrowth: 12,
      trustGrowth: 3,
      copyGrowth: 1,
      maxHp: 15,
      startingShield: 7,
      startingFocus: 1,
      maxEnergy: 1
    });
    expect(battle.playerMaxHp).toBe(71);
    expect(battle.playerHp).toBe(71);
    expect(battle.shield).toBe(7);
    expect(battle.playerFocus).toBe(1);
    expect(battle.maxEnergy).toBe(4);
    expect(battle.energy).toBe(4);
  });

  it("applies Aya, Rin, Yuna, and Karen first-use passives literally", () => {
    const ayaAccount = accountWithRoster({ aya: baseHeroine() }, [{ cardId: "lunar_cut", count: 6 }]);
    const ayaBattle = createAccountCombat("street_duelist", ayaAccount, 202);
    const ayaResult = playCard(ayaBattle, ayaBattle.hand[0].instanceId);
    expect(ayaResult.playerFocus).toBe(3);
    expect(ayaResult.passives.triggeredHeroineIds).toContain("aya");

    const rinAccount = accountWithRoster({ rin: baseHeroine() }, [{ cardId: "mist_seal", count: 6 }]);
    const rinBattle = createAccountCombat("void_queen", rinAccount, 203);
    const rinResult = playCard(rinBattle, rinBattle.hand[0].instanceId);
    expect(rinResult.enemyWeak).toBe(3);
    expect(rinResult.passives.triggeredHeroineIds).toContain("rin");

    const yunaAccount = accountWithRoster({ yuna: baseHeroine() }, attackDeck);
    const yunaBattle = createAccountCombat("street_duelist", yunaAccount, 204);
    const yunaResult = playCard(yunaBattle, yunaBattle.hand[0].instanceId);
    expect(yunaBattle.enemyHp - yunaResult.enemyHp).toBe(8);
    expect(yunaResult.passives.triggeredHeroineIds).toContain("yuna");

    const karenAccount = accountWithRoster({ karen: baseHeroine() }, [{ cardId: "guard_stance", count: 6 }]);
    const karenBattle = createAccountCombat("street_duelist", karenAccount, 205);
    const karenResult = playCard(karenBattle, karenBattle.hand[0].instanceId);
    expect(karenResult.shield).toBe(7);
    expect(karenResult.passives.triggeredHeroineIds).toContain("karen");
  });

  it("applies Elisa counters, Mira's third-card draw, and Nao overheal conversion", () => {
    const elisaAccount = accountWithRoster({ elisa: baseHeroine() }, [{ cardId: "guard_stance", count: 10 }]);
    let elisaBattle = createAccountCombat("street_duelist", elisaAccount, 206);
    for (let index = 0; index < 3; index += 1) {
      elisaBattle = playCard(elisaBattle, elisaBattle.hand[0].instanceId);
    }
    expect(elisaBattle.passives.blockCardsPlayed).toBe(3);
    expect(elisaBattle.passives.counterCharges).toBe(2);
    const afterCounter = endTurn(elisaBattle);
    expect(afterCounter.enemyHp).toBe(30);
    expect(afterCounter.passives.counterCharges).toBe(1);

    const miraAccount = accountWithRoster({ mira: baseHeroine() }, attackDeck);
    let miraBattle = createAccountCombat("street_duelist", miraAccount, 207);
    for (let index = 0; index < 3; index += 1) {
      miraBattle = playCard(miraBattle, miraBattle.hand[0].instanceId);
    }
    expect(miraBattle.hand).toHaveLength(3);
    expect(miraBattle.passives.triggeredHeroineIds).toContain("mira");

    const naoAccount = accountWithRoster({ nao: baseHeroine() }, [{ cardId: "seven_strings", count: 6 }]);
    const naoBattle = createAccountCombat("street_duelist", naoAccount, 208);
    const naoResult = playCard(naoBattle, naoBattle.hand[0].instanceId);
    expect(naoResult.shield).toBe(8);
    expect(naoResult.passives.triggeredHeroineIds).toContain("nao");
  });

  it("applies Vesta, Sera, Tomoe, and Lilia passives with real numeric effects", () => {
    const vestaAccount = accountWithRoster({ vesta: baseHeroine() }, attackDeck);
    const vestaBattle = createAccountCombat("archive_golem", vestaAccount, 209);
    const afterBurn = endTurn({ ...vestaBattle, enemyBurn: 2 });
    expect(afterBurn.enemyHp).toBe(51);

    const seraAccount = accountWithRoster({ sera: baseHeroine() }, [{ cardId: "mirror_protocol", count: 10 }]);
    const seraBattle = { ...createAccountCombat("street_duelist", seraAccount, 210), energy: 2 };
    const seraResult = playCard(seraBattle, seraBattle.hand[0].instanceId);
    expect(seraResult.energy).toBe(3);
    expect(seraResult.passives.triggeredHeroineIds).toContain("sera");

    const tomoeAccount = accountWithRoster({ tomoe: baseHeroine() }, attackDeck);
    const tomoeBattle = createAccountCombat("street_duelist", tomoeAccount, 211);
    expect(getCardCost(tomoeBattle.hand[0])).toBe(0);
    const tomoeResult = playCard(tomoeBattle, tomoeBattle.hand[0].instanceId);
    expect(tomoeResult.energy).toBe(3);
    expect(getCardCost(tomoeResult.hand[0])).toBe(1);
    expect(tomoeResult.passives.triggeredHeroineIds).toContain("tomoe");

    const timeTax = actTwoContracts.find((contract) => contract.rule === "time-tax")!;
    const taxedOpening = createActTwoCombat(timeTax, tomoeAccount);
    expect(getCardCost(taxedOpening.hand[0])).toBe(0);
    const taxedTurn = applyActTwoStartOfTurn(timeTax, { ...taxedOpening, turn: 3 });
    expect(getCardCost(taxedTurn.hand[0])).toBe(1);

    const liliaAccount = accountWithRoster({ lilia: baseHeroine() }, [{ cardId: "sleepy_herbarium", count: 6 }]);
    const liliaBattle = createAccountCombat("street_duelist", liliaAccount, 212);
    const liliaResult = playCard(liliaBattle, liliaBattle.hand[0].instanceId);
    expect(liliaResult.enemyBurn).toBe(2);
    expect(liliaResult.enemyWeak).toBe(2);
    expect(liliaResult.passives.triggeredHeroineIds).toContain("lilia");
  });

  it("adapts Iris's first card to the rarest represented roster archetype", () => {
    const account = accountWithRoster(
      {
        aya: baseHeroine(),
        vesta: baseHeroine(),
        rin: baseHeroine(),
        iris: baseHeroine()
      },
      attackDeck
    );
    const battle = createAccountCombat("street_duelist", account, 213);
    const result = playCard(battle, battle.hand[0].instanceId);

    expect(battle.passives.irisAdaptation).toBe("Control");
    expect(result.enemyWeak).toBe(1);
    expect(result.passives.triggeredHeroineIds).toContain("iris");
  });
});

function baseHeroine() {
  return { copies: 1, level: 1, trust: 1 };
}

function accountWithRoster(
  collection: AccountState["collection"],
  deck: DeckEntry[]
): AccountState {
  return {
    ...createInitialAccount(),
    collection,
    deck
  };
}
