// Everything the player sees, and nothing else: the night sky, the sinking moon, the
// moon dial, the deepening dark, and the closing breathing cue. The renderer never
// changes game state; it paints what the state says, scaled to the window.

import { BREATH, DIAL, DIM_STEPS, FIELD, FONT, MOON, PALETTE, RINGS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

/** A soft five-point star, drawn in code. */
function drawStar(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A small crescent moon mark: the key each ring carries to its home star. */
function drawCrescent(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas, stars) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
  }

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  /** The moon, with its glow and craters: it sinks and softens as rings settle. */
  function drawMoon(progress) {
    const moonY = MOON.y + progress * MOON.sink;
    const moonAlpha = 1 - progress * (1 - MOON.minAlpha);
    const moonGlow = ctx.createRadialGradient(MOON.x, moonY, 10, MOON.x, moonY, 120);
    moonGlow.addColorStop(0, `rgba(255, 240, 200, ${0.5 * moonAlpha})`);
    moonGlow.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(MOON.x, moonY, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = moonAlpha;
    ctx.fillStyle = '#ffedbe';
    ctx.beginPath();
    ctx.arc(MOON.x, moonY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = moonAlpha * 0.5;
    ctx.fillStyle = '#e8d5a0';
    ctx.beginPath();
    ctx.arc(MOON.x - 14, moonY - 8, 9, 0, Math.PI * 2);
    ctx.arc(MOON.x + 12, moonY + 14, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawSky(progress, time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(0.85, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Stars: they twinkle almost imperceptibly and fade a little as the night deepens.
    const starFade = 1 - progress * 0.16;
    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(time * s.speed + s.phase);
      ctx.globalAlpha = s.alpha * tw * starFade;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moon sinks and softens as rings settle.
    drawMoon(progress);

    // Low hills, barely there, so the dial has somewhere to stand.
    ctx.fillStyle = PALETTE.ground;
    ctx.beginPath();
    ctx.moveTo(0, 640);
    ctx.quadraticCurveTo(320, 600, 640, 636);
    ctx.quadraticCurveTo(980, 668, 1280, 624);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
  }

  function drawDial(dial, selected, time, screen) {
    const { rings } = dial.state;
    const titleDim = screen === SCREEN_TITLE ? 0.55 : 1;

    // The home star at the top: what every crescent is turning toward. It stays
    // hidden on the title screen, where it would sit behind the title itself.
    if (screen !== SCREEN_TITLE) {
      ctx.save();
      ctx.globalAlpha = 0.9 * titleDim;
      drawStar(ctx, DIAL.cx, DIAL.cy - RINGS[0].radius - 26, 11, 0.95);
      ctx.restore();
    }

    for (const ring of rings) {
      const locked = ring.locked;
      const isSelected = selected === ring.index && screen === SCREEN_PLAY;
      ctx.save();
      // The ring's band.
      ctx.strokeStyle = isSelected ? '#cfc4e8' : PALETTE.ring;
      ctx.lineWidth = isSelected ? 3.5 : 2;
      ctx.globalAlpha = (locked ? 0.95 : 0.6) * titleDim;
      ctx.beginPath();
      ctx.arc(DIAL.cx, DIAL.cy, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      // A soft golden glow while a ring has just settled.
      if (ring.lockPulse > 0) {
        ctx.globalAlpha = ring.lockPulse * 0.5 * titleDim;
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(DIAL.cx, DIAL.cy, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Glyphs riding the ring.
      for (const glyph of ring.glyphs) {
        const a = glyph.angle + ring.angle;
        const x = DIAL.cx + Math.cos(a) * ring.radius;
        const y = DIAL.cy + Math.sin(a) * ring.radius;
        const tw = 0.5 + 0.5 * Math.sin(time * 0.4 + glyph.twinkle);
        ctx.globalAlpha = (0.35 + 0.45 * tw) * titleDim;
        ctx.fillStyle = ring.color;
        ctx.beginPath();
        ctx.arc(x, y, glyph.size, 0, Math.PI * 2);
        ctx.fill();
      }
      // The crescent: bright, unmistakable, at the ring's own angle.
      const ca = ring.angle - Math.PI / 2;
      const cxp = DIAL.cx + Math.cos(ca) * ring.radius;
      const cyp = DIAL.cy + Math.sin(ca) * ring.radius;
      ctx.globalAlpha = (locked ? 1 : 0.95) * titleDim;
      drawCrescent(ctx, cxp, cyp, 13, locked ? '#ffe9a8' : ring.color);
      if (locked) {
        // A settled ring wears a small star beside its crescent.
        drawStar(ctx, cxp, cyp - 24, 6, 0.9 * titleDim);
      }
      ctx.restore();
    }

    // A faint decorative star ring, turning almost imperceptibly on its own.
    ctx.save();
    ctx.globalAlpha = 0.25 * titleDim;
    ctx.strokeStyle = '#a89ec8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(DIAL.cx, DIAL.cy, RINGS[0].radius + 52, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2 + time * 0.002;
      const x = DIAL.cx + Math.cos(a) * (RINGS[0].radius + 52);
      const y = DIAL.cy + Math.sin(a) * (RINGS[0].radius + 52);
      ctx.fillStyle = '#c9c0e8';
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(view) {
    const { progress, muted } = view;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 26px ${FONT}`;
    ctx.fillText('Lullock', 36, 52);
    ctx.font = `300 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('a slow puzzle for switching off', 36, 76);

    // The wind-down: three small dots that fill as rings settle, under their label.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `300 15px ${FONT}`;
    ctx.fillText(muted ? 'sound off · M to unmute' : 'sound on · M to mute', FIELD.width - 36, 52);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `300 13px ${FONT}`;
    ctx.fillText('wind-down', FIELD.width - 36, 82);
    for (let i = 0; i < 3; i += 1) {
      const x = FIELD.width - 116 + i * 26;
      const y = 100;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      if (i < progress) {
        ctx.fillStyle = '#ffe9a8';
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.faint;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // The hint line, low and quiet.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `300 16px ${FONT}`;
    const hint =
      view.screen === SCREEN_PLAY
        ? 'Drag a ring to turn it  ·  ← → nudge  ·  1 2 3 choose a ring'
        : view.screen === SCREEN_TITLE
          ? 'Click or press Space to begin'
          : 'Breathe with the circle  ·  R to begin again';
    ctx.fillText(hint, FIELD.width / 2, FIELD.height - 28);
  }

  function drawTitle() {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `200 84px ${FONT}`;
    ctx.fillText('Lullock', FIELD.width / 2, 168);
    ctx.font = `300 21px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('turn the moon dial · settle the stars · drift off to sleep', FIELD.width / 2, 206);
    ctx.font = `300 16px ${FONT}`;
    ctx.fillStyle = PALETTE.faint;
    ctx.fillText('no score · no timer · no rush', FIELD.width / 2, 238);
  }

  function drawBreath(view) {
    const { breath } = view;
    const cycle = BREATH.inhale + BREATH.hold + BREATH.exhale;
    const t = breath.elapsed % cycle;
    let phase;
    let size;
    let text;
    if (t < BREATH.inhale) {
      phase = t / BREATH.inhale;
      size = lerp(64, 148, easeInOut(phase));
      text = 'Breathe in…';
    } else if (t < BREATH.inhale + BREATH.hold) {
      size = 148;
      text = 'Hold…';
    } else {
      phase = (t - BREATH.inhale - BREATH.hold) / BREATH.exhale;
      size = lerp(148, 64, easeInOut(phase));
      text = 'Breathe out…';
    }
    const cx = FIELD.width / 2;
    const cy = 330;
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, size + 90);
    glow.addColorStop(0, 'rgba(190, 210, 255, 0.28)');
    glow.addColorStop(1, 'rgba(190, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, size + 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.breath;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 34px ${FONT}`;
    ctx.fillText(text, cx, cy + 12);
    ctx.font = `300 16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const done = Math.min(BREATH.cycles, Math.floor(breath.elapsed / cycle) + 1);
    ctx.fillText(`slow breath ${done} of ${BREATH.cycles}`, cx, cy + 208);
  }

  function drawDone() {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `200 44px ${FONT}`;
    ctx.fillText('Goodnight — sleep well.', FIELD.width / 2, 330);
    ctx.font = `300 17px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('the dial is settled and the night is quiet', FIELD.width / 2, 372);
  }

  function draw(view) {
    resize();
    fit();
    const { screen, progress, time } = view;
    const dim = DIM_STEPS[Math.min(3, progress)];

    drawSky(progress, time);
    drawDial(view.dial, view.selected, time, screen);

    // The night deepens over the scene; the words below stay readable.
    if (dim > 0) {
      ctx.fillStyle = `rgba(8, 6, 18, ${dim})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // The breathing cue gets its own extra veil, so the dial recedes and the cue
    // is the one thing the eye rests on.
    if (screen === SCREEN_BREATH || screen === SCREEN_DONE) {
      ctx.fillStyle = 'rgba(8, 6, 18, 0.32)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    if (screen === SCREEN_TITLE) drawTitle();
    if (screen === SCREEN_BREATH) drawBreath(view);
    if (screen === SCREEN_DONE) drawDone();
    drawHud(view);

    // The spoken status line, for screen readers.
    const status = document.getElementById('status');
    if (status) {
      status.textContent =
        screen === SCREEN_TITLE
          ? 'Lullock. A slow bedtime puzzle. Turn the rings until their crescents meet the star.'
          : screen === SCREEN_BREATH
            ? 'The dial is settled. Breathe in, hold, breathe out.'
            : screen === SCREEN_DONE
              ? 'Goodnight. The session is over.'
              : `${progress} of 3 rings settled.`;
    }
  }

  return { draw, resize };
}
