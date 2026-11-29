// A tiny seeded random number generator, so the star field and the rings' starting
// angles are the same on every load with the same seed. Mulberry32.

export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A starting angle for a ring: well away from the top, so no ring begins settled. */
export function startingAngle(random) {
  const sign = random() < 0.5 ? -1 : 1;
  return sign * (0.9 + random() * 2.1);
}
