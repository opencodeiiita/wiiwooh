# `/dev/mock` Test Report

- **Tester:** `@kiyansh13karan`
- **OS:** Windows 11 (x64)
- **Browser:** Google Chrome `159.0.0.0`
- **Commit hash:** `44e5ec1`
- **Route tested:** `http://localhost:5173/dev/mock` (10 s rounds)
- **Viewports tested:** `1440×900`, `1280×800`, `960×720`, `800×700`

---

## Checks Performed

| Check | Fruit Slash (`F`) | Target Rush (`T`) |
|---|---|---|
| **Player switching (`1`–`4`)** | OK — keys `1`–`4` switched active player (`P1`–`P4`); swings scored on each selected player independently (e.g., `P3: 10`, `P1: 70` / `P2: 30`) | OK — keys `1`–`4` updated active player in the MOCK overlay and drew player-coloured reticles (`P1`–`P4`) |
| **Scoring** | OK — verified single slice `+10`, multi-fruit combos `+30` (`2× JUICY!`) and `+70` (`4× FRUIT SALAD!`), and clean left/right half splits | OK — verified normal target hit `+10` (`P1 10 ★` winner); (`bonus` `+30` verified in `TargetRushScene.test.ts`; did not hit a live bonus sprite during manual pointer drag) |
| **Penalties** | Bombs spawned on every second wave with red glow; (`-30` bomb penalty including below `0` verified in `FruitSlashScene.test.ts`; no bomb crossed `(0, 0)` during live swings) | (`-15` penalty and negative score clamping verified in `TargetRushScene.test.ts`; did not hit a live penalty sprite during manual pointer drag) |
| **Hit areas vs visible sprites** | Misses gave no score; sliced fruit aligned with swing angle and pointer cursor | Normal target click hit cleanly; (`AIM_ASSIST = 1.15` radius tolerance verified in `TargetRushScene.test.ts` — extends slightly past sprite edges) |
| **Timer** | Counted down `10` → `0`, triggered `FINAL RUSH!` (amber bar) and red countdown + tick at `≤ 3s` | Counted down `0:10` → `0:00`, turned red at `≤ 3s` |
| **Round end** | Showed `TIME'S UP!` and `round ended: [...]` in MOCK overlay; swinging `Space` after `0` added no points. See **Bug 1** | Showed `Time!` + `P1 wins!` (or `No points scored` when all `0`) and `round ended: [...]`; firing after `0:00` added no points. See **Bug 1** |
| **Window resizing** | Score cards and background scaled, but see **Bug 2**, **Bug 3**, **Bug 4** | Targets (`nx, ny`), bottom score bar, and `Time!` banner re-centered cleanly, but see **Bug 3** |
| **Console errors** | 0 app console errors | 0 app console errors |

---

## Bugs Found

### Bug 1: Pressing `F` or `T` after a round ends does not restart the round
- **Steps:**
  1. Open `/dev/mock` and press `F` (Fruit Slash) or `T` (Target Rush).
  2. Wait 10 seconds until the round ends (`TIME'S UP!` or `Time!` appears, and `round ended: [...]` shows in the MOCK overlay).
  3. Press `F` again (while in Fruit Slash) or `T` again (while in Target Rush).
- **Expected result:** A new 10-second round starts with scores reset to `0` and the round-end banner cleared.
- **Actual result:** `round ended: [...]` disappears from the MOCK overlay, but the Phaser scene stays frozen on `TIME'S UP!` / `Time!` with `0` / `0:00` on the timer and previous scores still shown. You have to switch to another scene (e.g., `P` then `F`) to play again.
- **Screenshot:** attached in the pull request

### Bug 2: Fruit Slash `TIME'S UP!` banner does not re-center on window resize after round end
- **Steps:**
  1. Open `/dev/mock`, press `F`, and wait 10 seconds for `TIME'S UP!` to appear (tested at `1280×800` and `800×700`).
  2. Resize the browser window narrower (`1280×800` → `800×700`) or wider (`800×700` → `1440×900`).
- **Expected result:** `TIME'S UP!` stays centered in the resized viewport.
- **Actual result:** `TIME'S UP!` remains at its old coordinates—getting clipped past the right edge when shrunk to `800×700`, or left offset to the upper-left when expanded to `1440×900`.
- **Screenshot:** attached in the pull request

### Bug 3: `MOCK` overlay overlaps top HUD, timer, and upper-left playfield
- **Steps:**
  1. Open `/dev/mock` and press `F` or `T` at `800×700`, `960×720`, `1280×800`, and `1440×900`.
  2. Observe the top bar during play and after `round ended: [...]` appears.
- **Expected result:** The MOCK controls box does not cover the game's title, timer, or upper-left targets.
- **Actual result:**
  - In **Fruit Slash**, the MOCK box overlaps the `TIME LEFT` panel at `800×700` and `960×720`; once `round ended: [...]` appears, the widened box overlaps `TIME LEFT` even at `1280×800` and `1440×900`.
  - In **Target Rush**, the MOCK box covers the top-left `TARGET RUSH` label at all tested sizes, overlaps the centered timer at `800×700`, and covers `0:00` after round end even at `1280×800` and `1440×900`.
- **Screenshot:** attached in the pull request

### Bug 4: Fruit Slash spawns wave fruits partly off-screen on narrow windows (`800×700`)
- **Steps:**
  1. Resize the browser window to `800×700` and press `F` to start Fruit Slash.
  2. Watch fruit waves launch from the bottom of the screen.
- **Expected result:** All fruits in each wave stay fully inside `[0, width]`.
- **Actual result:** In a 4-fruit wave, the leftmost fruit spawned partly outside the left edge of the `800px` viewport.
- **Screenshot:** attached in the pull request
