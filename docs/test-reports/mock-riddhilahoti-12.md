# `/dev/mock` Test Report — `riddhilahoti-12`

## Environment
- **OS:** Windows 11
- **Browser:** Google Chrome
- **Commit:** `38f55ee5b63b5b83e8d161d908dd183891898d50`
- **Route:** `/dev/mock` (`apps/web/src/pages/DevMockPage.tsx`, 10s round duration)

---

## Checks Performed

### 1. Controls & Scene Switching (`/dev/mock`)
- `F` switches to `FruitSlashScene` and resets round result output.
- `T` switches to `TargetRushScene` and resets round result output.
- `1`–`4` switches the active controlled player (`p1`–`p4`) with distinct player colours.

### 2. Fruit Slash (`F`)
- **Spawning & Hit Areas:** Waves of 3–4 fruits (`fruit-1`–`fruit-5`) and bombs (`fs-bomb` on every second wave) arc across the screen; `slashHits()` checks pointer + `angle` + `strength` reach against `displayWidth * 0.36` (fruit) and `0.24` (bomb).
- **Scoring & Penalties:** `swingScore()` awards `10 / 30 / 50` for `1 / 2 / 3` fruits in one swing and deducts `30` per bomb hit (including at `0`).
- **Timer & Round End:** `timeBar` and `timerText` count down `10s`, trigger `FINAL RUSH!` at 75% progress, turn red and tick in the final 3 seconds, and call `endRound()` once with integer scores.
- **Window Resizing:** `layout()` scales background, timer panel, player score cards, and cursors on `Scale.RESIZE`.

### 3. Target Rush (`T`)
- **Spawning & Hit Areas:** Spawns normal (`+10`), bonus (`+30`), and penalty (`-15`) targets within HUD-safe normalised bounds (`AREA`), with `findHit()` using `AIM_ASSIST = 1.15` against screen-scaled target radii.
- **Scoring & Penalties:** Left-click (`fire`) scores at the shot's normalised `(x, y)` coordinates, clamps scores via `clampScore()`, and removes hit targets immediately so they cannot be scored twice.
- **Timer & Round End:** `tickTimer()` updates `0:10` → `0:00`, ticks in the final 3 seconds, fades remaining targets, displays winner banner, and calls `endRound()` once.
- **Window Resizing:** Targets store normalised `(nx, ny)` coordinates and `layout()` redraws HUD bars, reticles, and banners on `Scale.RESIZE`.

---

## Findings

### Observation 1 (Minor): `FruitSlashScene` end-of-round `TIME'S UP!` banner does not re-center on resize
- **Steps:**
  1. Open `/dev/mock` and press `F` to start Fruit Slash.
  2. Wait 10 seconds for the round to end (`TIME'S UP!` appears).
  3. Resize the browser window.
- **Expected result:** `TIME'S UP!` stays centered at `(width / 2, height / 2)`.
- **Actual result:** In `apps/web/src/games/scenes/FruitSlashScene.ts`, `finish()` creates the `TIME'S UP!` text at `(this.scale.width / 2, this.scale.height / 2)` without keeping a reference updated inside `layout()`, so it remains at the pre-resize coordinates if the window is resized after round end.

No blocking gameplay bugs were found in scoring, penalties, hit detection, timer completion, or player switching.
