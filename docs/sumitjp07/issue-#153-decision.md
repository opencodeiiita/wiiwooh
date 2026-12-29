# Issue #153 — decision log

## What I decided

- **Props stay exactly as specified** (`players`, `results`, `onBackToLobby`). The H6 design also shows a Play Again button, but there is no handler for it in the agreed props, so I rendered only Back to Lobby instead of a dead button. Adding Play Again later is a one-prop change.
- **Ranking lives in its own pure module** (`ranking.ts`) so the tie/empty/disconnected rules are unit-tested without a DOM. Tied scores share a rank (1, 1, 3) and keep their input order, so a tie at the top shows two winners and the heading reads "It's a tie!".
- **Unknown or duplicate results are ignored** rather than crashing the host screen mid-celebration; the first result for a player wins.
- **Player shape follows the design** (circle, triangle, diamond, square by player position) and colour comes from props, so identity never depends on colour alone.
- **Motion respects `prefers-reduced-motion`**: the score count-up and confetti are skipped for viewers who opt out.
- **Dev preview mirrors the existing dev pages**: `/dev/results` with scenario buttons (4 players, 1 player, tie, empty) and `?scenario=` deep links for screenshots.

## AI assistance

An AI assistant helped draft this component, the ranking tests and this log. I reviewed the design, props and edge cases against issue #153 before submitting.
