# Development Log

## 2026-07-11 reliability and architecture pass

- Split the initial UI further: Summon, Collection, Archive, Shop and the rates dialog now load as feature chunks with their own CSS; shared heroine-card, meter, currency and dialog-focus helpers are reusable modules.
- Replaced post-render DOM mutation localization with render-time translation, added curated semantic overrides and runtime matching for evaluated combat-log templates, and made missing offline RU/EN entries fail `npm run check`.
- Added schema-v2 save validation, legacy migration and normalization, import/export, reset backup/undo, storage error reporting and a protected recovery quarantine. Invalid, unrelated or future-version saves now block autosave until an explicit import or fresh start.
- Fixed combat turn ordering so player end-turn/zone effects resolve before the enemy intent. Adopted an explicit loss-first simultaneous-lethal policy and prevented Elisa counters after lethal incoming damage.
- Made independent energy taxes additive and source-aware, including boss phases crossed together and enemy-intent taxes, while capping the opened turn at one usable energy and deduplicating each source.
- Activated all twelve owned-heroine combat passives plus bounded level/trust/copy roster bonuses and exposed their effects in combat state, UI and logs.
- Converted 47 runtime PNG masters to 4.09 MiB of WebP derivatives (94% smaller); production omits runtime PNG copies and enforces per-chunk, eager-graph and total-distribution budgets.
- Hardened Electron with context isolation, sandboxing, web security, popup/navigation denial and production-only CSP origins. Packaged smoke now visits every lazy feature and verifies visible images.
- Expanded regression/integration coverage for save corruption/future schemas, reset/import state, dynamic English logs, accessibility bypass, combat order, phase penalties, passives and packaged asset paths.
- Final evidence: `npm run check` passed with 123 tests and the coverage gate; strict seed `20260711` passed in `test-results/final-strict-bot-pass-20260711-20260711-194802` after 745 actions and 23 battles with zero renderer errors, retries, missing art, offscreen hands or obscured actions. Electron directory packaging, lazy-screen/image smoke and the NSIS target `dist-electron/Starlit Covenant Setup 0.1.1.exe` all passed on the final build.

## Process rules

- Keep game code split into logical modules instead of growing a single UI file indefinitely.
- Add or update automated regression tests for new gameplay/progression rules.
- Use independent critic agents after meaningful product slices. Critic scoring uses a 1-10 scale; continue improvement cycles until every criterion is at least 7/10. Any criterion below 7 must produce an actionable plan: why not, and what must change to reach 7+.
- Parallelize work with agents when tasks have separate ownership, such as architecture audit, product critique, or disjoint implementation areas.
- Use the compact indie-game swarm workflow from `docs/agent_swarm.md`: critic suggestions are proposals, not automatic tasks; Scope Guardian, Producer, and Tech Lead triage decide whether they enter implementation.
- Treat Steam screenshots as product evidence. They must show real gameplay, story, UI state, and no debug/onboarding artifacts unless the screenshot is specifically about onboarding.
- Screenshot-only critic reviews are invalid. The critic must consume user-mode bot evidence from `npm run bot:playtest` and follow `docs/user_aligned_critic.md`.

## Critic Scoring Gate

Pause and present the result to the user only when every criterion is at least 7/10:

- Visual appeal.
- Story hook and character emotion.
- Gameplay readability.
- Fun/engagement.
- Willingness to download as F2P.
- Willingness to pay real money now.
- Steam screenshot/store readiness.

Scores below 7/10 must be converted into concrete backlog items before the next implementation cycle.

## Implemented

### 2026-07-11 reliability and release-hardening pass

- Replaced raw account persistence with save schema v2: a versioned envelope, legacy-v1 migration, normalization of numeric ranges and known IDs, recovery metadata, and explicit storage/quota error results.
- Added Settings-screen JSON import/export, recovery/error status messaging, reset confirmation, a separate persistent pre-reset backup, and an undo flow that can restore the previous account after relaunch.
- Connected account progression to campaign combat through `createAccountCombat()`: every owned heroine activates her roster passive, while accumulated levels, trust and copies provide capped starting HP, shield, focus and energy bonuses.
- Implemented the twelve current heroine passives as deterministic combat rules, including one-shot triggers, Elisa counter charges, Mira chain draw, Vesta elite Burn bonus and Iris adaptation to the rarest roster archetype.
- Moved RU/EN translation to React render time through the Vite/Babel transform and pure localization helpers. Dynamic content and accessible attributes now follow the selected language without a DOM `MutationObserver`, and `<html lang>` is synchronized with the account setting.
- Expanded comfort settings so effect intensity, procedural music volume and text speed affect runtime behavior; retained saved SFX, reduced-motion and high-contrast controls and added the system `prefers-reduced-motion` fallback.
- Added modal focus entry/trapping, Escape close and focus restoration for reset/rates dialogs, plus navigation/language state attributes for assistive technology.
- Added project quality commands (`typecheck`, `lint`, `test:coverage`, `check`), V8 coverage thresholds for `src/game/**`, and a read-only GitHub Actions workflow that runs `npm ci` and `npm run check` on `main` pushes and pull requests.
- Replaced the packaging wrapper as the primary route with Electron Builder: directory packaging uses `npm run electron:pack`, distributable creation uses `npm run electron:dist`, and packaged UI verification remains in `npm run electron:smoke`.
- Hardened the Electron renderer boundary with context isolation, sandboxing and web security, disabled Node integration, `<webview>`, popup creation and off-origin navigation, and added an application Content Security Policy.
- Added deterministic PNG-to-WebP runtime optimization. Logical asset references resolve to WebP, development/build refresh stale derivatives, and production output removes duplicated runtime PNG copies while keeping PNG masters and Steam exports.
- Continued UI modularization by extracting Archive and Shop feature screens and loading them through `React.lazy`/`Suspense`; save management is also isolated from the main app component.

- React/Vite/Electron prototype with campaign, combat, gacha, collection, deckbuilder, missions, operations, season pass, shop preview, settings, generated key art, heroine portraits, and enemy portraits.
- Persistent card library and deckbuilder with min/max deck limits, owned-copy enforcement, reward-card auto-slotting, and regression tests.
- Daily check-in streak and daily mission board with local-day baseline progress, migration-safe save state, and regression tests.
- Story scene panel for campaign nodes with heroine portrait, spoken line, stakes, and choice prompts.
- Dedicated boss visual-novel confrontation with large heroine/enemy staging, meaningful choice buttons, and the Night Archive memory rewrite rule visible in-scene.
- Boss combat showcase with deterministic combat seed, visible hand, boss portrait, intent, tactical state, and a combat result moment that summarizes played-chain damage/status payoff.
- Store screenshot mix shifted toward gameplay/story: route, VN confrontation, boss combat result, memory rewrite consequence, strategic deckbuilder, operations, UR summon result, and founder support value.
- First modularization pass: extracted `Header`, `SettingsView`, and shared UI view helpers out of `App.tsx`.
- Second modularization pass: added `src/game/deckAnalysis.ts` for deck archetype/readiness analysis instead of embedding this logic in React.
- Integrated compact agent swarm process in `docs/agent_swarm.md` and active backlog/status tracking in `docs/task_board.md`.
- Third store-readiness polish cycle: HUD-free screenshot capture mode, combat 1 -> 2 -> 3 climax, boss phase-break reaction, larger memory consequence with erased ally, and visual Founder Pack preview.
- Final store-readiness clarity polish: localized combat labels, store-shot-only removal of contradictory combat logs/secondary tags, concrete Founder Pack default/founder comparison, full-frame UR summon result, and operation reward/progression payoff screenshot.
- Cycle 5 commercial-readiness polish: hid repeated store-shot header, filled summon reveal and operation reward whitespace, replaced dev-like shop CTA copy, added explicit Founder Pack value list, and swapped the founder skin preview to generated key art with a distinct Nova Archive outfit.
- Cycle 6 store-carousel polish: added store-shot-only combat action showcase with large boss phase-break composition and store-shot-only Founder Pack premium spread with large generated key art and object-like bonus previews.
- Cycle 7 store-readiness response: localized visible store-shot copy, filled campaign/deck/operation whitespace, added a large operation reward payoff composition, and kept Founder Pack focused on non-P2W cosmetic support.
- Cycle 8 gameplay-first response: rebuilt the combat store screenshot as a decision scene with played cards, remaining hand, energy, boss ОЗ, incoming response, and result forecast; localized memory/rewrite labels.
- Cycle 9 click-moment response: added selected-card spotlight, targeting beam/reticle, boss phase-break payoff, illustrated deckbuilder cards, fuller operation reward objects, and a Founder Pack layout that no longer clips copy or lets price dominate the value.
- Cycle 10 Steam-pitch response: reordered screenshots to lead with combat/consequence/deckbuilding/route, moved supporter cosmetics last, reduced price pressure, localized support copy, and fixed the VN boss composition.
- Cycle 11 fun/trust response: replaced the standalone summon screenshot with a character trust/cosmetic visibility frame, added combat risk/reward copy, enriched operation rewards with art-backed loot, and added default/supporter comparison plus quantified supporter contents.
- Cycle 12 supporter-DLC response: rebuilt the supporter screen as a DLC-style value frame with large base/supporter split view, three same-scale card backs, a prominent artbook/OST bundle, and price-adjacent fairness copy.
- Packaged Electron black-screen hotfix: Vite now builds with relative bundle paths, runtime assets use `assetPath()`/CSS asset variables, and packaged launch is covered by `npm run electron:smoke`.
- Cycle 13 product-proof response: reduced text density in memory/operation/trust screenshots, removed the clipped trust cosmetic row, and rebuilt the supporter board with in-combat card back proof, artbook pages, OST tracklist, and profile frame comparison.
- Packaging scripts now support candidate output paths through `STARLIT_PACKAGE_ROOT` and packaged smoke can target `STARLIT_EXE_PATH`; this allows verification while a user-opened main executable is holding `dist-electron/win-unpacked`.
- Added `scripts/user-mode-playtest-bot.cjs`, a Playwright bot that plays through the visible UI with heuristic/randomized decisions and writes detailed JSONL state/action logs, click coordinates, health, energy, cards, route state, screenshots, and summary output.
- Added `docs/user_aligned_critic.md` so future critic scoring is calibrated to the user's baseline: visual 4/10, story 0/10, gameplay 0/10 until proven fixed by actual play evidence.
- Added `scripts/user-aligned-critic.cjs`, which reads the latest user-mode bot run before scoring and blocks screenshot-only positive verdicts.
- Added first-session onboarding/story/currency modules, in-combat card/reward/deck artwork, visible reward/card/impact animations, slower starting gacha resources, and explicit `АКТ I ЗАВЕРШЕН` act completion.
- Fixed combat viewport overflow by making combat mode fill one 1440x900 user viewport and by laying the five-card hand plus end-turn action in one row.
- Added `scripts/generate-card-assets.cjs`, deterministic 12-card signature art generation from Codex-generated heroine portraits/key art, wired into `npm run assets:build`.
- Added `CardDefinition.art` and connected all heroine signature cards to `public/assets/cards/*.png`; combat hand, rewards, and deck rows now use those card-specific illustrations.
- Added a regression test that verifies all signature card art files exist and are 768x1024.
- Added `VictoryRewardStage` to the real post-combat reward panel with bot-observed victory cascade, reward orbit, card acquire glow, shard burst, and loot count pop animations.
- Added Act II playable contract preview: three Nebesny Vokzal contracts with heroine portraits, lore premise, run modifier, payoff, one-time rewards, save migration, progression helper, UI panel, bot detection, critic scoring requirements, and regression coverage.
- Added guided economy/support proof pass: live campaign coach, current-balance economy planner, transparent support-value ledger, tab-change scroll reset, bot milestone screenshots, and critic requirements for bot-proven tutorial/economy/paid-value evidence.
- Converted the first Act II contract into a real combat gate: contracts now carry playable enemies and rule modifiers, Act II victories resolve through the battle loop, the bot must start and finish a contract fight, and `act-two-combat.png` records the user-visible combat state.
- Fixed the Act II victory reward overlap caught by the strict bot, where the `Забрать` action was visible but blocked by the combat hand after a contract win.
- Raised Act II validation from one proof fight to all three contracts: the bot now records seen/started/resolved/completed contract IDs, live combat contract IDs, and rule coverage for `time-tax`, `speed-shield`, and `memory-bargain`.
- Extracted Act II combat rules into `src/game/actTwoCombat.ts` and added regression tests for every current contract reward, rule, enemy, heroine, and card-choice reward path.
- Added an Act II route map with arrival, three station contracts, and a locked Act III gate; Act II now reads as a chapter route instead of only a task grid.
- Act II contract victories now offer card-choice rewards and can add the selected card to the player's library/deck.
- Fixed the compact reward layout after the multi-contract bot caught reward actions sitting on the bottom edge of the viewport.
- Added Act II preparation choices before every contract: safe route, express route, and memory wager now change combat starts and reward payouts.
- Added briefing and aftermath story scenes around every current Act II contract so the route has explicit before/after narrative beats.
- Extended the user-mode bot to log Act II prep panels, selected prep IDs, combat deltas, reward deltas, story scenes, screenshots, HP, energy, shields, coordinates, and playability verdicts from actual user-mode play.
- Extended the user-aligned critic so story/gameplay/content scores above 7 require bot-proven prep choices, live prep effects, reward effects, and briefing/aftermath scenes.
- Added regression tests for Act II prep catalog, combat changes, reward changes, modified reward granting, and story scene data.
- Added Act II route-long consequences: completed prep choices now persist into an account-level route ledger instead of disappearing after the reward screen.
- Added the Act II mini-boss finale, `Арбитр Небесного вокзала`, unlocked only after all three station contracts and their prep ledger entries are complete.
- Wired the mini-boss combat start to the whole ledger: witness seal, express heat, and memory debt visibly alter HP, energy, shield, enemy shield, and focus.
- Added reproducible `sky_railway_arbiter.png` boss art to the asset pipeline, derived from project-local anime portrait art and route-arbiter effects.
- Extended the strict bot and critic again so Act II proof requires locked/unlocked mini-boss state, persistent ledger proof, live mini-boss combat, mini-boss reward, and aftermath.
- Added regression tests for route ledger persistence, consequence summary, mini-boss lock/unlock, mini-boss combat effects, one-time completion, and save migration.
- Added Act II route events between stations and before the Arbiter: route choices now persist, block the next station until resolved, grant one-time rewards, and numerically alter the next contract or mini-boss start.
- Added phased Arbiter combat proof: the mini-boss now exposes `opening`, `verdict`, and `derailment` phases in live combat with one-time HP-threshold rules.
- Extended the user-mode bot so strict playability requires 3/3 route events, next-station lock proof, mini-boss locked-before-route-events proof, route-event combat deltas, and all three Arbiter phases from user-mode play.
- Extended the user-aligned critic so story/gameplay/content scores above 7 require route-event and phased-boss evidence from the bot, not source-only or screenshot-only proof.
- Added Act III First Dive: `Подводный архив / Зал соленой памяти` now unlocks after the Act II Arbiter, starts a live fight against `abyss_scribe`, applies the `pressure-tide` shield/HP rule, grants a one-time reward, persists `completedActThreeDives`, and shows aftermath.
- Added reproducible `abyss_scribe.png` to the asset pipeline and Act III water/pressure UI animations (`act-three-current`, `act-three-dive-rise`, `pressure-pulse`).
- Extended the user-mode bot so strict playability requires Act III gate proof after Arbiter, a clicked dive start, live Act III combat, at least 2 cards and 1 ended turn inside the dive, enemy HP reduction, pressure-rule delta proof, reward proof, and aftermath proof.
- Extended the user-aligned critic so story/gameplay/content scores above 7 require bot-proven Act III first dive evidence in addition to Act II route and phased-boss evidence.
- Current strict bot passed: `test-results/user-mode-bot/2026-06-17T11-48-30-576Z`; current critic passed: `test-results/user-aligned-critic/2026-06-17T11-55-19-652Z/critic.md`.
- Current packaged smoke passed with nonblank screenshot: `brightPixels=226952`, `colorBuckets=663`, `rootChildCount=1`.
- Expanded Act III into a three-dive mini-location: `Зал соленой памяти`, `Часовая кислородной башни`, and `Риф обратного эха`.
- Added sequential Act III route locks, new enemies `oxygen_warden` and `echo_reef_siren`, and two additional rules: `oxygen-debt` and `focus-echo`.
- Extended Act III bot proof to require 3/3 dive nodes, 3/3 starts/resolutions, 3 unique live combat rules, per-node HP proof, per-rule numeric deltas, 3 reward proofs, and 3 aftermath scenes.
- Fixed milestone screenshot capture so the bot scrolls the target element into the viewport before saving the screenshot artifact.
- Current strict bot passed: `test-results/user-mode-bot/2026-06-17T12-30-58-523Z`; current critic passed: `test-results/user-aligned-critic/2026-06-17T12-40-06-715Z/critic.md`.
- Current packaged smoke passed with nonblank screenshot: `brightPixels=226948`, `colorBuckets=665`, `rootChildCount=1`.
- Added bot-proven summon reveal gate: the Summon screen now has a generated 16:9 chamber background, animated reveal steps, large featured result, full 1/10-pull ledger, result summary, and bot-readable `data-*` proof for rates, resources, pity, history, rarity, duplicate/sigils, and reveal id.
- Extended the strict user-mode bot to open summon rates before spending, close the modal, perform a visible summon roll, record resource/pity/history deltas, capture `summon-panel.png`, `summon-rates.png`, and `summon-result.png`, and require active summon animations.
- Extended the user-aligned critic so high visual/gacha, animation, economy, gameplay, F2P, and paid willingness scores require bot-proven summon flow instead of screenshot-only impressions.
- Added gacha regressions for 10-pull SR guarantee, duplicate sigils/copies, pull history cap, and the 1920x1080 summon chamber asset.
- Current strict bot passed: `test-results/user-mode-bot/2026-06-17T13-45-07-015Z`; current critic passed: `test-results/user-aligned-critic/2026-06-17T13-52-03-864Z/critic.md`.
- Current packaged smoke passed with nonblank screenshot: `brightPixels=226951`, `colorBuckets=663`, `rootChildCount=1`.
- Added Act III Lower Dome finale: after the three dives, the user must resolve `Нижний купол`, a persistent route event with three choices that alter the final boss start (`boss-weak`, `player-breath`, or `boss-shield-break`).
- Added Act III final boss `Сердце утонувшей звезды` / `drowned_star_heart`, locked until all three dives and the route event are resolved.
- Added live Act III boss phases `descent`, `heart`, and `breach` with threshold-triggered shield, energy-penalty, and self-damage effects.
- Added Act III route ledger, boss locked/unlocked panel, boss combat proof panel, boss reward marker, and boss aftermath scene.
- Added deterministic `drowned_star_heart.png` generation to the enemy asset pipeline.
- Extended strict bot proof to require Act III route event, route ledger persistence, boss locked-before-dives, boss locked-before-route-event, boss unlock, live boss combat, all three boss phases, reward, and aftermath.
- Extended the user-aligned critic so story/gameplay/content and core paid willingness require the Act III finale proof, not only the three-dive mini-location.
- Current verification pass: `npm run assets:build`, `npm test` 57/57, `npm run build`, strict user-mode bot pass at `test-results/user-mode-bot/2026-06-17T14-20-54-212Z`, user-aligned critic pass at `test-results/user-aligned-critic/2026-06-17T14-30-21-555Z/critic.md`, `npm run electron:pack`, and `npm run electron:smoke`.
- Current packaged smoke passed with nonblank screenshot: `brightPixels=226951`, `colorBuckets=663`, `rootChildCount=1`.
- Current strict bot passed: `test-results/user-mode-bot/2026-06-17T11-07-41-173Z`; current critic passed: `test-results/user-aligned-critic/2026-06-17T11-14-36-108Z/critic.md`.
- Current packaged smoke passed with nonblank screenshot: `brightPixels=226964`, `colorBuckets=665`, `rootChildCount=1`.
- Screenshot capture now scrolls to the viewport top before each shot and produces 8 validated 1920x1080 PNGs in `store_assets/screenshots/`.
- Current verification pass: `npm run assets:build`, `npm test` 35/35, `npm run build`, `npm run electron:pack`, `npm run electron:smoke`, strict user-mode bot pass at `test-results/user-mode-bot/2026-06-17T10-26-30-318Z`, and user-aligned critic pass at `test-results/user-aligned-critic/2026-06-17T10-33-04-496Z/critic.md`.

## Current Critic Gate

Latest user-mode gate:

- Strict bot: PASS.
- User-aligned critic: PASS.
- Minimum score: 8/10.
- Strict bot run: `test-results/user-mode-bot/2026-06-17T16-06-53-152Z`.
- User-aligned critic report: `test-results/user-aligned-critic/2026-06-17T16-17-58-042Z/critic.md`.
- Bot evidence: `campaignCompletionSeen=true`, `battlesStarted=18`, `cardsPlayed=439`, `turnsEnded=133`, `retries=0`, lost screens 0, offscreen hand snapshots 0, missing card art snapshots 0, obscured critical actions 0.
- Act II evidence: contracts resolved 3/3, combat rules `[time-tax,speed-shield,memory-bargain]`, prep choices 3/3, route events 3/3, mini-boss phases `[opening,verdict,derailment]`.
- Latest Act III evidence: `actThreeDivesRequired=3`, `actThreeUnlockedBeforeArbiterSeen=false`, `actThreeUnlockedBeforePreviousDiveSeen=false`, `actThreeNodesStartedIds=[act3_salt_memory_hall,act3_oxygen_clock,act3_echo_reef]`, `actThreeNodesResolvedIds=[act3_salt_memory_hall,act3_oxygen_clock,act3_echo_reef]`, `actThreeCombatRulesSeen=[pressure-tide,oxygen-debt,focus-echo]`, route event `act3_lower_dome_choice` resolved, boss `act3_drowned_star_heart` resolved, boss phases `[descent,heart,breach]`, `actThreeBossCardsPlayed=40`, boss reward proof present, boss aftermath present.
- Latest Act IV evidence: `actFourNodesResolvedIds=[act4_comet_rim,act4_perihelion_stage]`, `actFourCombatRulesSeen=[meteor-countdown,tailwind-burn]`, boss `act4_comet_sister_finale` resolved, boss phases `[approach,perihelion,impact]`, boss reward proof present, boss aftermath present.
- Latest summon/support evidence: `summonRatesSeenBeforeRoll=true`, one user-visible summon roll, summon result proof present, support-value proof seen 1.
- Current critic scores: visual/gacha 10/10, animations 9/10, story 9/10, tutorial 8/10, gameplay 10/10, cards 8/10, economy 8/10, content 9/10, F2P willingness 9/10, paid willingness 8/10.
- Latest packaged smoke: `npm run electron:pack` passed and `npm run electron:smoke` passed against `dist-electron/win-unpacked/Starlit Covenant.exe` with `rootChildCount=1`, `brightPixels=264036`, `colorBuckets=595`.

Remaining quality targets from the critic:

- Move from the current vertical-slice PASS toward a fuller Steam-ready game: more locations after Act IV, longer-term route consequences, meta progression, save/profile polish, and build distribution checks.
- Improve gacha appeal further with more varied full-body heroine art, alternate banner/result poses, and validated built-in image-generation imports when PNG persistence is reliable.
- Improve depth above 8 with more card archetypes, route variation, boss phase-specific rules, and replayable post-finale loops.
- Keep packaged Electron pack/smoke mandatory before any user-facing handoff, because the prior black-screen report was a real release blocker.

## Near-Term Plan

- Continue modularizing the remaining campaign and account screens after the extracted lazy-loaded Archive and Shop features; move their feature-specific styles out of the shared stylesheet where practical.
- Continue improving the product slice: boss phase-specific animation, additional Act II/III branch content as real fights, true full-pose heroine art, and deeper long-term progression.
- Keep `npm run check`, browser/strict-bot smoke checks, `npm run screenshots:capture`, and `npm run electron:pack` in the verification path after meaningful changes.
- Treat `npm run electron:smoke` as mandatory before any critic/user-facing build handoff; screenshot-only critique is not enough for playability.
