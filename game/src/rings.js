// The puzzle itself, with no drawing and no browser in it: three rings on a dial, each
// carrying small star glyphs and one bright crescent. A ring settles when its crescent
// meets the star at the top; settled rings lock, the night deepens, and once all three
// have settled the session is ready for its breathing cue.

import { DIAL, LOCK_TOLERANCE, MAGNET_TOLERANCE, RINGS } from './config.js';
import { startingAngle } from './random.js';

/** The smallest absolute distance between two angles, in radians. */
export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function createDial(random) {
  const rings = RINGS.map((def, index) => {
    const glyphs = [];
    for (let g = 0; g < def.glyphs; g += 1) {
      // Glyphs are spread around the ring, none sitting on the crescent itself.
      const a = (g / def.glyphs) * Math.PI * 2 + (random() - 0.5) * 0.3;
      glyphs.push({ angle: a, size: 2.5 + random() * 2.5, twinkle: random() * Math.PI * 2 });
    }
    return {
      index,
      radius: def.radius,
      color: def.color,
      label: def.label,
      glyphs,
      angle: startingAngle(random),
      locked: false,
      lockPulse: 0,
    };
  });
  const state = { rings, lockedCount: 0 };

  /** Which ring's band a point (in field coordinates) lies on, or -1. */
  function ringAt(x, y) {
    const dx = x - DIAL.cx;
    const dy = y - DIAL.cy;
    const dist = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    for (const ring of rings) {
      const gap = Math.abs(dist - ring.radius);
      if (gap <= DIAL.band && gap < bestGap) {
        best = ring.index;
        bestGap = gap;
      }
    }
    return best;
  }

  /** Turn a ring by `delta` radians. Locked rings do not move. */
  function turn(index, delta) {
    const ring = rings[index];
    if (ring.locked) return;
    ring.angle += delta;
    if (angleDiff(ring.angle, 0) <= MAGNET_TOLERANCE) {
      // Ease the crescent in along the shortest arc: a plain pull toward 0 would
      // yank a ring sitting just past +PI all the way back across the dial.
      let toward = -ring.angle;
      while (toward > Math.PI) toward -= Math.PI * 2;
      while (toward < -Math.PI) toward += Math.PI * 2;
      ring.angle += toward * 0.22;
    }
    if (angleDiff(ring.angle, 0) <= LOCK_TOLERANCE) settle(index);
  }

  /** Settle a ring exactly on its mark. Returns true when a ring settled. */
  function settle(index) {
    const ring = rings[index];
    if (ring.locked) return false;
    ring.locked = true;
    ring.angle = 0;
    ring.lockPulse = 1;
    state.lockedCount += 1;
    return true;
  }

  /** Advance the lock glow; call once per fixed step. */
  function step(dt) {
    for (const ring of rings) {
      if (ring.lockPulse > 0) ring.lockPulse = Math.max(0, ring.lockPulse - dt * 0.5);
    }
  }

  function reset(randomFn) {
    for (const ring of rings) {
      ring.angle = startingAngle(randomFn);
      ring.locked = false;
      ring.lockPulse = 0;
    }
    state.lockedCount = 0;
  }

  return { state, ringAt, turn, settle, step, reset };
}
