# Task Board

Statuses: `todo`, `in_progress`, `review`, `testing`, `done`, `rejected`, `later`.

## Active Gate

Current target: user-mode bot verdict must pass first, then every user-aligned critic score must be at least 7/10.

Screenshot-only critic cycles are invalid for playability scoring. Store screenshots can support visual review, but they cannot pass the gate without bot logs from the playable build.

## In Progress

### TASK-026: Act IV Finale and Restored User-Mode Critic Gate

Status: `done`

Goal: make the critic align with real user-mode play after the black-screen/screenshot-only failure: the bot must finish the playable campaign through Act IV, prove summon disclosure and support-value screens after real progress, and only then allow the user-aligned critic to pass.

Implemented:

- Added Act IV `Кометный край` as the next region after the Act III finale, with two routed fights, sequential locks, route rules, reward/aftermath screens, and a gated final boss.
- Split the early Act I `comet_sister` boss from the Act IV finale enemy `comet_sister_finale`, fixing the balance regression where the first campaign boss inherited final-boss HP.
- Added deterministic Act IV art assets: `starlit-covenant-comet-edge-codex.png`, `comet_cartographer.png`, `perihelion_dancer.png`, and `comet_sister_finale.png`.
- Extended the strict user-mode bot to log Act IV route and boss HP, energy, shield, burn, focus, rule IDs, phase IDs, coordinates, screenshots, rewards, and aftermath from live browser play.
- Fixed the bot state machine after Act IV completion: post-campaign summon/support proof now has priority over the obsolete "continue Act IV" branch.
- Extended the user-aligned critic so high scores require bot-proven Act IV finale, rates-before-roll summon flow, visible summon result ledger, and support-value proof.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `node --check scripts\generate-store-assets.cjs` passed.
- `npm run assets:build` passed after adding `comet_sister_finale.png`.
- `npm test` passed 65/65.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T16-06-53-152Z`.
- Bot evidence: `battlesStarted=18`, `cardsPlayed=439`, `turnsEnded=133`, `retries=0`, Act II resolved `3/3`, Act III resolved `3/3`, Act IV routes resolved `2/2`, Act IV boss resolved `1/1`, summon rolls `1`, rates-before-roll `true`, summon result proof present, support proof seen `1`, blockers none.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T16-17-58-042Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed with `rootChildCount=1`, `brightPixels=264036`, `colorBuckets=595`.

### TASK-025: Act III Lower Dome Finale Gate

Status: `done`

Goal: turn Act III from a three-dive mini-location into a chapter finale with a persistent route choice, locked/unlocked final boss, live boss phases, route-effect combat deltas, reward, aftermath, strict bot proof, and critic scoring that cannot pass from screenshots alone.

Implemented:

- Added the Act III route event `Нижний купол` with three persistent choices: `boss-weak`, `player-breath`, and `boss-shield-break`.
- Added the Act III final boss `Сердце утонувшей звезды` / `drowned_star_heart`, gated behind all three dives and the Lower Dome route event.
- Added boss combat start effects from the selected route choice and three live phases: `descent`, `heart`, and `breach`.
- Added route ledger, boss panel, boss combat brief, boss reward marker, and boss aftermath UI with bot-readable `data-*` proof.
- Added deterministic `public/assets/enemies/drowned_star_heart.png` generation.
- Extended the strict user-mode bot to require route event selection, route ledger persistence, boss lock-before-dives proof, boss lock-before-route proof, boss unlock proof, live boss combat, all three boss phases, boss reward, and boss aftermath.
- Extended the user-aligned critic so story/gameplay/content/core-money scores require the bot-proven Act III finale, not only the mini-location.
- Added regression tests for route event data, boss lock/unlock, route-effect numeric deltas, phase thresholds, one-time boss rewards, save migration, and boss enemy art.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `npm run assets:build` passed.
- `npm test` passed 57/57.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T14-20-54-212Z`.
- Bot finale evidence: route event `act3_lower_dome_choice` resolved, boss `act3_drowned_star_heart` resolved, phases `[descent,heart,breach]`, boss cards played `40`, boss reward proof present, boss aftermath present, retries `0`, blockers none.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T14-30-21-555Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed with `rootChildCount=1`, `brightPixels=226951`, `colorBuckets=663`.

### TASK-024: Bot-Proven Summon Reveal Gate

Status: `done`

Goal: make gacha/summon evaluation depend on the playable user-mode flow: rates disclosure before spending, a real roll click, visible animated reveal, full result ledger, resource/pity/history deltas, and critic scoring that blocks high gacha appeal without that proof.

Implemented:

- Added a project-local 1920x1080 summon chamber raster background at `public/assets/generated/starlit-covenant-summon-chamber-codex.png`, generated by `scripts/generate-summon-chamber.cjs`.
- Wired the summon chamber into the runtime CSS asset variables and the Summon screen.
- Expanded `SummonView` with a cinematic stage, animated reveal steps, a large featured result, full 1/10-pull ledger, result summary, collection count, duplicate/sigil proof, and `data-*` attributes for bot inspection.
- Added summon reveal animations: chamber pulse, floating cards, result cut-in, portrait arrival, rarity flare, and ledger pop.
- Extended the user-mode bot with summon panel/rates/result state capture, rates-before-roll proof, resource delta proof, pity delta proof, history proof, reveal animation proof, and milestone screenshots `summon-panel.png`, `summon-rates.png`, `summon-result.png`.
- Extended the user-aligned critic so visual/gacha appeal, animations, economy, gameplay, F2P, and paid willingness cannot pass the gate without bot-proven summon flow.
- Added regression tests for 10-pull SR guarantee, duplicate sigils/copies, pull history cap, and the 16:9 summon chamber asset.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `node --check scripts\generate-summon-chamber.cjs` passed.
- `npm run assets:build` passed.
- `npm test` passed 52/52.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T13-45-07-015Z`.
- Bot summon evidence: rates-before-roll `true`, result count `10`, ledger count `10`, tickets spent `7`, crystals spent `480`, history delta `10`, summon animations observed.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T13-52-03-864Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed with `rootChildCount=1`, `brightPixels=226951`, `colorBuckets=663`.

### TASK-023: Act III Mini-Location Route Gate

Status: `done`

Goal: move Act III from one proof node to a small playable location with sequential dive progression, distinct combat rules, visible rewards, aftermath scenes, and user-mode bot proof.

Implemented:

- Expanded `src/data/actThree.ts` from one dive to three: `Зал соленой памяти`, `Часовая кислородной башни`, and `Риф обратного эха`.
- Added sequential Act III route locks: the oxygen tower requires `act3_salt_memory_hall`, and the echo reef requires `act3_oxygen_clock`.
- Added two Act III enemies: `oxygen_warden` and `echo_reef_siren`.
- Added three Act III combat rules: `pressure-tide`, `oxygen-debt`, and `focus-echo`, each with numeric end-turn effects.
- Added deterministic enemy portrait generation for `oxygen_warden.png` and `echo_reef_siren.png`.
- Extended the user-mode bot with `STARLIT_BOT_ACT3_REQUIRED`, Act III route-gate proof, per-node HP proof, per-rule numeric delta proof, per-dive reward proof, and screenshot scrolling to the target milestone element before capture.
- Extended the critic so story/gameplay/content scores above 7 require the full Act III mini-location proof, not just the first dive.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `node --check scripts\generate-store-assets.cjs` passed.
- `npm run assets:build` passed.
- `npm test` passed 48/48.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T12-30-58-523Z`.
- Bot Act III evidence: seen/started/resolved `act3_salt_memory_hall`, `act3_oxygen_clock`, `act3_echo_reef`; rules `pressure-tide`, `oxygen-debt`, `focus-echo`; cards 75; turns 25; reward proof 3/3; aftermath 3/3; retries 0.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T12-40-06-715Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed with `rootChildCount=1`, `brightPixels=226948`, `colorBuckets=665`.

### TASK-022: Act III First Dive and User-Mode Proof Gate

Status: `done`

Goal: respond to the user's black-screen/playability critique by making the next evaluation cycle depend on a real user-mode bot run through a newly playable Act III slice, not screenshot-only review.

Implemented:

- Added `src/data/actThree.ts` with `Подводный архив / Зал соленой памяти`, heroine briefing, aftermath, reward, and `pressure-tide` rule.
- Added `src/game/actThreeCombat.ts` with live combat start bonuses and `Давление глубины`: ending a turn without shield causes a numeric HP penalty.
- Added `completedActThreeDives` save/progression state, migration defaults, one-time rewards, and Act III gate helpers.
- Added `abyss_scribe` enemy data and reproducible `public/assets/enemies/abyss_scribe.png` generation.
- Added Act III UI: locked/unlocked panel after Act I, unlock after Act II Arbiter, dive card, combat brief with numeric `data-*` proof, reward marker, and aftermath panel.
- Added Act III water/pressure animations: `act-three-current`, `act-three-dive-rise`, `pressure-pulse`.
- Extended the user-mode bot to require Act III gate, start, live combat, cards played, turn ended, pressure delta, reward, and aftermath proof.
- Extended the critic so story/gameplay/content cannot score above 7 without bot-proven Act III first dive.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `node --check scripts\generate-store-assets.cjs` passed.
- `npm run assets:build` passed.
- `npm test` passed 46/46.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T11-48-30-576Z`.
- Bot Act III evidence: started/resolved `act3_salt_memory_hall`, enemy `abyss_scribe`, rule `pressure-tide`, cards 29, turns 7, enemy HP 62 -> 0, reward proof present, aftermath seen.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T11-55-19-652Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed with `rootChildCount=1`, `brightPixels=226952`, `colorBuckets=663`.

### TASK-014: Victory Reward Animation Stage

Status: `done`

Goal: raise animation/feedback quality beyond the previous 7/10 by making real post-combat rewards feel animated and celebratory in user-mode play, not only in store screenshots.

Owner roles:

- Art/UX: add a compact victory reward stage that fits the combat viewport and avoids layout regressions.
- Tech Lead: keep animation names observable by the user-mode bot and disabled by reduced-motion settings through existing global rules.
- QA Lead: verify the strict bot still completes Act I and observes the new animation names during reward states.
- Critic: raise animation score only from bot-observed reward-stage animation evidence.

Acceptance criteria:

- Reward panel includes a visible victory stage with animated burst, orbit, card preview, and loot count feedback.
- New CSS animation names are observable in user-mode bot evidence: `victory-cascade`, `reward-orbit`, `card-acquire-glow`.
- Combat document overflow remains 0, and reward additions do not hide critical actions or card art.
- `npm test`, `npm run build`, strict bot, and user-aligned critic pass.
- User-aligned critic raises `Анимации и feedback` only if the bot sees the new reward-stage animations.

Current cycle work:

- Added `VictoryRewardStage` to the real post-combat `reward-panel`.
- Added compact animated reward visuals: victory burst shards, orbiting spark, card acquire glow, loot count pop, and sweeping light.
- Added `victoryShardStyle()` for deterministic shard directions and timing.
- Updated `scripts/user-aligned-critic.cjs` to require source support plus bot-observed `victory-cascade`, `reward-orbit`, and `card-acquire-glow` before animation score can reach 8/10.

Current verification:

- `node --check scripts\user-aligned-critic.cjs` passed.
- `npm test` passed 21/21.
- `npm run build` passed.
- Strict bot run passed: `test-results/user-mode-bot/2026-06-17T07-13-05-907Z`.
- Bot evidence: `campaignCompletionSeen=true`, actions 236, battlesStarted 7, rewardsClaimed 10, retries 0, lostScreensSeen 0, maxScrollOverflow 0, combatOverflowSteps 0, cardArtMissingSnapshots 0, minPlayerHp 14.
- Bot observed animations include `reward-pop`, `victory-cascade`, `reward-sweep`, `victory-shard`, `reward-orbit`, `card-acquire-glow`, `loot-count-pop`, `phase-slash`, `enemy-hit-shake`, and `impact-pulse`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T07-16-19-422Z`, minimum score 7/10, visual 8/10, animations 8/10, card accessibility/images 8/10.

### TASK-013: Signature Card Art Pipeline

Status: `done`

Goal: raise visual/gacha appeal and card-image quality beyond the previous 7/10 gate by giving heroine signature cards their own project-local raster illustrations instead of reusing the same portrait on every card.

Owner roles:

- Art/UX: create card-specific visual motifs for heroine signature cards without embedding non-localized text into the PNG.
- Tech Lead: keep asset generation deterministic and connected to the existing `assets:build` pipeline.
- QA Lead: verify card art files exist, have stable dimensions, still render in user-mode play, and do not break the strict bot gate.
- Critic: score visual/card criteria from bot evidence plus asset/source inspection, not from screenshots alone.

Acceptance criteria:

- `npm run assets:build` generates 12 files under `public/assets/cards/`.
- `CardDefinition.art` points signature cards to those files.
- Combat hand, reward choices, and deck rows use `cardArtSrc()` so card-specific art appears automatically.
- Asset regression tests verify every `CardDefinition.art` file exists and is 768x1024.
- Strict user-mode bot still reaches `АКТ I ЗАВЕРШЕН` with no missing card art, offscreen hand, obscured action, retry, or loss blocker.
- User-aligned critic recognizes the signature-card art set and raises visual/card criteria when evidence supports it.

Current cycle work:

- Added `scripts/generate-card-assets.cjs`, a deterministic Sharp compositor that creates 12 768x1024 signature card PNGs from Codex-generated heroine portraits and key art.
- Connected the card-art compositor to `npm run assets:build`.
- Added optional `CardDefinition.art` and assigned it to all 12 heroine signature cards.
- Updated `cardArtSrc()` to prefer `card.art` before heroine portrait fallbacks.
- Added a regression test for signature card art file presence and dimensions.
- Updated `scripts/user-aligned-critic.cjs` so visual/card scoring sees the 12-file signature-art set.
- Attempted built-in `image_gen` full-card generation first; this environment did not persist the new PNGs under `C:\Users\Suoriks\.codex\generated_images`, so no external fallback was used.

Current verification:

- `npm run assets:build` passed and produced 12 card PNGs plus `public/assets/cards/manifest.json`.
- Visual inspection passed for representative `lunar_cut`, `comet_encore`, `golden_barrier`, and `empty_star` card assets.
- `node --check scripts\generate-card-assets.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `npm test` passed 21/21.
- `npm run build` passed.
- Strict bot run passed: `test-results/user-mode-bot/2026-06-17T06-55-36-635Z`.
- Bot evidence: `campaignCompletionSeen=true`, actions 250, battlesStarted 7, rewardsClaimed 10, retries 0, lostScreensSeen 0, maxScrollOverflow 0, combatOverflowSteps 0, offscreenHandSnapshots 0, cardArtMissingSnapshots 0, obscuredCriticalActionSnapshots 0, minPlayerHp 10.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T06-58-53-072Z`, minimum score 7/10, visual 8/10, card accessibility/images 8/10.

### TASK-012: User-Mode Playability and User-Aligned Critic Rebuild

Status: `done`

Goal: reset the evaluation process after the black-screen/screenshot-only failure and align the critic with the user's baseline scores: visual 4/10, story 0/10, gameplay 0/10 until the playable build proves otherwise.

Owner roles:

- QA Lead: use `npm run bot:playtest` as the first gate; inspect `summary.json`, `playtest.jsonl`, and screenshots from the same run.
- Critic: score only from bot evidence and current playable UI, using `docs/user_aligned_critic.md` and `npm run critic:user`.
- Game Designer: fix real first-session blockers before store-shot polish: card visibility, tutorial clarity, early balance, economy explanation, and content-scope clarity.
- Art/UX: add actual in-game animations and card art in user-facing combat/reward/deck surfaces, not only screenshot showcases.

Acceptance criteria:

- Bot logs health, viewport, visible buttons, coordinates, player/enemy HP, energy, hand cards, card art presence, reward/loss screens, animations, and playability verdict.
- `npm run bot:playtest:strict` fails when cards are offscreen, critical actions are visually obscured, card art is missing, the app is blank, or the bot hits early loss/retry blockers. Raw document overflow is logged as a UX warning when required controls remain visible and clickable.
- `npm run critic:user` reads the latest bot run and writes a score report under `test-results/user-aligned-critic`.
- First-session UI answers: who the player is, where the game is set, where the route goes, why combat happens, what the lore conflict is.
- Tutorial explains HP, energy, hand, enemy intent, cards, stella, crystals, tickets, and memory sigils before those systems matter.
- Combat hand is visible in a 1440x900 user viewport without requiring scroll.
- Cards in combat, rewards, and deck list have visible artwork.
- Victory/reward/card/impact feedback has visible animation unless reduced-motion mode is enabled.
- Starting gacha resources no longer allow most of the 12-heroine roster to unlock before the fourth enemy.

Current cycle work:

- Added `scripts/user-mode-playtest-bot.cjs` with user-mode Playwright control, seeded randomness, state logs, health screenshots, coordinates, HP/resource/card logs, and playability verdict.
- Added `docs/user_aligned_critic.md` with the user's baseline and hard scoring caps.
- Added `scripts/user-aligned-critic.cjs` and `npm run critic:user` to score from bot evidence instead of screenshots.
- Added `src/data/onboarding.ts` to keep onboarding, lore answers, currency guide, and campaign roadmap out of `App.tsx`.
- Added in-game card art slots for combat hand cards, reward cards, and deck list cards.
- Added compact first-session world briefing, campaign roadmap, and currency explanation.
- Reduced starting gacha resources from 2400 crystals/3 tickets to 320 crystals/2 tickets.
- Changed combat layout so the hand and end-turn action stay visible and clickable in a 1440x900 user viewport.
- Added visible card/reward/impact/victory feedback animations and made the bot verify observed animation names.
- Added an explicit `АКТ I ЗАВЕРШЕН` state after the final act boss so user-mode playability requires real act completion, not just no crash.
- Rebalanced early elites/bosses and strengthened bot combat heuristics around enemy intent, incoming damage, shield, and healing.

Current verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `npm test` passed 20/20.
- `npm run build` passed.
- Strict bot run passed after the combat layout fix: `test-results/user-mode-bot/2026-06-17T06-21-01-366Z`.
- Bot evidence: `campaignCompletionSeen=true`, actions 248, battlesStarted 7, rewardsClaimed 10, retries 0, lostScreensSeen 0, maxScrollOverflow 0, combatOverflowSteps 0, offscreenHandSnapshots 0, cardArtMissingSnapshots 0, obscuredCriticalActionSnapshots 0, minPlayerHp 4.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T06-24-28-800Z`, minimum score 7/10.
- Residual UX warning closed: combat document overflow is now 0 in the strict user-mode bot run.

### TASK-011: Product Proof and Store Density Pass

Status: `rejected`

Goal: close Cycle 12 sub-7 scores by making screenshot 08 feel like a concrete premium supporter product and reducing text-heavy marketing-panel density in screenshots 02/06/07/08.

Rejection reason: this task was based on screenshot/store-readiness review and does not answer the user's playability critique. It remains useful only as historical store-shot polish, not as the active quality gate.

Owner roles:

- Producer: keep scope to screenshot/readability polish and packaged playability verification.
- Art/UX: make paid cosmetic objects visible at first glance: card back in combat, profile frame before/after, artbook pages, OST tracklist.
- QA Lead: rerun screenshot capture, dimension checks, tests, build, packaged smoke, and critic gate.

Acceptance criteria:

- Screenshot 08 shows a large base/supporter outfit split plus concrete product proofs: combat card back, artbook page previews, OST tracklist, and profile frame comparison.
- Screenshots 02/06/07 reduce explanatory text and remove cropped/partial UI elements.
- Screenshot 07 contains no clipped lower cosmetic row.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, packaged smoke, and independent critic gate all pass.
- If the main `dist-electron/win-unpacked` directory is locked by an open user-launched game, package and smoke-test `dist-electron-candidate/win-unpacked` without closing the user's window.

Current cycle work:

- Reworked `FounderPremiumSpread` into product proof blocks: in-combat card back, three-page artbook preview, OST tracklist, and profile frame before/after.
- Reduced text in memory consequence, operation payoff, and character trust screenshots.
- Hid the clipped character cosmetic proof row from `07_character_trust.png`.
- Added env overrides to packaging and packaged smoke scripts so a candidate build can be verified while the main exe is open.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh ordered 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Default `npm run electron:pack` was blocked by the user-opened `Starlit Covenant.exe` holding `dist-electron/win-unpacked`.
- Candidate package passed: `STARLIT_PACKAGE_ROOT=dist-electron-candidate node scripts/package-electron-dir.cjs`.
- Candidate packaged smoke passed: `STARLIT_EXE_PATH=dist-electron-candidate\win-unpacked\Starlit Covenant.exe npm run electron:smoke`.
- Independent critic Lorentz is reviewing the fresh screenshots.

### TASK-009: Supporter DLC Value Frame

Status: `review`

Goal: close the last Cycle 11 sub-7 score by making screenshot 08 feel like a desirable optional premium DLC/supporter item instead of a UI list.

Owner roles:

- Producer: keep scope to screenshot 08 and minor 01 density.
- Art/UX: make base/supporter comparison and premium bundle value obvious at first glance.
- QA Lead: rerun screenshot, smoke, build, package, and critic gate.

Acceptance criteria:

- Screenshot 08 has a large `базовый образ / регалия поддержки` split view.
- Screenshot 08 shows 2-3 card backs at the same scale and a prominent `40 стр. артбука + 12 треков` bundle.
- `без силы / только косметика` is visually close to the price.
- Screenshot 01 is slightly less analytically dense while keeping critical choice and risk/reward.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, `npm run electron:pack`, and `npm run electron:smoke` pass.
- Independent critic scores all seven criteria at 7/10 or higher.

Scope exclusions:

- No real checkout/payment implementation.
- No new economy or combat balance systems.
- No external image API/OpenRouter/OpenClaw generation path.

Current cycle work:

- Rebuilt `FounderPremiumSpread` into a DLC-style layout with left value/price copy, a large base/supporter split view, and a right premium bundle board.
- Added three same-scale card backs (`Ирис`, `Архив`, `Босс`) and made `40 стр. артбука + 12 треков` a prominent media bundle.
- Moved `без силы / только косметика` directly under the price.
- Slightly reduced screenshot 01 density by hiding the store-shot eyebrow and removing the duplicate result line in the forecast panel.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh ordered 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Playwright smoke passed, including `character-shot`, `.premium-split-view`, and `.premium-cardback-set` isolation.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.
- Hotfix verification now also requires `npm run electron:smoke` so the packaged executable must render `.app-shell`, visible campaign text, valid image paths, and a nonblank screenshot.
- Independent critic gate failed Cycle 12 on paid-support trust at 6/10 and Steam readiness at 6.5/10; accepted follow-up is TASK-011.

### TASK-008: Fun Payoff and Trust Pass

Status: `review`

Goal: close Cycle 10 sub-7 scores by making the carousel feel more exciting to play and more trustworthy before any paid support ask.

Owner roles:

- Producer: remove or demote monetization-risk frames before supporter cosmetics.
- Game Designer: make the first combat screenshot feel like a tense choice with a visible reward.
- Art/UX: turn operation rewards and supporter value into rich, concrete, less wireframe compositions.
- QA Lead: rerun screenshot, smoke, build, package, and critic gate.

Acceptance criteria:

- Screenshot 01 reads as a critical combat decision with risk/reward and less analytical overload.
- Screenshot 06 reads as a rich reward payoff, not a schematic operation panel.
- Screenshot 07 no longer lowers trust through a standalone gacha/monetization impression.
- Screenshot 08 shows concrete supporter value, stronger free-mechanics reassurance, and price as secondary information.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, and `npm run electron:pack` pass.
- Independent critic scores all seven criteria at 7/10 or higher.

Scope exclusions:

- No real checkout/payment implementation.
- No new economy or combat balance systems.
- No external image API/OpenRouter/OpenClaw generation path.

Current cycle work:

- Combat screenshot now says `Критический выбор`, adds `Если ждать` vs `Если нажать`, and makes the phase-break payoff more explicitly risk/reward.
- Operation payoff now has art-backed loot cards, an art-backed chest, a visible SSR-choice reward, and richer reward-case objects.
- Screenshot 07 is now `07_character_trust.png`, a capture-only collection frame about party trust, character attachment, and cosmetic visibility without gacha monetization pressure.
- Supporter cosmetics now include base/supporter comparison, quantified contents, and stronger "вся механика бесплатна" reassurance.
- `docs/steam_release_plan.md` was updated to replace the old summon screenshot entry with the character trust frame.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh ordered 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Playwright smoke passed, including `character-shot` isolation for `.character-trust-showcase`.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.
- Independent critic gate failed Cycle 11 only on paid-support trust at 6/10; accepted follow-up is TASK-009.

### TASK-007: Steam Pitch Order and Supporter Value Pass

Status: `review`

Goal: close Cycle 9 sub-7 scores by proving gameplay value before monetization and making paid support feel optional, premium, and less price-led.

Owner roles:

- Producer: enforce carousel order and keep monetization last.
- Art/UX: make supporter cosmetics read as premium objects, not checkout pressure.
- Game Designer: keep the first frames focused on action, consequence, deckbuilding, and route.
- QA Lead: rerun screenshot, smoke, build, package, and critic gate.

Acceptance criteria:

- First four screenshots are gameplay/action, consequence, deckbuilding, and route/progression proof before any shop/support frame.
- Founder/support screenshot is last, uses reduced price hierarchy, and sells cosmetic/support quality before dollars.
- VN/confrontation screenshot has clearer emotional stakes and less generic UI feel.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, and `npm run electron:pack` pass.
- Independent critic scores all seven criteria at 7/10 or higher.

Scope exclusions:

- No real checkout/payment implementation.
- No combat balance/content expansion.
- No external image API/OpenRouter/OpenClaw generation path.

Current cycle work:

- Reordered screenshot capture so `01` is combat, `02` is memory consequence, `03` is deckbuilding, `04` is campaign route, and shop/support is last.
- Renamed capture outputs to match the new Steam pitch order: `01_boss_combat_result.png` through `08_supporter_cosmetics.png`.
- Changed founder/support copy to optional Russian supporter cosmetics, with reduced price hierarchy and proof that the cosmetic is visible in story scenes and battle cards.
- Added confrontation stakes cards and fixed the boss image shell so the VN confrontation no longer renders as a narrow cropped strip.
- Updated `docs/steam_release_plan.md` to match the new screenshot file order.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh ordered 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Playwright smoke passed: normal combat shows `СЛОМ ФАЗЫ` and `-18 ОЗ`, no `store-shot` leak, and campaign/combat/deck/operation/founder capture components are isolated.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.
- Independent critic gate failed Cycle 10 on fun/engagement, paid-support trust, and store readiness; accepted follow-up is TASK-008.

### TASK-006: Click-Moment Store Readiness Polish

Status: `review`

Goal: close Cycle 8 sub-7 scores by making the main gameplay screenshot feel like a click-worthy combat moment and tightening the weakest store shots.

Owner roles:

- Producer: keep scope to visual/store-shot polish.
- Game Designer: make combat target, resource, threat, and payoff instantly readable.
- Art/UX: remove empty/dead space in screenshots 05/06 and strengthen Founder value hierarchy.
- QA Lead: rerun screenshot, smoke, build, package, and critic gate.

Acceptance criteria:

- Combat screenshot shows one selected card, targeting/VFX toward the boss, combo count, energy, boss ОЗ, incoming response, and `-18 ОЗ` phase break.
- Deckbuilder and operation screenshots feel filled and reward/card rich at Steam thumbnail scale.
- Founder Pack shows distinct premium object previews; price does not dominate value.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, and `npm run electron:pack` pass.
- Independent critic scores all seven criteria at 7/10 or higher.

Current cycle work:

- Combat screenshot now has a selected `Лунный Разрез` spotlight, targeting beam, target reticle, boss ОЗ, energy state, response forecast, `Комбо 2/3`, and `СЛОМ ФАЗЫ`.
- Deckbuilder store shot now uses illustrated card-art windows from existing local generated/character/enemy assets instead of empty card placeholders.
- Operation payoff shot now has larger reward objects, token badges, card/ticket stacks, and denser reward-case panels.
- Founder Pack store shot now uses wider columns, smaller price hierarchy, concrete premium inclusions, and non-clipping copy.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Playwright smoke passed: normal combat shows `СЛОМ ФАЗЫ` and `-18 ОЗ`, no `store-shot` leak, and campaign/combat/deck/operation/founder capture components are isolated.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.
- Independent critic gate failed Cycle 9 on paid-value trust and Steam screenshot order/readiness; accepted follow-up is TASK-007.

Scope exclusions:

- No combat balance changes.
- No real payments.
- No new liveops/legal/charity systems.

## Review / Testing

### TASK-005: Gameplay-First Store Readiness Polish

Status: `review`

Goal: close Cycle 7 sub-7 scores by making the store carousel prove the game before it asks for support.

Owner roles:

- Producer: keep scope to store-shot presentation and localization.
- Game Designer: make the combat screenshot read as an actual decision.
- Art/UX: reduce mock-like composition and emphasize play value.
- QA Lead: rerun screenshot, smoke, build, package, and critic gate.

Acceptance criteria:

- Combat screenshot shows played cards, remaining hand, energy, boss ОЗ, boss response, and `-18 ОЗ` phase-break result.
- First four screenshots sell story, VN boss conflict, readable combat, and memory consequence before monetization.
- Visible store-shot English is removed unless it is an unavoidable product acronym.
- Normal combat remains interactive outside `store-shot`.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, and `npm run electron:pack` pass.
- Independent critic scores all seven criteria at 7/10 or higher.

Scope exclusions:

- No real payment integration.
- No new combat balance or content systems.
- No new checkout, liveops, legal, or charity implementation.

Current cycle work:

- Rebuilt `CombatStoreShowcase` as a store-shot-only gameplay decision scene with chain cards, remaining hand, energy, boss ОЗ, incoming response, and result forecast.
- Localized visible memory/rewrite labels.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- Playwright smoke passed: visible `-18 ОЗ`, `СЛОМ ФАЗЫ`, `.store-combat-hand`, `.store-forecast-panel`, and no `store-shot` leak.
- DOM invariants passed for campaign, combat, deck, operation, and founder store-shot components.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.

## Review / Testing

### TASK-004: Final Store-Readiness Clarity Polish

Status: `review`

Goal: close the remaining sub-7 criteria without adding new systems.

Owner roles:

- Producer: keep this as polish, not scope expansion.
- Art/UX: improve screenshot composition and paid-value preview.
- Game Designer: keep combat loop readable.
- QA Lead: validate screenshots, smoke, build, and package.

Acceptance criteria:

- Combat screenshot has one non-conflicting payoff message: Weak Spot/Lunar Cut equivalent -> `-18 ОЗ` + phase break.
- Combat store shot hides or de-emphasizes logs and secondary terms that contradict the main result.
- Founder Pack shows default/founder cosmetic comparison and concrete previews for card back, artbook, OST, and profile frame.
- Summon result screenshot fills the frame with the UR result and no large empty right side.
- Operations list screenshot is replaced by an operation reward/progression payoff screenshot.
- `npm test`, `npm run build`, `npm run screenshots:capture`, Playwright boss smoke, and `npm run electron:pack` pass.
- Independent critic re-scores all seven criteria at 7/10 or higher.

Scope exclusions:

- No real payment integration.
- No liveops system changes.
- No new gameplay balance/content beyond presentation data already in the vertical slice.

Current verification:

- `npm test` passed 20/20.
- `npm run build` passed.
- `npm run screenshots:capture` produced 8 fresh 1920x1080 PNGs.
- Screenshot dimension check passed: all 8 files are 1920x1080.
- DOM store-shot invariants passed: campaign summary, combat showcase, deck showcase, operation payoff, and founder premium spread visible only where intended.
- Playwright boss smoke passed: `Слабое место` + `Лунный Разрез` -> `-18 ОЗ` + `СЛОМ ФАЗЫ`, no `store-shot` leak.
- `npm run electron:pack` packaged `dist-electron/win-unpacked/Starlit Covenant.exe`.

Cycle 7 verification:

- Campaign route lower whitespace is filled by a route summary.
- Deckbuilder screenshot uses a focused store-shot deck showcase with localized card/strategy text.
- Operation screenshot is now a reward/progression payoff screen with large loot objects, score, progress, and repeat loop.
- Founder Pack screenshot is localized as a founder/cosmetic support spread with generated key art and concrete bonus previews.
- `npm test`, `npm run build`, `npm run screenshots:capture`, screenshot dimension checks, Playwright smoke, DOM invariants, and `npm run electron:pack` passed.

Cycle 5 verification:

- Repeated top header is hidden in store-shot mode.
- Operation reward payoff has 3 concrete outcome cards.
- Summon result has a full-height UR reveal panel.
- Founder Pack has 4 explicit value items and a generated key-art founder skin preview.
- `npm test`, `npm run build`, `npm run screenshots:capture`, DOM invariants, Playwright smoke, and `npm run electron:pack` passed again.

Cycle 6 verification:

- Combat store-shot uses a dedicated action showcase; the normal combat HUD remains interactive outside `store-shot`.
- Founder Pack store-shot uses a dedicated premium spread; the normal shop UI remains available outside `store-shot`.
- DOM invariants confirmed `combat-store-showcase` and `founder-premium-spread` are visible only during store capture.
- `npm test`, `npm run build`, `npm run screenshots:capture`, Playwright visible phase-break smoke, screenshot dimension checks, and `npm run electron:pack` passed.

### TASK-003: Third Store-Readiness Polish Cycle

Status: `review`

Goal: turn the current vertical slice from system/menu evidence into three selling moments: emotional consequence, readable combat climax, and real paid-value preview.

Owner roles:

- Scope Guardian: keep changes limited to current vertical slice presentation.
- Producer: enforce acceptance criteria.
- Tech Lead: keep capture/UI changes maintainable.
- Art/UX: validate screenshots visually.
- QA Lead: run regression and capture checks.

Acceptance criteria:

- Store screenshots hide non-selling side navigation and resource HUD during capture without changing normal in-game navigation.
- Combat screenshot explains the loop in one glance: `1 -> 2 -> 3`, played cards, damage payoff, and boss reaction.
- Story consequence screenshot shows an emotional before/after, including an erased/restored ally or memory.
- Founder Pack screenshot visually previews cosmetics/support value: skin, card back, artbook/OST/profile frame, and non-P2W fairness.
- `npm test`, `npm run build`, `npm run screenshots:capture`, and `npm run electron:pack` pass.
- Independent critic re-scores all seven criteria.

Scope exclusions for this task:

- No real Steam checkout, regional pricing, refunds, EULA/legal integration.
- No full season pass, liveops, or charity pipeline.
- No real campaign branching/save-state rewrite system.
- No new bosses, cards, heroines, or combat balance refactor.
- No separate marketing, performance, legal, or localization agent unless a concrete blocker appears.

Risks to watch:

- Memory consequence copy must stay framed as a showcase preview unless a real route node/boss-rule system is implemented.
- Combat `phase-break` currently depends on high damage; screenshot seed must keep the Weak Spot -> Lunar Cut payoff stable.
- `store-shot` uses a temporary `body` class and must always be removed after capture/click.
- Founder Pack must visually emphasize cosmetics and support value, not checkout pressure.
- `App.tsx` continues to grow; after the gate, extract showcase/presentation panels into components.

### TASK-002: Cycle 2 Store Set Rebalance

Status: `review`

Implemented:

- Memory rewrite consequence screen.
- Deck archetype analysis module and deckbuilder panel.
- UR summon result screenshot.
- Founder support screen.

Rejected by critic as insufficient because story emotion, combat readability, fun payoff, paid value, and Steam readiness stayed below 7/10.

## Done

### TASK-021: Act II Route Events and Phased Arbiter Gate

Status: `done`

Implemented:

- Added three Act II route events: switchyard after the first station, echo car after the second station, and debt gate before the Arbiter.
- Route events now persist in `AccountState.actTwoRouteEventLedger`, migrate safely from older saves, and cannot be farmed repeatedly.
- Starting station 2/3 is locked until its required route event is resolved; the Arbiter is locked until all station contracts, prep ledger entries, and route events are complete.
- Route-event choices change live combat starts: checked switch gives +7 shield, rescued passengers add enemy Weak, and spent debt gives the Arbiter fight extra focus/energy with extra enemy shield.
- The Arbiter now exposes three live phases, `opening`, `verdict`, and `derailment`; verdict/derailment trigger once at HP thresholds and are visible in the combat brief and log.
- The strict user-mode bot now records route event IDs, selected choices, persistence proof, next-station lock proof, mini-boss route-event lock proof, route-event combat deltas, and all Arbiter phases.
- The user-aligned critic now requires route-event and phased-boss evidence before story/gameplay/content scores can exceed 7/10.
- Added regression tests for route event data, contract locking, one-time route-event rewards, strict mini-boss route-event unlock, route-event combat effects, phase-rule one-shot behavior, and save migration.

Verification:

- `node --check scripts\user-mode-playtest-bot.cjs` passed.
- `node --check scripts\user-aligned-critic.cjs` passed.
- `npm run assets:build` passed.
- `npm test` passed 40/40.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T11-07-41-173Z`.
- Bot evidence: actions 405, battles started 11, cards played 275, turns ended 83, rewards claimed 17, retries 0, lost screens 0, offscreen hand 0, missing card art 0, obscured critical actions 0.
- Bot proved Act II contracts 3/3, prep choices 3/3, route events seen/resolved/persisted 3/3, next-station lock before route event, mini-boss lock before route events, mini-boss combat routeEventCount 3, and phases `opening`, `verdict`, `derailment`.
- User-aligned critic passed in strict mode: `test-results/user-aligned-critic/2026-06-17T11-14-36-108Z/critic.md`, minimum score 8/10.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed for `dist-electron/win-unpacked/Starlit Covenant.exe`; packaged screenshot was nonblank with `brightPixels=226964`, `colorBuckets=665`, `rootChildCount=1`.

### TASK-020: Act II Route Ledger and Mini-Boss Finale Gate

Status: `done`

Implemented:

- Added persistent Act II prep ledger entries to account state, save migration, and progression completion.
- Added route-long consequence payloads for all three prep choices: witness seal, express heat, and memory debt.
- Added the Act II mini-boss finale `Арбитр Небесного вокзала` as a separate boss enemy, route stop, panel, combat brief, reward, and aftermath scene.
- Wired the mini-boss combat to the full route ledger: safe route adds HP/shield, express adds energy and enemy shield, memory wager adds energy/focus while lowering HP.
- Added a reproducible `sky_railway_arbiter.png` asset to the local asset pipeline, generated from project-local anime portrait art plus route-arbiter effects.
- Extended the user-mode bot to prove locked-before-complete state, unlocked state, persistent ledger entries, route consequences, live mini-boss combat, mini-boss reward, and aftermath.
- Extended the user-aligned critic so Act II proof now requires the mini-boss finale, not only three station contracts.
- Added regression tests for ledger persistence, duplicate prevention, consequence summary, mini-boss lock/unlock, mini-boss combat effects, one-time completion, and save migration.

Verification:

- `npm run assets:build` passed and produced `public/assets/enemies/sky_railway_arbiter.png`.
- `npm test` passed 35/35.
- `npm run build` passed.
- `npm run electron:pack` passed.
- `npm run electron:smoke` passed for `dist-electron/win-unpacked/Starlit Covenant.exe`.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T10-26-30-318Z`.
- User-aligned critic passed in strict mode: `test-results/user-aligned-critic/2026-06-17T10-33-04-496Z/critic.md`.
- Bot evidence: `battlesStarted=11`, `cardsPlayed=276`, `rewardsClaimed=14`, `actTwoContractsResolved=3`, `actTwoPrepPersistenceProof=3`, `actTwoRouteConsequencesSeen=3`, `actTwoMiniBossLockedBeforeAllContractsSeen=true`, `actTwoMiniBossUnlockProof.enabled=true`, `actTwoMiniBossCombatProof.bossId=sky_railway_arbiter`, `prepLedgerCount=3`, mini-boss reward proof present, mini-boss aftermath seen, retries 0, lost screens 0, overflow 0, missing art 0, obscured actions 0.
- Mini-boss combat proof includes route effects in live state: HP 58/58, energy 5/5, shield 6, enemy shield 8, focus 1.
- Critic minimum score stayed at 8/10 with the stricter route-ledger and mini-boss requirement.

### TASK-019: Act II Prep Choice and Story Scene Gate

Status: `done`

Implemented:

- Added a pre-contract Act II briefing panel where the player chooses one of three route preparations before entering combat.
- Added three meaningful preparation choices: safe route, express route, and memory wager.
- Wired preparation choices into real combat state rather than cosmetic text: safe route grants max HP and starting shield; express route grants max energy but gives the enemy starting shield; memory wager lowers max HP and grants max energy.
- Wired preparation choices into real rewards: express route increases crystals and experience, while memory wager adds memory sigils.
- Added Act II briefing and aftermath scenes for every current station contract so each fight has a before/after story beat.
- Updated the user-mode bot to see, select, log, screenshot, and prove Act II prep choices, combat deltas, reward deltas, briefing scenes, and aftermath scenes.
- Updated the user-aligned critic so story/gameplay/content scores above 7 require bot proof of preparation choices, live combat effects, reward effects, and before/after story scenes.
- Added regression tests for prep catalog uniqueness, combat deltas, reward deltas, reward granting through progression, and contract story data.
- Rebalanced the Act I final boss slightly after the stricter full-route bot exposed an occasional late-run loss.

Verification:

- `npm test` passed 29/29.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T09-48-25-131Z`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T09-55-48-503Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `battlesStarted=10`, `cardsPlayed=226`, `turnsEnded=65`, `rewardsClaimed=13`, `actTwoContractsRequired=3`, `actTwoContractsStarted=3`, `actTwoContractsResolved=3`, `actTwoPrepChoicesSeenIds=3`, `actTwoPrepChoicesSelectedIds=3`, `actTwoPrepCombatProof=3`, `actTwoPrepRewardProof=3`, briefing scenes 3, aftermath scenes 3, retries 0, lost screens 0, minimum player HP 26.
- Critic minimum score stayed at 8/10 across all user-aligned criteria with the stricter prep-choice and story-scene requirement.

### TASK-018: Act II Multi-Contract Route Gate

Status: `done`

Implemented:

- Raised the strict user-mode bot gate from one Act II proof fight to all three current Act II contracts.
- Added per-contract bot coverage: seen contract ids, started ids, resolved ids, completed ids, live combat ids, and combat rule names.
- Added per-contract combat screenshots: `act-two-combat-act2_railway_manifest.png`, `act-two-combat-act2_ticket_hunter.png`, and `act-two-combat-act2_conductor_oath.png`.
- Updated the user-aligned critic so story/gameplay/content scores above 7 require unique multi-contract coverage, live combat screens, and rule coverage.
- Extracted Act II combat rule handling into `src/game/actTwoCombat.ts` for direct regression coverage.
- Added regression tests for all Act II rewards, unique enemies/heroines/rules, all three rule modifiers, and Act II card-choice rewards.
- Added an Act II route map with arrival, three stations, and Act III gate so the post-Act-I screen reads as a new chapter route rather than only a task grid.
- Changed all Act II contract rewards to include a card choice; `completeActTwoContract` can now add the selected card to the library and deck.
- Fixed a reward-screen compactness issue caught by the bot where Act II reward actions could sit on the viewport edge after long fights.

Verification:

- `npm test` passed 25/25.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T09-01-36-113Z`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T09-06-53-702Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `battlesStarted=10`, `cardsPlayed=222`, `turnsEnded=70`, `rewardsClaimed=13`, `actTwoContractsRequired=3`, `actTwoContractsStarted=3`, `actTwoContractsResolved=3`, `actTwoCombatRulesSeen=[time-tax,speed-shield,memory-bargain]`, retries 0, lost screens 0, missing card art 0, offscreen hand snapshots 0, obscured critical actions 0, combat overflow 0.
- Pre-fix bot run `test-results/user-mode-bot/2026-06-17T08-45-43-276Z` is retained as process evidence: it passed all three contracts but failed the gate on two obscured reward-action samples before the compact reward fix.
- Critic minimum score stayed at 8/10 across all user-aligned criteria with the stricter multi-contract requirement.

### TASK-017: Act II Combat Contract Gate

Status: `done`

Implemented:

- Converted the first Act II contract from an instant reward button into a real combat encounter that uses the existing battle loop.
- Added explicit Act II combat data: each contract now has a playable `enemyId` and a rule type (`time-tax`, `speed-shield`, or `memory-bargain`).
- Added battle-origin tracking so campaign wins still resolve campaign nodes, while Act II victories resolve contracts through `completeActTwoContract`.
- Added an Act II combat brief inside the live battle view with the contract rule, narrative condition, and reward preview.
- Extended the user-mode bot to require `actTwoContractsStarted > 0` and `actTwoContractsResolved > 0`, and to capture `act-two-combat.png`.
- Extended the user-aligned critic so Act II proof requires bot-observed start and completion of an actual contract fight, not only a static panel.
- Fixed a user-mode blocker caught by the bot: the victory reward action could be visible but overlapped by the combat hand after an Act II win.

Verification:

- `npm test` passed 23/23.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T08-24-53-993Z`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T08-32-55-505Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `battlesStarted=8`, `cardsPlayed=144`, `turnsEnded=48`, `rewardsClaimed=11`, `actTwoContractsStarted=1`, `actTwoContractsResolved=1`, `guidedCoachSeen=19`, `economyPlannerSeen=1`, `supportValueProofSeen=1`, retries 0, lost screens 0, missing card art 0, offscreen hand snapshots 0, obscured critical actions 0, combat overflow 0.
- Failed pre-fix bot run `test-results/user-mode-bot/2026-06-17T08-20-19-926Z` is retained as process evidence: it caught the overlapped `Забрать` action after Act II victory before the UI fix.
- Critic minimum score stayed at 8/10 across all user-aligned criteria after the contract-combat gate.

### TASK-016: Guided Economy and Support Proof Gate

Status: `done`

Implemented:

- Added a campaign `GuidedCoachPanel` that derives live onboarding steps from account progress and the current route node.
- Added an `EconomyPlannerPanel` to Missions with current balances, upgrade/summon/quest/operation decisions, and direct navigation actions.
- Added a `SupportValueLedger` to Shop proving the supporter pack is cosmetics/media only, has `0` combat power, respects preview spend limits, and treats the charity route as a future auditable checkout line.
- Added tab-change scroll reset so navigation after a scrolled Act II panel opens the next section at the top.
- Extended the user-mode bot to inspect guided coach, economy planner, and support proof after campaign/Act II progress.
- Extended the bot to save milestone screenshots: `guided-coach.png`, `act-two.png`, `economy-planner.png`, and `support-value-proof.png`.
- Extended the critic so tutorial, economy, F2P willingness, and paid willingness can score above 7 only when those surfaces are proven by user-mode bot evidence.

Verification:

- `npm test` passed 22/22.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T07-59-59-971Z`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T08-02-13-305Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `actTwoContractsResolved=1`, `guidedCoachSeen=15`, `economyPlannerSeen=1`, `supportValueProofSeen=1`, retries 0, lost screens 0, missing card art 0, offscreen hand snapshots 0, obscured critical actions 0.
- Critic minimum score improved to 8/10 across all criteria.

### TASK-015: Act II Playable Contract Preview

Status: `done`

Implemented:

- Added `src/data/actTwo.ts` with three post-Act-I contracts for the Nebesny Vokzal route.
- Added `ActTwoContract` state, save migration, initial account field, and `completeActTwoContract`.
- Added a post-Act-I Act II contract panel with heroine portraits, lore premise, run modifier, payoff, reward preview, and one-time completion buttons.
- Extended the user-mode bot so strict play does not stop at Act I; it must see the Act II panel and resolve at least one contract.
- Extended the user-aligned critic so story, gameplay, content volume, and paid-willingness scores require bot-proven Act II progress.
- Added a regression test that Act II contracts grant rewards once and cannot be duplicated.

Verification:

- `npm test` passed 22/22.
- `npm run build` passed.
- Strict bot passed: `test-results/user-mode-bot/2026-06-17T07-33-15-930Z`.
- User-aligned critic passed: `test-results/user-aligned-critic/2026-06-17T07-36-41-070Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `actTwoPanelsSeen=2`, `actTwoContractsResolved=1`, retries 0, lost screens 0, missing card art 0, offscreen hand snapshots 0, obscured critical actions 0.

### TASK-010: Packaged Electron Black Screen Regression

Status: `done`

Implemented:

- Fixed packaged black screen by setting Vite `base` to relative output paths.
- Added `src/ui/assets.ts` so runtime image paths work in both dev server and packaged `file://` mode.
- Moved CSS background art to runtime CSS asset variables so packaged CSS does not resolve `dist/assets/assets/...`.
- Added `npm run electron:smoke`, which launches `dist-electron/win-unpacked/Starlit Covenant.exe`, waits for `.app-shell`, checks visible campaign text, checks for broken absolute `file:///assets` image URLs, and saves `test-results/packaged-electron-smoke.png`.

Verification:

- `npm test` passed 20/20.
- `npm run electron:pack` rebuilt the Windows unpacked package.
- `npm run electron:smoke` passed with 152170 bright pixels and 785 color buckets in the packaged screenshot.

### TASK-001: Cycle 1 Boss/VN Showcase

Status: `done`

Implemented:

- Dedicated boss VN confrontation.
- Combat result moment from real combat state.
- 8-shot screenshot pipeline.
- Initial modularization of header/settings/helpers.
- Regression tests for daily state and combat presentation.

## Later / Post-Release

- Full liveops calendar.
- Real checkout integration.
- Separate marketing/localization/license-audit agents.
- Additional game modes beyond the current vertical slice.
- Trailer production.
- English screenshot localization pass unless Steam positioning requires it before the current gate.
