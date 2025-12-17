## Context
This change introduces a steampunk-themed slingshot puzzle game as a WeChat native mini-program (non-game runtime), targeting MVP validation with 10 onboarding levels, local progression storage, optional cloud leaderboard, and optional share/deep-link capabilities.

Technical constraints:
- WeChat mini-program environment (WXML/WXSS/JS, Canvas 2D API with `type="2d"`)
- Target baseline: WeChat base library ≥ 2.32
- Performance target: 30–60 FPS on mid-tier devices; first screen < 1.5s, game load < 2.5s
- Asset budget: first package < 4MB; subpackaging for later content
- No reliance on Angry Birds or other third-party IP names/assets

## Goals / Non-Goals
**Goals:**
- Validate gameplay loop (drag → launch → physics → destruction → score/settlement) with local retention signals.
- Deliver 10 playable levels with unlock progression and high-score tracking in local storage.
- Provide optional paths for cloud leaderboard and share-driven challenges without blocking MVP.
- Maintain steampunk visual theme (bronze/brass/wood/gears, color palette #a67c52, #8b5a2b, #3b2a1a, #ffd27f, #305f63).

**Non-Goals (MVP):**
- Complex skills, power-ups, or multi-stage projectiles (deferred to post-MVP).
- Real-time multiplayer or live PvP (deferred).
- Heavy particle effects, skeletal animation, or 3D rendering (performance/complexity trade-off).
- IAP or ad integration (regulatory/approval complexity deferred).

## Decisions

### Canvas and Rendering Architecture
**Decision:** Use WeChat `<canvas type="2d">` with a 1280×720 logical coordinate system, scale-fit via `min(viewW/1280, viewH/720)`, and a single transform applied to both rendering and input mapping.

**Rationale:**
- 2D canvas is stable in WeChat base library ≥ 2.32; avoids WebGL overhead in non-game runtime.
- Logical 1280×720 provides a consistent aspect ratio (~16:9) suitable for phones; letterbox/crop handles edge cases.
- Unified transform (scale + offset) ensures rendering and touch coordinates align, avoiding input-drift bugs.

**Alternatives considered:**
- WXML-only layout: insufficient for dynamic physics; would require hybrid approach with high complexity.
- WebGL/Three.js: overkill for 2D physics; worse compatibility and debugging in mini-program sandbox.

**Risks:**
- Canvas 2D performance on low-end devices: Mitigate by capping object count (≤20 dynamic bodies), caching static backgrounds, and limiting effects.
- Touch-to-logic mapping drift if transform changes mid-game: Enforce single initialization or re-sync on resize events.

### Physics Engine Choice
**Decision:** Implement lightweight custom 2D physics (gravity, AABB/circle-rect collision, bounce/friction coefficients) with fixed or semi-fixed timestep (Δt capped at ~33ms).

**Rationale:**
- Small scope (circle projectiles, rectangular targets, static floor) doesn't justify full engine (Matter.js, Box2D.js) overhead (~100KB+ and API surface).
- Custom physics keeps bundle small (<4MB target) and allows direct control for steampunk-specific tuning (e.g., "steam burst" effects as velocity tweaks).
- Semi-fixed timestep (clamp Δt) prevents tunneling on frame drops without full sub-stepping complexity.

**Alternatives considered:**
- Matter.js: Robust but ~150KB gzipped; adds API learning curve and potential mini-program compatibility issues.
- Planck.js (Box2D port): Similar overhead; overkill for simple circle/rect interactions.

**Risks:**
- Tunneling on high-speed collisions: Mitigate by velocity caps and conservative restitution (<0.8).
- Stability with stacked boxes: Accept minor wobble; can add sleep heuristics (velocity < threshold) if needed.

### Data Storage Strategy
**Decision:** Use `wx.setStorageSync`/`wx.getStorageSync` for local progress (`userProgress` key with schema: `{unlockedLevels: number[], highScores: {[levelId]: number}, settings: {sfx: boolean}}`). Optional cloud leaderboard uses WeChat Cloud Development (`cloud.database()` + cloud functions for submit/fetch with rate limiting).

**Rationale:**
- Local storage is sufficient for MVP unlock/high-score persistence; no user auth or cross-device sync required.
- Cloud Development provides turnkey database + serverless functions without separate backend setup; natural fit for WeChat mini-programs.
- Rate limiting and score bounds in cloud functions prevent naive abuse (frequency + range checks).

**Alternatives considered:**
- Third-party backend (Express + MongoDB): Adds deployment/ops overhead; overkill for optional leaderboard.
- Server-side physics replay for anti-cheat: Out of MVP scope; defer to post-launch if retention warrants.

**Risks:**
- Local storage cleared by user/OS: Accept as acceptable loss; future could add cloud backup.
- Cloud function cold start latency: Acceptable for non-critical leaderboard; UI shows loading state.

### Level Data Format
**Decision:** Store level configurations as JSON objects in `utils/levels.js` with schema: `{id, ammo, targets: [{x, y, w, h, type}], winCondition: {destroyCount?, scoreThreshold?}, background?: string}`. Embed in main package for MVP; later levels in subpackage.

**Rationale:**
- Simple declarative format; easy to author/test without tooling.
- In-code JSON allows tree-shaking and direct import; no async load complexity for 10 levels (~2–3KB total).
- `type` field on targets enables future differentiation (wooden/copper/gear boxes) without schema migration.

**Alternatives considered:**
- External `.json` files: Requires async `wx.request` or bundling step; marginal benefit for 10 levels.
- Visual level editor: Too heavy for MVP; can build post-launch if designer onboarding needed.

**Risks:**
- Level data growth: Mitigate by subpackaging levels 11+ in later phases.
- No validation tooling: Accept; manual QA for 10 levels is tractable.

### Touch Input and Aim Guide
**Decision:** On `touchstart`, record anchor position; on `touchmove`, compute drag vector and render dotted aim line from anchor in opposite direction (visual feedback); on `touchend`, cap launch vector magnitude (max ~800 units/s) and spawn projectile with that velocity.

**Rationale:**
- Opposite-direction drag (pull back to aim forward) matches slingshot mental model and common genre conventions.
- Visual aim line during drag improves feedback and reduces trial-and-error frustration.
- Velocity cap prevents extreme shots that break physics stability or trivialize levels.

**Alternatives considered:**
- Trajectory preview (parabola arc): Requires numerical integration or analytical solving; adds complexity and may reduce challenge.
- Power bar instead of drag distance: Less intuitive for slingshot metaphor.

**Risks:**
- Accidental launches on quick taps: Mitigate with minimum drag distance threshold (~10 logical pixels) before enabling launch.

## Migration Plan
N/A (greenfield feature; no existing data or users to migrate)

## Open Questions
- **Leaderboard scope confirmation:** Cloud-backed or local-only for MVP? (Tasks.md flags as optional; decision pending product input.)
- **Share deep-link scope confirmation:** Include in MVP or defer? (Tasks.md flags as optional; decision pending marketing/growth input.)
- **Audio assets:** Placeholder silence or minimal free SFX? (Audio not critical for core loop; can be placeholders + volume toggle.)
- **Performance target devices:** Which specific models for regression testing? (Suggest: iPhone 8, Xiaomi Redmi Note 9, Huawei P30 as representative mid-tier mix.)

---

**Next Steps:**
1. Confirm optional scope (leaderboard, share) with stakeholders.
2. Proceed with implementation per `tasks.md` checklist.
3. Update this design doc if major technical pivots occur during development.
