# /dev/mock Test Report

- **Tester:** @PRAVIN-952006
- **OS:** macOS 15.3.1
- **Browser:** Google Chrome 159.0.8154.113
- **Commit tested:** `a0cd8b7b078989d62d8bc6bcea9860bd4590f5f3`

## Test Environment

- Route: `/dev/mock` (10-second rounds)
- Games tested: Fruit Slash (`F`) and Target Rush (`T`)
- Controls checked: Mouse aim, `Space` to swing (Fruit Slash), click to fire (Target Rush), keys `1` to `4` to switch active player (`P1`–`P4`)

## Checks Performed

| Area | Fruit Slash (`F`) | Target Rush (`T`) | Result |
| --- | --- | --- | --- |
| Scoring | Single fruit `+10`, multi-fruit combo (`2x` `+30`, `3x` `+50`), streak counter updates | Normal target `+10`, bonus target `+30` | Pass |
| Penalties | Bomb hit subtracts `-30` (including below 0), resets streak, triggers explosion | Penalty target subtracts `-15` (including below 0) | Pass |
| Hit areas vs sprites | Slash reach aligns cleanly with visible fruits and tighter bomb radius | Shot hit detection matches visible target rings with slight rim forgiveness | Pass |
| Player switching (`1`–`4`) | Cursor color/shape and per-player score cards track `P1`–`P4` independently | Reticle tint and per-player HUD scores track `P1`–`P4` independently | Pass |
| Timer & round end | 10s countdown, `FINAL RUSH!` at last quarter, red warning in last 3s, `TIME'S UP!` + `round ended` payload once | `0:10` countdown, `Time!` banner + winner line + `round ended` payload once | Pass |
| Window resizing | Canvas, background, timer, and score cards resize cleanly during active play | Canvas, targets, reticles, and HUD resize cleanly during active play | Minor post-round issue (see Bug 2) |

## Bugs / Minor Findings

### 1. Pressing `F` or `T` after a round ends does not restart the same game

- **Steps:**
  1. Open `/dev/mock` and press `F` (or `T`).
  2. Wait 10 seconds for the round to finish (`round ended` appears in the mock HUD).
  3. Press `F` (or `T`) again to start another round of the same game.
- **Expected result:** A fresh 10-second round of the selected game starts immediately.
- **Actual result:** Nothing happens because the `scene` state stays on the same key (`FruitSlash` / `TargetRush`), so `PhaserGame` does not remount the scene. You have to switch to another scene (`P` or the other game) and then switch back.

### 2. `TIME'S UP!` text in Fruit Slash does not re-center on window resize

- **Steps:**
  1. Open `/dev/mock`, press `F`, and let the 10-second round finish so `TIME'S UP!` appears at the center.
  2. Resize the browser window narrower or wider.
- **Expected result:** The `TIME'S UP!` banner stays centered along with the background, timer panel, and player score cards.
- **Actual result:** The background, timer panel, and score cards reposition properly, while the `TIME'S UP!` text stays anchored at the old viewport center coordinates.

### 3. Mock overlay covers the top-left `TARGET RUSH` title on `/dev/mock`

- **Steps:**
  1. Open `/dev/mock` and press `T` to launch Target Rush.
  2. Look at the top-left corner of the canvas.
- **Expected result:** Both the mock control overlay and the `TARGET RUSH` HUD label are readable without overlap.
- **Actual result:** The `left-6 top-6` mock HUD box sits directly over the `TARGET RUSH` label in the top-left of the scene.
