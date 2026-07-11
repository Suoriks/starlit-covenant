# Starlit Covenant

PC-first collectible card gacha prototype set in Astrea.

## Download

Download the Windows portable build: [Starlit Covenant v0.1.1 for Windows](https://github.com/Suoriks/starlit-covenant/releases/download/v0.1.1/Starlit-Covenant-Windows-v0.1.1.zip).

Extract the archive and run `Starlit Covenant.exe`.

## Current Vertical Slice

- React/Vite playable build with an Electron Builder packaging path for Windows.
- Render-time RU/EN localization, including semantic dynamic combat-log templates, accessible labels and the document language; the selected language is persisted in local settings.
- 10-node first act with battle nodes, event nodes, bosses, route progress and rewards.
- Campaign combat with deck, hand, energy, shield, status effects, enemy intents and rewards.
- Account collection, persistent card library, deckbuilder with min/max limits, card rewards, hero upgrades, account levels, roster passives and progression bonuses applied to campaign combat.
- Versioned save schema v2 with legacy migration, foreign/malformed-data rejection, protected recovery-source export, JSON import/export, storage error feedback and a confirmed reset with persistent undo backup.
- Quest board with claimable progression rewards for battles, cards, summons, collection, bosses and events.
- Daily check-in streak and daily mission board with per-day progress baselines for retention rewards.
- Repeatable rift operations with roster power scoring, risk tiers, rewards and result history.
- Season pass progression with free rewards, premium preview track and claimable liveops milestones.
- Guided onboarding panel for the first campaign, summon, quest and collection loops.
- Gacha banner with visible rates, pity counter, ticket/crystal spending, duplicate conversion, rates/rules modal and pull history.
- Saved comfort settings for reduced motion, high contrast, effect intensity, music/SFX volume and text speed, plus keyboard focus management for modal dialogs.
- Ethical shop preview with SKU contents, disabled real payments, spend guard, charity-eligible product labeling and preview history.
- Archive, collection and Steam-friendly monetization shell with disabled real-money purchases.
- Codex-generated anime key art, 12 heroine portraits and 8 enemy portraits wired into runtime backgrounds, cards, combat and Steam capsule exports.
- Animated constellation, floating-card, summon-aura and foil/portrait effects with reduced-motion support.
- Runtime artwork is served as generated WebP while PNG source masters remain available for deterministic asset rebuilds and Steam exports.
- Summon, Collection, Archive and Shop are lazy-loaded feature modules with feature-specific CSS instead of one monolithic initial UI bundle.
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
npm run typecheck
npm run lint
npm run i18n:check
npm run test:coverage
npm run build:budget
npm run check
npm run build
npm test
npm run assets:build
npm run assets:optimize
npm run screenshots:capture
npm run bot:playtest
npm run bot:playtest:strict
npm run critic:user
npm run electron:dev
npm run electron:pack
npm run electron:dist
npm run electron:smoke
```

The dev server is pinned to `http://127.0.0.1:5174` because `5173` may be occupied by other local tools on this workstation.

`npm run check` runs TypeScript checking, ESLint, offline i18n coverage, the Vitest coverage gate and the production build. The build budget rejects oversized individual chunks, an initial JavaScript graph above 700 KiB raw / 210 KiB gzip, runtime PNG leaks, a runtime above 7 MiB, or development origins left in the production CSP. The same command runs on pushes to `main` and pull requests through `.github/workflows/ci.yml`.

`npm run assets:build` regenerates PNG source assets in `public/assets/`, creates matching runtime WebP files and exports draft Steam graphics into `store_assets/export/`. `npm run assets:optimize` can refresh only the WebP derivatives; both `dev` and `build` run that optimization automatically. Production builds omit the copied runtime PNG sources, while Steam capsule exports remain PNG.
If `public/assets/generated/starlit-covenant-key-art-codex.png` exists, it is used as the primary key art; if `public/assets/generated/starlit-covenant-heroine-sheet-codex.png` or `public/assets/generated/starlit-covenant-enemy-sheet-codex.png` exist, they are cropped into heroine and enemy portrait PNGs. Deterministic SVG fallbacks remain for local rebuilds without generated heroine PNGs.

`npm run screenshots:capture` captures draft Steam screenshots into `store_assets/screenshots/`; keep the dev server running on `http://127.0.0.1:5174` first.

`npm run bot:playtest` runs a user-mode Playwright bot against the visible UI, with heuristic card choices, randomness, screenshots, and JSONL logs in `test-results/user-mode-bot/`.

`npm run bot:playtest:strict` uses the same bot but exits non-zero on playability blockers such as blank screen, renderer console/page errors, combat overflow, offscreen cards, missing card art or early loss/retry states.

`npm run critic:user` reads the latest bot run and writes a user-aligned score report in `test-results/user-aligned-critic/`.

`npm run electron:pack` runs the asset/build pipeline and Electron Builder in directory mode, creating an unpacked Windows Steam-depot style build at `dist-electron/win-unpacked/Starlit Covenant.exe`. `npm run electron:dist` runs the configured distributable target instead.

Stop the Vite development server before packaging on Windows. Its file watcher can hold Electron Builder's temporary staging directory open and cause an `EPERM` rename failure.

`npm run electron:smoke` launches that packaged `.exe`, visits the lazy Summon, Collection, Archive and Shop screens, checks visible raster assets for nonzero natural size, verifies the campaign UI rendered, and saves `test-results/packaged-electron-smoke.png`.

The packaged window runs with context isolation, Chromium sandboxing and web security enabled, without Node integration or `<webview>` support. The app denies popup creation and navigation outside its own development origin or packaged entry file; `index.html` also defines a restrictive Content Security Policy.

## Local Saves

The active account is stored locally in a versioned `{ schemaVersion: 2, account }` envelope. Legacy unversioned saves are migrated on load, while unknown fields, invalid IDs and out-of-range values are normalized before they reach gameplay. Unrelated JSON, invalid data and future schema versions are quarantined as an exportable recovery source; autosave remains paused until the player explicitly imports a compatible file or starts fresh, so the original active record is never silently overwritten.

The Settings screen can export a portable JSON save and validate an imported file before applying it. Reset requires confirmation and writes a separate local backup first; the resulting undo action restores that backup until it is cleared. This is local persistence only—Steam Cloud conflict handling is still a release task.

## Publishing Notes

Real payments are intentionally disabled in the prototype. Before any Steam release, paid currency, loot-box disclosures, age ratings, regional loot-box compliance, tax handling and charity campaign language must be reviewed legally and against current Steamworks requirements.
