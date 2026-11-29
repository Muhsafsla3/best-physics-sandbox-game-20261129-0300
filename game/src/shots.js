// TUMBLEYARD — deterministic screenshot scenes, driven by ?shot=start|play|end&seed=1.
import { ARENA, GAP } from './config.js';
import { spawnPart, clearDynamic, buildArena } from './world.js';
import { stepPhysics, explodeBomb } from './physics.js';
import { mulberry32 } from './random.js';

export function stageShot(name, w, seed) {
  w.rng = mulberry32(seed || 1);
  clearDynamic(w);
  buildArena(w);
  w.screen = 'play';
  w.running = false;
  w.challengeHold = 0; w.challengeComplete = null; w.banner = null;
  w.score = 0;
  if (name === 'start') {
    w.screen = 'title';
    // A few decorative parts lying on the ground, seen behind the title.
    spawnPart(w, 'crate', 300, ARENA.groundY - 26, 0.1);
    spawnPart(w, 'ball', 420, ARENA.groundY - 22, 0);
    spawnPart(w, 'plank', 900, ARENA.groundY - 8, 0.05);
    spawnPart(w, 'wheel', 1000, ARENA.groundY - 26, 0);
    return;
  }
  if (name === 'play') {
    // A cart with wheels + a tower mid-collapse: step the sim briefly from seed 1,
    // then freeze so the screenshot catches the collapse mid-air, not settled.
    buildCart(w);
    buildCollapseTower(w);
    stepScene(w, 0.45);
    w.running = false;
    return;
  }
  if (name === 'end') {
    // Plank-and-beam bridge across the gap holding 3 crates + banner.
    buildBridge(w);
    stepScene(w, 0.25);
    w.running = false;
    w.banner = { text: 'CHALLENGE COMPLETE', sub: 'Bridge the Gap  •  ★★★  •  +350 pts', life: 99 };
    w.score = 350;
    w.challengeDone[0] = true;
    return;
  }
  w.screen = 'title';
}
function buildCart(w) {
  // Cart resting on the ground, balloon lifting its crate.
  spawnPart(w, 'plank', 430, 660, 0);
  spawnPart(w, 'wheel', 380, 694, 0);
  spawnPart(w, 'wheel', 480, 694, 0);
  spawnPart(w, 'crate', 430, 626, 0.1);
  spawnPart(w, 'balloon', 430, 540, 0);
  spawnPart(w, 'ball', 560, 640, 0);
  spawnPart(w, 'ball', 300, 500, 0);
}
function buildCollapseTower(w) {
  const cx = 850;
  for (let row = 0; row < 4; row++) {
    const n = row === 0 ? 3 : row === 1 ? 2 : row === 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 56 + (row === 2 ? 20 : 0) + (row === 3 ? 34 : 0);
      const b = spawnPart(w, 'crate', x, ARENA.groundY - 26 - row * 54, row === 3 ? 0.4 : 0);
      if (b && row === 3) { b.star = true; b.color = '#ffd23f'; }
    }
  }
  const ball = spawnPart(w, 'ball', 640, 480, 0);
  if (ball) { ball.vx = 320; ball.vy = -80; }
  const bomb = spawnPart(w, 'bomb', 720, 380, 0);
  if (bomb) { bomb.vx = 200; bomb.vy = 40; bomb.fuseLeft = 2.2; }
  const ball2 = spawnPart(w, 'ball', 950, 350, 0);
  if (ball2) { ball2.vx = -180; ball2.vy = 60; }
}
function buildBridge(w) {
  // The gap is 220 wide and one beam is only 120: two beams end to end, touching
  // at x=650 but never overlapping, each end resting 10 px on a lip; planks on top,
  // three crates on top of that. Placed at exact resting heights, settled 0.25 s.
  for (const x of [590, 710]) {
    spawnPart(w, 'beam', x, ARENA.groundY - 9, 0);
    spawnPart(w, 'plank', x, ARENA.groundY - 26, 0);
  }
  spawnPart(w, 'crate', 590, ARENA.groundY - 60, 0);
  spawnPart(w, 'crate', 650, ARENA.groundY - 60, 0.03);
  spawnPart(w, 'crate', 710, ARENA.groundY - 60, -0.03);
}
function stepScene(w, seconds) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    const events = [];
    const g = [1500, 600, 0][w.gravityIndex];
    for (const b of [...w.bodies]) {
      if (b.kind === 'bomb' && !b.dead) {
        b.fuseLeft -= dt;
        if (b.fuseLeft <= 0) {
          explodeBomb(w.bodies, b, []);
          w.bodies = w.bodies.filter((o) => o !== b);
          for (let k = 0; k < 24; k++) {
            const a = w.rng() * Math.PI * 2, sp = 100 + w.rng() * 380;
            w.particles.push({ x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.7, max: 0.9, size: 3, color: '#ffb347' });
          }
        }
      }
    }
    stepPhysics(w.bodies, dt, g, events);
    for (const ev of events) {
      if (ev.type === 'hit' && ev.strength > 300) {
        for (let k = 0; k < 4; k++) {
          w.particles.push({ x: ev.x, y: ev.y, vx: (w.rng() - 0.5) * 200, vy: -w.rng() * 150, life: 0.6, max: 1, size: 3, color: '#c9b18a' });
        }
      }
      if (ev.type === 'break') {
        w.bodies = w.bodies.filter((o) => o !== ev.body);
        for (let k = 0; k < 8; k++) {
          w.particles.push({ x: ev.body.x, y: ev.body.y, vx: (w.rng() - 0.5) * 260, vy: -w.rng() * 180, life: 0.7, max: 1, size: 3, color: '#b07a3e' });
        }
      }
    }
    w.bodies = w.bodies.filter((b) => !b.dead);
    for (const p of w.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
    w.particles = w.particles.filter((p) => p.life > 0);
  }
}
