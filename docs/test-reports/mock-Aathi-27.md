# Mock game test report - /dev/mock

**Commit tested:** a0cd8b7 (`main`)
**OS:** Linux (x86_64), headless Chromium in a remote browser session
**Browser:** Chromium, 1600x813 viewport, hardware acceleration off (software WebGL)
**Method:** the app was run locally from this commit (`npm install`, `npm run dev`), exposed to the browser over an HTTPS tunnel, and driven with real mouse clicks plus keyboard events dispatched to the page. Screenshots were captured during the session. The run was automated; no video was recorded.

Two games were played: Fruit Slash (`F`) and Target Rush (`T`), several rounds each, with players switched using `1`-`4`.

## Bug 1 - The active game cannot be restarted with its own key after a round ends

**Steps**
1. Open `/dev/mock`.
2. Press `F` to start Fruit Slash and let the 10 second round finish, until "TIME'S UP!" shows and the timer reads 0.
3. Press `F` again.

**Expected:** a new Fruit Slash round starts, the timer resets to 10 and the score cards reset.
**Actual:** nothing happens. The screen stays on "TIME'S UP!" with the timer at 0 and the final scores frozen. Pressing `F` several more times has no effect. The only way to start another round is to switch to a different scene (`P` or `T`) and back to `F`.

The same happens in Target Rush: pressing `T` while a Target Rush round is already running does not restart it - the round keeps counting down from where it was (observed going from `0:09` to `0:05` across two presses of `T`).

**Screenshot:** the third image in the PR description shows the frozen "TIME'S UP!" state after `F` was pressed twice more.

## Bug 2 - The MOCK overlay covers the game's own HUD in Target Rush

**Steps**
1. Open `/dev/mock`.
2. Press `T` to start Target Rush.

**Expected:** the debug overlay and the game's own HUD are readable side by side.
**Actual:** the "MOCK · controlling" panel sits on top of the Target Rush header. The game's "TARGET RUSH" title is partly hidden behind it, and the panel covers the top-left corner of the play area, including part of the upper rail where targets travel. In Fruit Slash the same panel covers only empty wall, so the problem only shows in the scene that draws a header there.

**Screenshot:** the fourth image in the PR description shows the overlapping panel and the half-hidden title.

## Bug 3 - A spent target stays on screen as a dark ghost under the next one

**Steps**
1. Open `/dev/mock`, press `T` to start Target Rush.
2. Fire at a target and keep playing.

**Expected:** a target that has been hit or has expired disappears, so the sprite on screen is always a live target.
**Actual:** a spent target remains drawn as a dark grey target at reduced opacity and a new red target spawns partly on top of it. The two overlap, so it is not obvious which sprite is live and which is a leftover, and the visible hit area no longer matches the live target.

**Screenshot:** the last image in the PR description shows the dark ghost target overlapping a red target in the middle of the screen.

## Checks that passed

- `F` and `T` switch between Fruit Slash and Target Rush from the placeholder scene, and `P` returns to it.
- `1`-`4` change the controlled player; the panel label and the pointer colour follow the selection (P1 blue, P2 orange, P3 green, P4 pink).
- Scoring in Fruit Slash matches the documented rule: one fruit cut in a swing scored 10, and the score card updated immediately.
- Switching scenes resets the score cards to 0 for all four players.
- The round timer counts down and the round ends at 10 seconds in both scenes.
- Mouse aim moves the pointer, and clicking in Target Rush fires at the pointer position.

## Not tested

- Window resizing. The browser session used a fixed viewport and I could not resize it, so I have no evidence either way for the resize behaviour the issue asks about.
