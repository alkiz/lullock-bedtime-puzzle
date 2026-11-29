// Boot and the one loop: input is read every frame, the dial advances in fixed 1/60 s
// steps, and the renderer paints what is there. The session moves between four screens:
// title, play, breathing cue and goodnight. There is no score, no timer and no fail
// state anywhere; the only progress is rings settling, the night deepening and the
// sound quieting, one step at a time.
//
// ?seed=N fixes the star field and the rings' starting angles. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BREATH, BREATH_DELAY, DEFAULT_SEED, FIELD, STEP, VOLUME_STEPS } from './config.js';
import { createRandom } from './random.js';
import { createDial } from './rings.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { NUDGE } from './config.js';
import {
  createRenderer,
  SCREEN_BREATH,
  SCREEN_DONE,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const random = createRandom(seed);

// The star field: fixed for a seed, so every load with the same seed looks the same.
const stars = [];
for (let i = 0; i < 90; i += 1) {
  stars.push({
    x: random() * FIELD.width,
    y: random() * 470,
    r: 0.7 + random() * 1.6,
    alpha: 0.35 + random() * 0.6,
    phase: random() * Math.PI * 2,
    speed: 0.25 + random() * 0.5,
  });
}

const dial = createDial(random);
const audio = createAudio();
const renderer = createRenderer(canvas, stars);

const game = {
  dial,
  random,
  screen: SCREEN_TITLE,
  selected: 0,
  breathElapsed: 0,
  breathDelay: 0,
  time: 0,
  muted: false,
  restarts: 0,
};

function selectFirstUnlocked() {
  const rings = dial.state.rings;
  for (let i = 0; i < rings.length; i += 1) {
    if (!rings[i].locked) {
      game.selected = i;
      return;
    }
  }
  game.selected = -1;
}

function onSettled() {
  audio.chime();
  audio.setLevel(VOLUME_STEPS[dial.state.lockedCount]);
  selectFirstUnlocked();
}

const api = {
  begin() {
    if (game.screen === SCREEN_TITLE) {
      game.screen = SCREEN_PLAY;
      audio.ensure();
    }
  },
  ringAt(x, y) {
    return dial.ringAt(x, y);
  },
  selectRing(index) {
    if (index >= 0 && index < 3 && !dial.state.rings[index].locked) game.selected = index;
  },
  cycleRing() {
    for (let step = 1; step <= 3; step += 1) {
      const next = (game.selected + step) % 3;
      if (!dial.state.rings[next].locked) {
        game.selected = next;
        return;
      }
    }
  },
  dragRing(index, delta) {
    if (game.screen !== SCREEN_PLAY) return;
    const before = dial.state.lockedCount;
    dial.turn(index, delta);
    if (dial.state.lockedCount > before) onSettled();
  },
  nudge(direction) {
    if (game.screen !== SCREEN_PLAY || game.selected < 0) return;
    const before = dial.state.lockedCount;
    dial.turn(game.selected, direction * NUDGE);
    if (dial.state.lockedCount > before) onSettled();
  },
  mute() {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
  },
  restart() {
    if (game.screen !== SCREEN_BREATH && game.screen !== SCREEN_DONE) return;
    game.restarts += 1;
    dial.reset(createRandom(seed + game.restarts));
    game.screen = SCREEN_TITLE;
    game.selected = 0;
    game.breathElapsed = 0;
    game.breathDelay = 0;
    audio.setLevel(VOLUME_STEPS[0]);
  },
};

createInput(canvas, api);

// A small debug handle for the local playtest: the shipped game never reads it.
window.__lullock = { game, dial, audio };

function view() {
  return {
    screen: game.screen,
    dial,
    progress: dial.state.lockedCount,
    selected: game.selected,
    breath: { elapsed: game.breathElapsed },
    time: game.time,
    muted: game.muted,
  };
}

function stepWorld(dt) {
  game.time += dt;
  dial.step(dt);
  if (game.screen === SCREEN_PLAY && dial.state.lockedCount === 3) {
    game.breathDelay += dt;
    if (game.breathDelay >= BREATH_DELAY) {
      game.screen = SCREEN_BREATH;
      game.breathElapsed = 0;
    }
  } else if (game.screen === SCREEN_BREATH) {
    game.breathElapsed += dt;
    const cycle = BREATH.inhale + BREATH.hold + BREATH.exhale;
    if (game.breathElapsed >= cycle * BREATH.cycles) {
      game.screen = SCREEN_DONE;
    }
  }
}

if (shot) {
  // A staged scene for a screenshot: pose it, paint it twice, signal readiness.
  const staged = stageShot(shot, game);
  game.screen = staged.screen;
  game.selected = staged.selected;
  game.breathElapsed = staged.breath.elapsed;
  game.time = staged.time;
  let painted = 0;
  function paint() {
    renderer.draw(view());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      stepWorld(STEP);
      acc -= STEP;
    }
    renderer.draw(view());
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
