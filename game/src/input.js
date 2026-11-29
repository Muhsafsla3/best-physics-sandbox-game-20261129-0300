// TUMBLEYARD — mouse + keyboard: place, drag, rotate, erase, quick-spawn, hotkeys.
import { ARENA, PARTS, GRAVITY_MODES } from './config.js';
import { spawnPart, removeBody, bodyAt, clearDynamic, detonate, setChallenge } from './world.js';

export function bindInput(canvas, w, sounds, ui) {
  let dragging = null, dragOffX = 0, dragOffY = 0;
  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * ARENA.w,
      y: ((e.clientY - r.top) / r.height) * ARENA.h,
    };
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    sounds.unlock();
    const p = toWorld(e);
    if (w.screen === 'title') { w.screen = 'play'; ui.refresh(); return; }
    if (e.button === 2) {
      const b = bodyAt(w, p.x, p.y);
      if (b) { removeBody(w, b); sounds.click(); }
      return;
    }
    if (!w.running) {
      const b = bodyAt(w, p.x, p.y);
      if (b) { dragging = b; dragOffX = b.x - p.x; dragOffY = b.y - p.y; b.vx = 0; b.vy = 0; b.angVel = 0; return; }
    }
    placeAt(p);
  });
  canvas.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const p = toWorld(e);
    dragging.x = p.x + dragOffX; dragging.y = p.y + dragOffY;
    dragging.vx = 0; dragging.vy = 0; dragging.angVel = 0;
  });
  window.addEventListener('mouseup', () => { dragging = null; });
  canvas.addEventListener('dblclick', (e) => {
    const p = toWorld(e);
    const b = bodyAt(w, p.x, p.y);
    if (b && b.kind === 'bomb') detonate(w, b, sounds);
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    w.ghostAngle += (e.deltaY > 0 ? 1 : -1) * 0.12;
  }, { passive: false });
  function placeAt(p) {
    if (w.running) {
      // While running, clicks quick-spawn balls and bombs from above.
      if (w.selected === 'ball' || w.selected === 'bomb') {
        if (w.selected === 'ball' && w.challenge.id === 'tower' && w.ammoBalls <= 0) return;
        if (w.selected === 'bomb' && w.challenge.id === 'tower' && w.ammoBombs <= 0) return;
        const b = spawnPart(w, w.selected, p.x, 60, 0);
        if (b) {
          if (w.challenge.id === 'tower' && w.selected === 'ball') w.ammoBalls--;
          if (w.challenge.id === 'tower' && w.selected === 'bomb') w.ammoBombs--;
          sounds.click();
        }
      }
      return;
    }
    const b = spawnPart(w, w.selected, p.x, p.y, w.ghostAngle);
    if (b) sounds.click();
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    const part = PARTS.find((p) => p.key === k);
    if (part) { w.selected = part.id; ui.refresh(); sounds.click(); return; }
    if (k === ' ') { e.preventDefault(); toggleRun(); }
    else if (k === 'r') { w.ghostAngle += Math.PI / 12; }
    else if (k === 'g') {
      w.gravityIndex = (w.gravityIndex + 1) % GRAVITY_MODES.length;
      w.message = `Gravitasi: ${GRAVITY_MODES[w.gravityIndex].label}`;
      ui.refresh();
    }
    else if (k === 'x') { eraseUnderCursor(); }
    else if (k === 'c') { clearDynamic(w); ui.refresh(); }
    else if (k === 'b') {
      const bomb = w.bodies.find((b) => b.kind === 'bomb' && !b.dead);
      if (bomb) detonate(w, bomb, sounds);
    }
  });
  function eraseUnderCursor() {
    // Erase the most recently placed dynamic body.
    for (let i = w.bodies.length - 1; i >= 0; i--) {
      if (!w.bodies[i].isStatic) { removeBody(w, w.bodies[i]); sounds.click(); return; }
    }
  }
  function toggleRun() {
    if (w.screen === 'title') { w.screen = 'play'; }
    w.running = !w.running;
    sounds.click();
    ui.refresh();
  }
  return { toggleRun, placeAt };
}
export function selectPart(w, id, ui, sounds) {
  w.selected = id;
  if (sounds) sounds.click();
  if (ui) ui.refresh();
}
export function selectChallenge(w, index, ui, sounds) {
  setChallenge(w, index);
  if (sounds) sounds.click();
  if (ui) ui.refresh();
}
