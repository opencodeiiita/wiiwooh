# Mock game test report – Issue #154

- OS: Debian GNU/Linux 13, Linux x86_64.
- Browser: headless Chromium 158.0.8127.0.
- Tested upstream commit: `a0cd8b7b078989d62d8bc6bcea9860bd4590f5f3`.
- Route: `/dev/mock`, using keyboard and pointer events in a Playwright-assisted browser run. AI assistance was used to automate and record the checks, inspect game state and prepare this report. No gameplay code was modified.

## Reproduced issue: mock instructions obscure the timer and game HUD

1. Open `/dev/mock` at 960×720 and press T for Target Rush.
2. Let a round start, then resize to 800×600; repeat with F for Fruit Slash, including at 800×600.
3. Look at the top-center countdown while the mock instruction box is displayed.

**Expected:** The countdown and gameplay HUD remain legible at all supported window sizes; debug instructions should not cover them.

**Actual:** The dark mock instructions overlay covers the game title and part of the yellow timer in Target Rush, and overlays most of the Fruit Slash timer at 800×600. This makes it difficult to see the remaining time at a glance.

**Evidence:** Reproduced with the visible mock overlay in the game screenshots for Target Rush (captured at 960×720, countdown 0:06) and Fruit Slash (800×600, countdown 10). Attach the original screen captures to the PR conversation, not the repository.

## Checks performed

| Check | Observed result |
|---|---|
| Target Rush normal/bonus hit | +10 / +30 registered on targets clicked at their visible centers. |
| Player switching | P1 scored 10; after switching to P2, its score increased independently to 50. P3/P4 stayed at 0. |
| Target Rush resize | Canvas resized from 960×720 to 800×600; subsequent normal and bonus clicks still registered. |
| Target Rush timer/end | Two rounds reached 0:00. First results: P1=10, P2=50, P3/P4=0. Second results: P1=0, P2=165, P3/P4=0. Post-round input did not change either emitted result. |
| Fruit Slash fruit and bomb | Visible fruit cut registered +10; bomb cut reduced P2 from 30 to 0 twice. Combo swings produced larger score increments. |
| Fruit Slash player switching | P1 stayed at 30 while P2's score changed independently. |
| Fruit Slash resize/end | Resizing was attempted and cuts continued. The cloud's software-rendered environment was slow, so full round-end timing could not be verified within this pass. This is an environment limitation, not a confirmed game bug. |

In the second Target Rush round, a penalty hit reduced P2 from 130 to 115 (-15), and targets still registered after resizing from 800×600 to 640×480. No browser page errors were emitted in the second pass. Direct P3/P4 input controls were not tested. Further checks are recommended on a normal hardware-accelerated browser.

Existing Vitest suite: 94 tests passed across 10 test files. Typecheck and lint passed. No code or dependency changes were made.
