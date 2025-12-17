# Change: Steampunk slingshot puzzle (WeChat mini-program)

## Why
- Validate a lightweight steampunk-themed slingshot puzzle in the WeChat native mini-program runtime (non-game runtime) with 10 onboarding levels, fast iteration, and local retention signals.

## What Changes
- Add WeChat mini-program pages: home (level select), game (canvas 2D gameplay), leaderboard (optional), about/help.
- Implement canvas-based slingshot gameplay loop: drag-to-aim, projectile launch, lightweight physics, target destruction, scoring, settlement.
- Add render fit for 1280x720 logical space with touch-to-logic mapping and HUD overlays.
- Add local progression storage (unlock state, high scores, settings) and unlocking flow; optional leaderboard (local or cloud) and share/deep-link handling.
- Provide spec deltas for gameplay core, rendering, storage, optional leaderboard, and share entry.

## Impact
- Affected capabilities: game-core, canvas-render, progression-storage, leaderboard (optional), share-entry (optional).
- Code areas: WeChat mini-program pages (home/game/leaderboard/about), canvas rendering utilities, physics utilities, storage utilities, optional cloud functions for leaderboard/share params handling.
