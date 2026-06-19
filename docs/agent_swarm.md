# Agent Swarm Workflow

Source integrated from `C:\Users\Suoriks\Downloads\indie_game_agent_swarm.md`.

## Purpose

Use a compact indie-game swarm to improve Starlit Covenant without turning every idea into a new system. A role means:

```text
role = work mode + responsibility boundary + checklist + artifacts
```

Agents may combine roles on small tasks, but every review must state which role is speaking.

## Role Set

Required roles for this project:

- Scope Guardian: protects the anime card/VN gacha core loop and rejects scope creep.
- Orchestrator: coordinates agents, passes current context, and prevents overlapping write scopes.
- Producer: converts accepted ideas into tasks with acceptance criteria and statuses.
- Documentation Keeper: updates the source-of-truth docs after implementation.
- Tech Lead / Architect: checks module boundaries, build risk, and maintainability.
- Gameplay Developer: implements combat, progression, deck, save, and event systems.
- Build & Integration Steward: validates diff, build, packaging, screenshots, and changelog.
- Game Designer / Balancer: checks loop clarity, economy, rewards, and combat readability.
- Art/UX Agent: checks visual style, store screenshots, UI clarity, text fit, and accessibility.
- Content Designer: owns story, VN scenes, emotional stakes, and lore-mechanic consistency.
- QA Lead: owns regression tests, smoke checks, screenshot validation, and pass/fail evidence.
- Critic: scores the result and suggests improvements, but does not directly add tasks.

## Source Of Truth Mapping

- Game design and vision: `docs/game_design.md`.
- Technical and asset pipeline: `docs/asset_pipeline.md`, `docs/asset_manifest.md`.
- Balance/economy/liveops: `docs/balance_model.md`, `docs/liveops_monetization.md`.
- Steam/release evidence: `docs/steam_release_plan.md`.
- Development diary and decisions: `docs/development_log.md`.
- Critic scores and reasons: `docs/critic_report.md`.
- Active backlog/status: `docs/task_board.md`.

## Work Cycle

```text
idea
-> Scope Guardian triage
-> Producer task + acceptance criteria
-> Documentation update if rules change
-> Tech Lead risk check
-> implementation
-> integration/build
-> QA checks
-> critic score
-> accept/reject
-> documentation update
```

Critic output becomes a proposal. It enters implementation only after Scope Guardian, Producer, and Tech Lead triage agree it improves the current vertical slice.

## Definition Of Done

A task is done only when:

- feature or content is implemented;
- acceptance criteria are met;
- automated tests pass;
- production build passes;
- screenshot capture passes without console/page errors when the task affects presentation;
- Electron package builds when the task affects the playable app;
- no existing core loop behavior is broken;
- docs/task board are updated;
- critic has no blocking sub-7 criterion for the active gate, or the failure is documented as the next accepted task.

## Current Quality Gate

Pause for user-facing result presentation only when every critic criterion is at least 7/10:

- Visual appeal.
- Story hook and character emotion.
- Gameplay readability.
- Fun/engagement.
- Willingness to download as F2P.
- Willingness to pay real money now.
- Steam screenshot/store readiness.

## Scope Rules

- New work must improve the current core loop: VN story hook -> deck/combat decision -> payoff/reward -> collection/progression.
- Prefer presentation and clarity over adding more systems until the critic gate passes.
- Do not add a new economy, mode, level, or liveops system to solve a screenshot problem.
- Put non-urgent ideas in `docs/task_board.md` as later/backlog, not directly into implementation.
- Keep code split into game logic modules, UI components, and capture/packaging scripts.
