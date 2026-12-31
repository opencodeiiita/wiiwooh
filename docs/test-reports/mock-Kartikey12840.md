# Mock arcade QA report — Issue #154

- Contributor: [@Kartikey12840](https://github.com/Kartikey12840)
- Date: 2026-12-31 (IST)
- Repository: opencodeiiita/wiiwooh
- Tested commit: `a0cd8b7b078989d62d8bc6bcea9860bd4590f5f3`
- OS: Windows NT 10.0.26300.0 (Windows 11)
- Browser: Google Chrome 159.0.8154.113; isolated headless Chrome session via Playwright (real mouse/keyboard actions)
- Main rendering pass: WebGL, ANGLE Intel UHD Graphics / Direct3D 11
- Node.js: 24.18.0; npm 11.16.0
- Route: `http://127.0.0.1:5183/dev/mock` (Vite web workspace only; no phone)
- Viewports tested: 960×540, 740×500 (resized during a round), 760×440

Testing used AI-assisted automated browser interaction against the actual game UI and visible sprites, not simulated scores. Seven completed rounds were observed across both games; two initial Fruit Slash attempts with forced software WebGL and video capture were stopped before the round ended due to slow rendering. Those two attempts are not treated as completed gameplay. Hardware-accelerated retesting completed Fruit Slash rounds successfully.

## Checks and results

| Check | Expected | Actual |
| --- | --- | --- |
| Game selection | F selects Fruit Slash, T selects Target Rush; P switches to Placeholder | Pass. Both games loaded and rendered; P then F/T restarted a round. |
| Player selection | Keys 1–4 select separate player seats | Pass. Active player label and per-seat scores changed independently. |
| Target Rush normal / bonus | Normal hit +10, bonus hit +30 | Pass. Recorded round: P1 +20 from two normal hits; P3 +60 from two bonus hits. A separate resized round ended P1 10 and P3 30. |
| Target Rush penalty | Penalty hit subtracts 15 | Pass. Dedicated round ended P2 **-15**, other seats zero. |
| Target Rush miss | Firing at empty space does not award points | Pass. P4 stayed at zero after an empty-edge click in the first and resized rounds. |
| Fruit Slash combo | Two fruits cut in one swing award +30 | Pass. Rendered +30 / “2× JUICY!” popup and P1 score 30; separate round ended P1 30 and P3 30. |
| Fruit Slash bomb | Bomb incurs a penalty, including from zero | Pass for negative scoring: live recorded round ended P2 **-20** after bomb-targeted swings (mixed fruit/bomb total). Exact isolated -30 verified by existing unit tests, not observed as an isolated live hit. |
| Hit areas | Visible center hits score; empty space misses; slash direction and boundary are consistent | Center hits and empty-edge miss passed in the browser. Existing unit tests exercise slash direction, edge bounds and Target Rush aim assist. Fine-grained visual pixel boundaries were not exhaustively verified. |
| Timer and round end | Approximately 10 seconds, then result and end banner | Pass for gameplay on hardware-accelerated Chrome: recorded Target Rush and Fruit Slash both displayed final score JSON and end banners; observed about 9.8 and 10.3 seconds from shortly after selection until result. Fail for timer readability (Bug 1). |
| Window resize | Canvas follows new viewport and gameplay remains usable | Canvas resized to exactly 740×500 for both games; Target Rush retained scores and finished. HUD/overlay overlaps remain (Bug 1). Fruit Slash resized under software rendering but that pass did not finish; hardware replay verified completion at 760×440. |
| Re-select current game | Select a game again after completion to replay or preserve previous result | Fail for Target Rush (Bug 2). Workaround: P then T. |

## Bug 1 — Mock instructions obscure countdown and playable area at smaller window sizes

- **Severity:** medium (UI/readability; reproducible in both games)
- **Steps to reproduce:**
  1. Open `/dev/mock` in Chrome.
  2. Use a 960×540 or 740×500 viewport (browser DevTools responsive mode is sufficient).
  3. Press T, wait for game graphics to appear. Observe the time at the top center.
  4. Press F and observe the Fruit Slash countdown. Resize during a round and inspect again.
- **Expected:** the countdown and game HUD remain legible and unobstructed. Instructions do not cover gameplay targets or round result.
- **Actual:** the dark MOCK instruction box overlays most or part of the centered countdown. At smaller widths it can cover spawned targets; after round end the expanding debug result box can cover the end banner. This is not a crash; the round still ends.
- **Evidence:** `resize-TargetRush.png`, `resize-FruitSlash.png`, `final-TargetRush-1-1.png` (target partly covered), and the gameplay recording.
- **Related UI:** `apps/web/src/pages/DevMockPage.tsx`, absolute top-left mock overlay with a wide instruction row.

## Bug 2 — Reselecting Target Rush after the round ends clears the result without restarting

- **Severity:** medium (replay flow)
- **Steps to reproduce:**
  1. Open `/dev/mock`, press T and play until the approximately 10-second round ends.
  2. Confirm “Time!”, score/winner and `round ended:` details appear.
  3. Press T again and wait.
- **Expected:** reselecting the advertised game should either start a fresh round or leave the previous result available with a clear replay instruction.
- **Actual:** the `round ended:` result disappears from the mock overlay, but the canvas remains at 0:00 with “Time!” and the previous winner/score. The same key does not restart the round.
- **Evidence:** `round-1-end.png` and `same-key-TargetRush.png`.
- **Workaround:** press P first, then T. The game starts a new round.
- **Related UI:** `DevMockPage.tsx` clears the result on the game-selection keystroke, but `PhaserGame.tsx` recreates its game only when the scene value changes.

## Existing project checks

- `npm run typecheck`: PASS (exit 0).
- `npm run lint`: PASS (exit 0).
- `npm test -- --maxWorkers=1`: PASS, 10 test files / 94 tests.
- No JavaScript page errors were observed in the main recorded hardware pass. Initial forced-software WebGL emitted GPU performance warnings; no general timing bug is inferred from that constrained environment.

## Evidence to attach to the PR

- `wiiwooh-qa-clip.webm` — actual 28-second silent recording of both games with input and final scores.
- `resize-TargetRush.png` and `resize-FruitSlash.png` — Bug 1.
- `round-1-end.png` and `same-key-TargetRush.png` — Bug 2 before/after.
- `penalty-round-1-end.png` — Target Rush P2 -15.
- `final-TargetRush-end.png` and `final-FruitSlash-end.png` — final recorded scores.

Screenshots and recording are supplied separately for attachment to the pull request description, not committed to the repository. Only this Markdown report is the proposed repository change; no bugs are fixed as required by #154. Real phone motion, network multiplayer and production deployment are out of scope.
