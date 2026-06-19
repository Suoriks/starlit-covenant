# User-Aligned Critic Rubric

This critic replaces screenshot-only review. A valid review must inspect the playable build evidence from the user-mode bot and only then score the game.

## Required Evidence

- `npm run bot:playtest` log: `test-results/user-mode-bot/<run>/playtest.jsonl`.
- Bot summary: `test-results/user-mode-bot/<run>/summary.json`.
- Boot/end/fatal screenshots from the same bot run.
- Milestone screenshots when present: `guided-coach.png`, `act-two.png`, `act-two-route-event.png`, `act-two-prep-*.png`, `act-two-combat*.png`, `act-two-aftermath-*.png`, `act-two-route-ledger.png`, `act-two-mini-boss*.png`, `act-three.png`, `act-three-combat*.png`, `act-three-reward.png`, `act-three-aftermath*.png`, `act-three-route-event.png`, `act-three-route-ledger.png`, `act-three-boss.png`, `act-three-boss-combat.png`, `act-three-boss-reward.png`, `act-three-boss-aftermath.png`, `economy-planner.png`, `summon-panel.png`, `summon-rates.png`, `summon-result.png`, `support-value-proof.png`.
- Packaged smoke evidence when reviewing a packaged build.
- Store screenshots are supporting evidence only; they cannot prove playability.

## Calibration Baseline From User

Current user-aligned scores before improvement:

- Visual: 4/10. Art is somewhat attractive, but animation is missing, faces repeat, poses are too similar, and gacha character appeal is underdelivered.
- Story: 0/10. The player identity, location, destination, stakes, factions, and lore are unclear. Current text reads as pseudo-epic fragments.
- Gameplay: 0/10. Onboarding is insufficient, card visibility is poor, card art is missing, currencies are unexplained, pacing is too short, and progression unlocks too many heroines too quickly.

The critic must not give high scores that contradict these observations unless the current build evidence directly proves the problems were fixed.

## Scoring Criteria

1. Visual appeal and gacha character appeal.
2. Animation and feedback.
3. Story clarity: who we are, where we are, where we go, why we fight, what the lore is.
4. Tutorial clarity and first-session comprehension.
5. Gameplay depth, pacing, and passability from bot logs.
6. Card usability: all cards accessible, readable, and illustrated.
7. Economy comprehension: stella, crystals, tickets, sigils explained before they matter.
8. Content scope: first location is not the whole game; future locations and campaign structure are clear.
9. F2P download willingness.
10. Real-money willingness after the core game is proven.

Gate passes only if every criterion is at least 7/10 and the bot run has no fatal playability issue.

## Critic Rules

- If the bot cannot start, sees a blank screen, gets stuck, cannot finish battles, or records repeated viewport overflow warnings, gameplay and Steam readiness cannot exceed 4/10.
- If the story still does not answer the five basic questions, story clarity cannot exceed 3/10.
- If the first ten minutes do not explain currencies and cards through play, tutorial clarity and economy comprehension cannot exceed 4/10.
- If paid cosmetics are evaluated before the core game feels fun, real-money willingness cannot exceed 5/10.
- Scores above 7 for tutorial, economy, F2P willingness, or paid willingness require user-mode proof, not source-only proof: the bot must see the guided coach, economy planner, and support-value proof surfaces after real campaign progress.
- Scores above 7 for story, gameplay, or content scope require Act II user-mode proof, not only a post-Act-I panel: the bot must record unique started/resolved contract IDs for the configured Act II requirement, defaulting to all three current contracts, and per-contract combat screenshots must show live fights and distinct rule coverage.
- Scores above 7 for story/gameplay/content also require meaningful Act II preparation proof: the bot must see all current prep choices, select unique prep IDs across the route, record combat deltas caused by those choices, record reward deltas caused by those choices, and observe briefing plus aftermath scenes for every required contract.
- Scores above 7 for story/gameplay/content additionally require the Act II route finale: the bot must prove prep selections persisted into a route ledger, see the mini-boss locked before all required contracts, see it unlocked after the ledger is complete, enter a separate mini-boss fight, record route-ledger combat effects, claim the mini-boss reward, and observe the mini-boss aftermath.
- Scores above 7 for story/gameplay/content now also require route-event proof: the bot must see and resolve all current Act II route events, prove the next station is locked before its route event, prove the mini-boss stays locked until route events are complete, record route-event ledger persistence, and record numeric combat deltas from route-event effects.
- Scores above 7 for gameplay/fun/content require phased boss proof: the bot must observe `opening`, `verdict`, and `derailment` phases in live Arbiter combat, including HP/resource state and visible rule text.
- Scores above 7 for story/gameplay/content now require Act III mini-location proof after the Act II Arbiter: the bot must see the locked/unlocked Act III gate, prove later dives stay locked until their previous dive is cleared, start all required dives through user-visible controls, enter live combat against non-Arbiter enemies, observe `pressure-tide`, `oxygen-debt`, and `focus-echo` with numeric before/after evidence, play multiple cards, end turns in each dive, reduce enemy HP, claim every reward, and observe every aftermath.
- Scores above 7 for story/gameplay/content now also require Act III chapter-finale proof: the bot must see and resolve the Lower Dome route event, prove route-event ledger persistence, prove the final boss is locked before all dives and still locked before the route event, prove final-boss unlock after the route event, enter live combat against `drowned_star_heart`, expose the selected route-effect id, observe `descent`, `heart`, and `breach` phases, claim the boss reward, and observe the boss aftermath.
- Scores above 7 for story/gameplay/content and paid willingness now also require Act IV region proof: the bot must see the Act IV gate after the Act III boss, prove two sequential route nodes, enter live combat against `comet_cartographer` and `perihelion_dancer`, observe `meteor-countdown` and `tailwind-burn` with numeric deltas, prove the final boss is locked before both routes, enter live combat against `comet_sister_finale`, observe `approach`, `perihelion`, and `impact` phases, claim the boss reward, and observe the boss aftermath.
- Scores above 7 for visual/gacha appeal, animation, economy, F2P willingness, or paid willingness require user-mode summon proof: the bot must open rates/pity/pool/rules before spending, close the disclosure, click a visible summon roll, see result art, see the full pull ledger, record history/resource/pity deltas, and observe active summon reveal animations.
- The critic must write concrete fixes for every score below 7.
