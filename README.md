# Cliff Dash — Над пропастью

**Version:** 1.0.1

A dependency-free original 3D-perspective cliff escape game. A narrow ledge lies between a ravine and a wall of stone pistons. Each piston has a three-second cycle. Orange warns of imminent extension. Contact moves the climber sideways; crossing the cliff edge causes a fall and ends the run. Reach the finish at 150 m.

## Play locally
Open `dist/index.html` in a browser, or serve `dist/` with any static HTTP server.

- Arrow keys / WASD: move
- Shift: sprint
- Touch: directional buttons + sprint
- Esc / pause button: pause
- Sound can be toggled. Best distance is stored locally.

## Deploy
Netlify: GitHub production branch `main`; no build command required; publish directory `dist/` via `netlify.toml`.

## Test
Run `node tests/game.test.cjs` to simulate movement, falling, piston collision, pause/restart, controls and winning.
