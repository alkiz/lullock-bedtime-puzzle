// The screenshot scenes behind ?shot=start|play|end. Each one poses the real game at
// a fixed moment, from a fresh dial with a fixed seed, so the frame is what a real
// session looks like and the same seed always gives the same frame.

import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Pose `game` at the named scene (start, play or end; any other name is start) and
 * return the view the renderer should paint.
 */
export function stageShot(name, game) {
  const { dial, random } = game;
  if (name === 'play') {
    dial.reset(random);
    // One ring settled, one nearly home, one still far out: a session half wound down.
    dial.settle(0);
    dial.state.rings[1].angle = 0.14;
    dial.state.rings[2].angle = -0.7;
    return {
      screen: SCREEN_PLAY,
      progress: 1,
      selected: 1,
      breath: { elapsed: 0 },
      time: 24,
    };
  }
  if (name === 'end') {
    dial.reset(random);
    dial.settle(0);
    dial.settle(1);
    dial.settle(2);
    return {
      screen: SCREEN_BREATH,
      progress: 3,
      selected: -1,
      breath: { elapsed: 2.0 },
      time: 90,
    };
  }
  dial.reset(random);
  return {
    screen: SCREEN_TITLE,
    progress: 0,
    selected: -1,
    breath: { elapsed: 0 },
    time: 4,
  };
}
