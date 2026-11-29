# Lullock — the bedtime puzzle that dims you to sleep

An original, playable web app for desktop Chrome. One session is one slow rotating
puzzle: the player turns three rings of a moon dial until each ring's crescent meets
the star at the top. Every ring that settles deepens the night a step — the scene
dims, the moon sinks, the synthesized ambient sound quiets — and once all three have
settled, the session closes on a short guided breathing cue (three slow breaths),
then a goodnight.

There is no score, no timer, no fail state and no fast action. The whole point is a
calm wind-down for an adult who plays to switch off.

## How it is built

- `game/index.html` + `game/src/*.js` — the app, plain static files, no build step,
  no network request, no library. All art is drawn in code on a canvas; all sound
  is synthesized with WebAudio.
- `game/src/config.js` — every tuning number and colour.
- `game/src/rings.js` — the puzzle rules: ring angles, the settling magnet, locking.
- `game/src/render.js` — the night sky, the moon, the dial, the dimming, the breath.
- `game/src/audio.js` — the soft pad, the night-air hush, the settling chime.
- `game/src/input.js` — pointer drags and keyboard.
- `game/src/shots.js` — the deterministic `?shot=start|play|end` scenes for screenshots.
- `game/src/main.js` — boot, the fixed-step loop, the four screens.
- `main.ts` — hands the app in: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library.
- `serve.ts` — a tiny static server for local play (`node serve.ts`, then
  http://localhost:8080).
