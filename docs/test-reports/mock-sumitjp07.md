# /dev/mock test report

- Tester: @sumitjp07
- OS: Windows 10/11 (x64, build 26300)
- Browsers: Chrome 152.0.7977.167, Google Chrome (Headless)
- Commit: 38f55ee

## Bug 1: Pressing F or T after round end does not restart the round

**Steps:**
1. Open `/dev/mock` and press `F` (Fruit Slash) or `T` (Target Rush).
2. Wait 10 seconds for the round to finish (`TIME'S UP!` / `Time!` and `round ended:` JSON appear).
3. Press `F` (in Fruit Slash) or `T` (in Target Rush) again.

**Expected:** Pressing `F` or `T` starts a fresh 10-second round of that game.
**Actual:** The `round ended:` JSON clears from the `MOCK` box, but the game stays frozen at `0` / `0:00` with the end banner and old scores until you switch to another scene (`P`) and back.

**Screenshot:**
![Bug 1: Fruit Slash frozen after round end and off-center after resize](https://github.com/user-attachments/assets/0208e851-4793-46d3-9cc3-09f185e62c6a)

## Bug 2: Fruit Slash TIME'S UP! banner clips at 420x720 and stays off-center after resize

**Steps:**
1. Play a round of Fruit Slash (`F`) at `1280x720` until `TIME'S UP!` appears.
2. Resize the viewport to `420x720`.
3. Resize back to `1280x720`.

**Expected:** `TIME'S UP!` scales and re-centers to fit the viewport.
**Actual:** At `420x720`, `TIME'S UP!` keeps a fixed `64px` size and clips off the right edge of the canvas. Resizing back to `1280x720` leaves the banner shifted off-center to the left.

**Screenshot:**
![Bug 2: Fruit Slash TIME'S UP banner clips at 420x720](https://github.com/user-attachments/assets/e3c27184-e8ca-4cbf-84ed-06f7c8c5e1c7)

## Bug 3: MOCK overlay overlaps Target Rush title, upper-left play area, and center timer

**Steps:**
1. Open `/dev/mock` and switch to Target Rush (`T`) or Fruit Slash (`F`) at `1280x720` and `420x720`.
2. Play until `round ended:` JSON is shown in the `MOCK` box.

**Expected:** The `MOCK` box stays clear of game text, targets, and the timer.
**Actual:** In Target Rush (`1280x720`), the `MOCK` box covers the top-left `TARGET RUSH` header and upper-left target area. Once `round ended:` appears at `1280x720` (or during active play at `420x720`), the `MOCK` box overlaps the center timer (`TIME LEFT 0` / `0:00`).

**Screenshots:**
![Bug 3: MOCK overlay overlaps Target Rush at 1280x720](https://github.com/user-attachments/assets/d6073197-ce2a-4ee6-b20f-87042d9781be)
![Bug 3: MOCK overlay overlaps center timer at 420x720](https://github.com/user-attachments/assets/c567651a-5bc8-4b67-998a-d8e4fc8a8afb)

## Other checks

- [x] `P` / `F` / `T` switch between Placeholder, Fruit Slash, and Target Rush
- [x] Keys `1` to `4` switch active player (`P1` to `P4`) and reticle color
- [x] `Space` swings in Fruit Slash; mouse click fires in Target Rush
- [x] Fruit Slash scoring (`+10` per fruit, `2x JUICY!` combo, `3` streak `is on fire!`)
- [x] Fruit Slash bomb `-30` penalty verified from positive score (`50 -> 20`) and from `0` (`0 -> -30`)
- [x] Fruit Slash stops spawning and ignores `Space` swings after `TIME'S UP!`
- [x] Target Rush `+10` normal hits, `0:03` red timer, `P2 wins!` banner, and `420x720` hits verified (random spawns during automated test sweeps did not hit a `-15` penalty target)
- [x] No console or page errors observed
