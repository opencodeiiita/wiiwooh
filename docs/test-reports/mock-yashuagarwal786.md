# /dev/mock gameplay test report

- Tester: @yashuagarwal786
- OS: Windows 11 Home, 10.0.26300
- Browser: Google Chrome 159.0.8154.113, headless
- Commit: a0cd8b7b078989d62d8bc6bcea9860bd4590f5f3
- Viewports: 1280 × 720 and 420 × 720

## Bug 1 — Selecting the same game after round end leaves it frozen

**Steps**
1. Open /dev/mock at 1280 × 720 and press F.
2. Move the pointer and press Space until the 10-second round ends.
3. Press F again.

**Expected** — A fresh Fruit Slash round starts with a reset timer and scores.

**Actual** — The round-end JSON disappears from the mock overlay, but the timer remains at 0 and TIME'S UP! and the old score remain visible. Switching to P and then F starts a new scene.

**Evidence** — fruit-repeat.png (attach to PR).

## Bug 2 — Mock overlay covers game information at narrow widths

**Steps**
1. Open /dev/mock and press T.
2. Resize the viewport to 420 × 720.
3. Observe the header and timer during or after the round.

**Expected** — The game header and timer remain readable and the controls do not obstruct the playfield.

**Actual** — The mock overlay expands across most of the narrow viewport and covers the timer and upper playfield. At desktop width it also overlaps the Target Rush header.

**Evidence** — target-small.png (attach to PR).

## Checks performed

- Switched P / F / T and selected players with keys 1–4.
- Played a Fruit Slash round with pointer movement and Space. The score reached 130 and the round-end callback reported 130 for P1.
- Played Target Rush with pointer clicks and player switching. The timer reached zero and the round-end callback returned once. The automated sweep did not land a scoring hit, so normal, bonus and penalty hit scoring remain unverified in this run.
- Resized both games to 420 × 720 and back to 1280 × 720.
- No browser console errors or uncaught page errors were observed during the run.
- Individual bomb penalties and exact sprite-edge hit boundaries were not verified in browser play.

## Evidence

Attach gameplay.gif, fruit-repeat.png and target-small.png to the PR. Evidence was captured from the running /dev/mock page.
