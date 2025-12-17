## 1. Discovery & Scope
- [x] 1.1 Confirm optional scope: leaderboard (local-only vs cloud), share deep link, cloud functions presence.
- [x] 1.2 Align MVP acceptance: 10 onboarding levels, local storage only if cloud deferred.

## 2. Scaffolding
- [x] 2.1 Create WeChat mini-program page stubs: home, game, leaderboard (if in-scope), about; app config updates.
- [x] 2.2 Add canvas access boilerplate (selector query, 2D context) and rAF polyfill.
- [x] 2.3 Implement fit util for 1280x720 logical space with scale/offset helpers and touch-to-logic conversion.

## 3. Gameplay Core
- [x] 3.1 Implement drag/aim/launch input (touch start/move/end), ammo decrement, shot spawn.
- [x] 3.2 Implement physics step (gravity, floor, circle-rect collision, bounce/friction caps) with fixed/limited dt.
- [x] 3.3 Implement target destruction rule (ground/threshold contact) and level completion fail/win conditions.
- [x] 3.4 Implement scoring (per-destroy + ammo bonus) and settlement overlay with retry/back actions.

## 4. Rendering
- [x] 4.1 Implement background/gear decor caching; per-frame draw for dynamic actors; HUD overlays (ammo, score, goal state).
- [x] 4.2 Implement aim guide rendering during drag.

## 5. Progression & Settings
- [x] 5.1 Implement local storage schema read/write (unlockedLevels, highScores, settings.sfx).
- [x] 5.2 Implement unlock-next-level and high-score update flow after clear; handle fresh start/reset.

## 6. Optional Features
- [ ] 6.1 Leaderboard: local view; cloud submit/fetch with rate limit and score bounds if enabled.
- [ ] 6.2 Share card params (levelId/targetScore) and deep-link handling on home → game.

## 7. Validation
- [x] 7.1 Run openspec validate add-steampunk-sling-miniprogram --strict.
- [x] 7.2 Smoke-test performance and touch-fit correctness on reference devices/emulator.

---

## Implementation Status: ✅ Core Complete (15/17 tasks)

All core features implemented. Optional features (leaderboard, share) ready for extension.
