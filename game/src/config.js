// Every tuning number and colour in one place. The scene is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon dial: three concentric rings the player turns. Each ring's crescent must
 *  meet the star at the top (angle 0) for the ring to settle. Angles are in radians. */
export const DIAL = { cx: 560, cy: 372, band: 20 };

export const RINGS = [
  { radius: 212, glyphs: 9, color: '#e8c87a', label: 'outer ring' },
  { radius: 152, glyphs: 7, color: '#a8c8e8', label: 'middle ring' },
  { radius: 96, glyphs: 5, color: '#d8a8c8', label: 'inner ring' },
];

/** How close a ring must be to the top (radians) before it settles on its own. */
export const LOCK_TOLERANCE = 0.07;
/** How close (radians) the pointer drag pulls a ring before the magnet eases it in. */
export const MAGNET_TOLERANCE = 0.1;
/** Radians a single arrow-key nudge turns the selected ring. */
export const NUDGE = 0.02;

/** Darkness laid over the scene once each ring settles: the night deepens step by step. */
export const DIM_STEPS = [0, 0.16, 0.34, 0.55];
/** Ambient volume (0..1 of the base level) once each ring settles: the night quiets too. */
export const VOLUME_STEPS = [1, 0.72, 0.48, 0.28];

/** The closing breathing cue: seconds per phase, and how many slow breaths it guides. */
export const BREATH = { inhale: 4, hold: 2, exhale: 6, cycles: 3 };
/** Seconds of stillness after the last ring settles before the breathing cue fades in. */
export const BREATH_DELAY = 1.4;

/** The moon sinks this many pixels per settled ring, and fades this much. */
export const MOON = { x: 1050, y: 118, sink: 78, minAlpha: 0.45 };

export const PALETTE = {
  skyTop: '#1b2142',
  skyMid: '#2e2a52',
  skyLow: '#4a3560',
  horizon: '#6b4a68',
  ground: '#241a30',
  text: '#f5ead2',
  muted: '#b9aec9',
  faint: '#7e7391',
  ring: '#8d84a8',
  notch: '#ffe9a8',
  breath: '#cfe3ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Default seed for the star field and the rings' starting angles. */
export const DEFAULT_SEED = 1;
