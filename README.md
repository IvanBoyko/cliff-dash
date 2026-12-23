# Cliff Dash — Над пропастью

**Source repository:** https://github.com/JaM-Quests/cliff-dash

**Version:** 1.1.2

A dependency-free original 3D-perspective cliff escape game. A narrow ledge lies between a ravine and a wall of stone pistons. Each piston has a three-second cycle. Orange warns of imminent extension. Contact moves the climber sideways; crossing the cliff edge causes a fall and ends the run. Reach the finish at 150 m.

## Play locally
Open `dist/index.html` in a browser, or serve `dist/` with any static HTTP server.

- Arrow keys / WASD: move
- Shift: sprint
- Touch: hold directional buttons + sprint with separate fingers. Game-wide selection and long-press callouts are disabled so Safari cannot interrupt movement.
- Esc / pause button: pause
- Original, synthesized cartoon sounds: start, bumper impact, falling whistle, comic landing, and victory. Toggle all sounds with the music-note button. iOS uses a native MP3 sprite and the playback AudioSession category where supported. Other browsers normally use Web Audio; the alternate media path is available as `?audio=native`. Best distance is stored locally.

## Deploy
Netlify: GitHub production branch `main`; no build command required; publish directory `dist/` via `netlify.toml`.

## Test
Run `node tests/game.test.cjs` to simulate movement, falling, piston collision, pause/restart, controls and winning; run `node tests/ios-audio.test.cjs` to simulate iOS media activation, playback, muting and recovery, plus native multi-touch controls and selection suppression.

The locally generated MP3 is committed; regenerate it with `python3 scripts/generate-sounds.py` (requires ffmpeg).
