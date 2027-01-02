# `/dev/mock` Test Report — SiddheshCodes4554

- **OS:** Windows 11
- **Browser:** Google Chrome
- **Commit Hash:** `a0cd8b7b078989d62d8bc6bcea9860bd4590f5f3`
- **Scope:** `/dev/mock` (`DevMockPage.tsx`), `FruitSlashScene.ts`, and `TargetRushScene.ts`

> Note: Findings below are verified directly against the scene and mock page source at the commit hash above.

---

## Summary of Checks

| Area | Status | Notes |
| --- | --- | --- |
| Scene switching (`P` / `F` / `T`) | Pass (with UI overlap) | Switches cleanly between `Placeholder`, `FruitSlash`, and `TargetRush` and clears `result`. |
| Player switching (`1`–`4`) | Pass | Updates `activeRef` and switches active pointer/action routing between `p1`–`p4`. |
| Fruit Slash scoring & bomb penalty | Issue found | `swingScore()` computes `fruit * 20 - 10` and subtracts `30` per bomb even at score `0`, but does not clamp to `[-100000, 100000]` like `TargetRushScene`. |
| Target Rush scoring & penalties | Pass | `POINTS = { normal: 10, bonus: 30, penalty: -15 }`, clamped via `clampScore()`. |
| Target Rush hit area vs. visible sprite | Issue found | `findHit()` applies the full `1.0 * AIM_ASSIST (1.15)` radius during the 140ms pop-in animation (`0.65` → `1.0` scale). |
| Target Rush spawn overlap | Issue found | `spawnTarget()` falls back to spawning at the last candidate even if all 8 `isSpotFree()` attempts fail. |
| Round end & timer (`10_000 ms`) | Issue found | `FruitSlashScene.finish()` stops timers and shows `"TIME'S UP!"`, but leaves existing fruit/bomb sprites in flight instead of clearing/fading them like `TargetRushScene`. |
| Window resizing / HUD overlap | Issue found | `DevMockPage.tsx` uses `cursor-none` globally (hiding the cursor on `Placeholder`) and places the `left-6 top-6` mock HUD over `TargetRushScene`'s top bar / title. |

---

## Bugs / Issues Found

### 1. Mock overlay overlaps `TargetRushScene` top bar & hides cursor on `Placeholder`
- **File:** `apps/web/src/pages/DevMockPage.tsx`
- **Steps:**
  1. Open `/dev/mock` (starts on `Placeholder`).
  2. Move the mouse around, then press `T` to enter `TargetRush`.
- **Expected:** The OS cursor stays visible on `Placeholder` (no in-game crosshair exists there), and the mock helper overlay does not cover the top HUD bar or `TARGET RUSH` title.
- **Actual:** `className="relative h-screen w-screen cursor-none"` hides the cursor across all scenes, and the `left-6 top-6` info panel overlaps the top bar rendered by `TargetRushScene.layout()`.

### 2. `TargetRushScene` hitbox is larger than the visible sprite during pop-in
- **File:** `apps/web/src/games/scenes/TargetRushScene.ts` (`findHit` & `updateTargets`)
- **Steps:**
  1. Start `TargetRush` (`T`).
  2. Click just outside the visible rim of a newly spawned target within the first `140ms` (`POP_MS`).
- **Expected:** Hit detection aligns with the currently rendered target size.
- **Actual:** `updateTargets()` scales the sprite visually from `0.65` to `1.0` over `POP_MS`, while `findHit()` always uses the full `target.size * shortest * 1.15 / 2` radius from frame 0.

### 3. `TargetRushScene` can still spawn overlapping targets after 8 retries
- **File:** `apps/web/src/games/scenes/TargetRushScene.ts` (`spawnTarget`)
- **Steps:**
  1. Play `TargetRush` until up to 6 targets are live simultaneously on a smaller viewport.
- **Expected:** If no free spot is found, either skip spawning or retry cleanly without stacking targets.
- **Actual:** After the 8-attempt loop finishes without `isSpotFree()` returning `true`, the function proceeds to spawn the target at the last random `(nx, ny)` anyway.

### 4. `FruitSlashScene` leaves active sprites after `"TIME'S UP!"` and omits score clamping
- **File:** `apps/web/src/games/scenes/FruitSlashScene.ts` (`finish`, `swing`)
- **Steps:**
  1. Start `FruitSlash` (`F`) and wait for the 10-second round to end while fruits/bombs are airborne.
- **Expected:** In-flight targets fade out / clear at round end (matching `TargetRushScene`), and scores are clamped to the shared `[-100000, 100000]` range.
- **Actual:** `finish()` calls `this.time.removeAllEvents()` and `this.endRound(...)`, leaving active fruits and bombs drifting across the `"TIME'S UP!"` screen. `seat.score` is updated with `seat.score += points` without clamping.

---

## Minor Observations
- In `TargetRushScene.syncPlayers()`, leaving players are deleted from `scores` and `scoreTexts`, but their entries remain in `tints`, `names`, and `winners`.
- In `FruitSlashScene.addSeat()`, `Math.min(1, 170 / nameText.width)` assumes a non-empty player name (`width > 0`).
