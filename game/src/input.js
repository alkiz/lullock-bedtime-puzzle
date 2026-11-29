// Pointer and keyboard input, with no game rules in it: it reports gestures and lets
// the game decide what they mean. Pointer drags turn rings; arrow keys nudge the
// selected ring; 1/2/3 or Tab choose a ring; M mutes; R begins again; Space begins.

import { DIAL } from './config.js';

export const ACTION_BEGIN = 'begin';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

export function createInput(canvas, api) {
  let dragging = -1;
  let lastAngle = 0;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function pointerAngle(x, y) {
    return Math.atan2(y - DIAL.cy, x - DIAL.cx);
  }

  function onPointerDown(event) {
    const p = toField(event);
    api.begin();
    const index = api.ringAt(p.x, p.y);
    if (index >= 0) {
      dragging = index;
      api.selectRing(index);
      lastAngle = pointerAngle(p.x, p.y);
      canvas.setPointerCapture?.(event.pointerId);
    }
    event.preventDefault();
  }

  function onPointerMove(event) {
    if (dragging < 0) return;
    const p = toField(event);
    const angle = pointerAngle(p.x, p.y);
    let delta = angle - lastAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    lastAngle = angle;
    api.dragRing(dragging, delta);
    event.preventDefault();
  }

  function onPointerUp(event) {
    dragging = -1;
    event.preventDefault();
  }

  function onKeyDown(event) {
    if (event.key === ' ') {
      api.begin();
      event.preventDefault();
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      api.mute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      api.restart();
      return;
    }
    if (event.key === 'Tab') {
      api.cycleRing();
      event.preventDefault();
      return;
    }
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      api.selectRing(Number(event.key) - 1);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      api.begin();
      api.nudge(event.key === 'ArrowRight' ? 1 : -1);
      event.preventDefault();
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return {
    get dragging() {
      return dragging;
    },
  };
}
