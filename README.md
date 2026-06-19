# Starlit Covenant

PC-first collectible card gacha prototype set in Astrea.

## Download

Download the Windows portable build: [Starlit Covenant v0.1.1 for Windows](https://github.com/Suoriks/starlit-covenant/releases/download/v0.1.1/Starlit-Covenant-Windows-v0.1.1.zip).

Extract the archive and run `Starlit Covenant.exe`.

## Current Vertical Slice

- React/Vite playable build with Electron packaging scaffold.
- RU/EN language switch in the side menu, persisted in the local save settings.
- 10-node first act with battle nodes, event nodes, bosses, route progress and rewards.
- Campaign combat with deck, hand, energy, shield, status effects, enemy intents and rewards.
- Account collection, persistent card library, deckbuilder with min/max limits, card rewards, hero upgrades, account levels and local save reset.
- Quest board with claimable progression rewards for battles, cards, summons, collection, bosses and events.
- Daily check-in streak and daily mission board with per-day progress baselines for retention rewards.
- Repeatable rift operations with roster power scoring, risk tiers, rewards and result history.
- Season pass progression with free rewards, premium preview track and claimable liveops milestones.
- Guided onboarding panel for the first campaign, summon, quest and collection loops.
- Gacha banner with visible rates, pity counter, ticket/crystal spending, duplicate conversion, rates/rules modal and pull history.
- Procedural UI SFX and saved comfort settings for reduced motion, high contrast and volume controls.
- Ethical shop preview with SKU contents, disabled real payments, spend guard, charity-eligible product labeling and preview history.
- Archive, collection and Steam-friendly monetization shell with disabled real-money purchases.
- Codex-generated anime key art, 12 heroine portraits and 8 enemy portraits wired into runtime backgrounds, cards, combat and Steam capsule exports.
- Animated constellation, floating-card, summon-aura and foil/portrait effects with reduced-motion support.
- Design, liveops, balance, asset pipeline and Steam release documentation in `docs/`.
- Draft Steam store copy in `store_assets/metadata/`.

## Screenshots

| Language switch | Campaign route |
| --- | --- |
| ![RU/EN language switch in the side menu](store_assets/screenshots/09_language_switch_menu.png) | ![Campaign route view](store_assets/screenshots/04_campaign_route.png) |

| Boss combat | Collection and deckbuilder |
| --- | --- |
| ![Boss combat result](store_assets/screenshots/01_boss_combat_result.png) | ![Collection and deckbuilder](store_assets/screenshots/03_collection_deckbuilder.png) |

| Operation reward | Supporter cosmetics |
| --- | --- |
| ![Operation reward payoff](store_assets/screenshots/06_operation_reward_payoff.png) | ![Supporter cosmetics preview](store_assets/screenshots/08_supporter_cosmetics.png) |

## Commands

```powershell
npm install
npm run dev
npm run build
npm test
npm run assets:build
npm run screenshots:capture
npm run bot:playtest
npm run bot:playtest:strict
npm run critic:user
npm run electron:dev
npm run electron:pack
npm run electron:smoke
```

The dev server is pinned to `http://127.0.0.1:5174` because `5173` may be occupied by other local tools on this workstation.

`npm run assets:build` exports runtime PNGs into `public/assets/` and draft Steam graphical assets into `store_assets/export/`.
If `public/assets/generated/starlit-covenant-key-art-codex.png` exists, it is used as the primary key art; if `public/assets/generated/starlit-covenant-heroine-sheet-codex.png` or `public/assets/generated/starlit-covenant-enemy-sheet-codex.png` exist, they are cropped into heroine and enemy portrait PNGs. Deterministic SVG fallbacks remain for local rebuilds without generated heroine PNGs.

`npm run screenshots:capture` captures draft Steam screenshots into `store_assets/screenshots/`; keep the dev server running on `http://127.0.0.1:5174` first.

`npm run bot:playtest` runs a user-mode Playwright bot against the visible UI, with heuristic card choices, randomness, screenshots, and JSONL logs in `test-results/user-mode-bot/`.

`npm run bot:playtest:strict` uses the same bot but exits non-zero on playability blockers such as blank screen, combat overflow, offscreen cards, missing card art or early loss/retry states.

`npm run critic:user` reads the latest bot run and writes a user-aligned score report in `test-results/user-aligned-critic/`.

`npm run electron:pack` creates a Windows unpacked Steam-depot style build at `dist-electron/win-unpacked/Starlit Covenant.exe`.

`npm run electron:smoke` launches that packaged `.exe`, verifies the game UI rendered into the window, and saves `test-results/packaged-electron-smoke.png`.

## Publishing Notes

Real payments are intentionally disabled in the prototype. Before any Steam release, paid currency, loot-box disclosures, age ratings, regional loot-box compliance, tax handling and charity campaign language must be reviewed legally and against current Steamworks requirements.
