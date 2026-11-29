// TUMBLEYARD — world state: bodies, spawn/remove, challenges, score, particles.
import { ARENA, GAP, HIGH_PLATFORM, CHALLENGES, PARTS } from './config.js';
import { makeBody, makeStaticBox, stepPhysics, explodeBomb } from './physics.js';
import { mulberry32, BALLOON_COLORS, pickColor } from './random.js';

export function createWorld() {
  const w = {
    bodies: [], particles: [], debris: [],
    running: false, screen: 'title', gravityIndex: 0,
    selected: 'plank', ghostAngle: 0, score: 0,
    challengeIndex: 0, challengeHold: 0, challengeDone: [false, false, false],
    challengeComplete: null, completeStars: 0, banner: null,
    ammoBalls: 6, ammoBombs: 2, shake: 0, time: 0, rng: mulberry32(1),
    message: '', challenge: CHALLENGES[0],
  };
  buildArena(w);
  return w;
}
export function buildArena(w) {
  w.bodies = [];
  // Ground left and right of the gap, plus side walls as static boxes.
  w.bodies.push(makeStaticBox(GAP.x0 / 2, ARENA.groundY + 40, GAP.x0, 80, '#5b4632'));
  w.bodies.push(makeStaticBox((GAP.x1 + ARENA.w) / 2, ARENA.groundY + 40, ARENA.w - GAP.x1, 80, '#5b4632'));
  w.bodies.push(makeStaticBox(ARENA.wall / 2, ARENA.h / 2, ARENA.wall, ARENA.h, '#4a3826'));
  w.bodies.push(makeStaticBox(ARENA.w - ARENA.wall / 2, ARENA.h / 2, ARENA.wall, ARENA.h, '#4a3826'));
  w.bodies.push(makeStaticBox(HIGH_PLATFORM.x + HIGH_PLATFORM.w / 2, HIGH_PLATFORM.y + HIGH_PLATFORM.h / 2, HIGH_PLATFORM.w, HIGH_PLATFORM.h, '#6b5a2a'));
  w.staticCount = w.bodies.length;
}
export function partById(id) { return PARTS.find((p) => p.id === id); }
export function spawnPart(w, id, x, y, angle) {
  const part = partById(id);
  if (!part) return null;
  const extra = {};
  if (id === 'balloon') extra.color = pickColor(w.rng, BALLOON_COLORS);
  const b = makeBody(part, x, y, angle || 0, extra);
  w.bodies.push(b);
  return b;
}
export function removeBody(w, b) {
  b.dead = true;
  w.bodies = w.bodies.filter((o) => o !== b);
}
export function clearDynamic(w) {
  w.bodies = w.bodies.filter((b) => b.isStatic);
  w.particles = []; w.debris = [];
  w.challengeHold = 0; w.challengeComplete = null; w.banner = null;
  w.ammoBalls = 6; w.ammoBombs = 2;
}
export function bodyAt(w, x, y) {
  for (let i = w.bodies.length - 1; i >= 0; i--) {
    const b = w.bodies[i];
    if (b.isStatic) continue;
    if (b.shape === 'circle') {
      const dx = x - b.x, dy = y - b.y;
      if (dx * dx + dy * dy <= b.r * b.r) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const lx = (x - b.x) * c - (y - b.y) * s, ly = (x - b.x) * s + (y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return b;
    }
  }
  return null;
}
export function addDust(w, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    w.particles.push({
      x, y, vx: (w.rng() - 0.5) * 260, vy: -w.rng() * 180 - 20,
      life: 0.5 + w.rng() * 0.5, max: 1, size: 2 + w.rng() * 4,
      color: color || '#c9b18a',
    });
  }
}
export function addSparks(w, x, y, n, color) {
  for (let i = 0; i < n; i++) {
    const a = w.rng() * Math.PI * 2, sp = 100 + w.rng() * 420;
    w.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
      life: 0.4 + w.rng() * 0.5, max: 0.9, size: 2 + w.rng() * 3,
      color: color || '#ffb347',
    });
  }
}
export function handleEvents(w, events, sounds) {
  const seen = new Set();
  for (const ev of events) {
    if (ev.type === 'hit') {
      addDust(w, ev.x, ev.y, ev.strength > 300 ? 6 : 2);
      if (ev.strength > 320) { w.shake = Math.min(10, ev.strength / 60); sounds.thud(ev.strength); }
    } else if (ev.type === 'break' && !seen.has(ev.body.id)) {
      seen.add(ev.body.id);
      addDust(w, ev.body.x, ev.body.y, 14, '#b07a3e');
      w.debris.push({ x: ev.body.x, y: ev.body.y, angle: ev.body.angle, w: ev.body.w, h: ev.body.h, life: 1 });
      removeBody(w, ev.body);
      sounds.crack();
      w.shake = Math.max(w.shake, 4);
    } else if (ev.type === 'pop' && !seen.has(ev.body.id)) {
      seen.add(ev.body.id);
      addSparks(w, ev.body.x, ev.body.y, 12, ev.body.color);
      removeBody(w, ev.body);
      sounds.pop();
    } else if (ev.type === 'boom') {
      addSparks(w, ev.x, ev.y, 40, '#ff8c1a');
      addDust(w, ev.x, ev.y, 20, '#6b6b6b');
      w.shake = 14;
      sounds.boom();
    }
  }
}
export function detonate(w, bomb, sounds) {
  if (!bomb || bomb.dead || bomb.kind !== 'bomb') return;
  explodeBomb(w.bodies, bomb, []);
  addSparks(w, bomb.x, bomb.y, 40, '#ff8c1a');
  addDust(w, bomb.x, bomb.y, 20, '#6b6b6b');
  w.shake = 14;
  sounds.boom();
  removeBody(w, bomb);
}
export function setChallenge(w, index) {
  w.challengeIndex = index;
  w.challenge = CHALLENGES[index];
  w.challengeHold = 0; w.challengeComplete = null; w.banner = null;
  w.ammoBalls = 6; w.ammoBombs = 2;
  clearDynamic(w);
  if (w.challenge.id === 'tower') buildTower(w);
  if (w.challenge.id === 'ferry') buildFerry(w);
  if (w.challenge.id === 'bridge') w.message = 'Bangun jembatan di atas jurang, lalu tahan 3 peti.';
  if (w.challenge.id === 'tower') w.message = 'Lempar bola / ledakkan bom ke menara. Peti bintang harus jatuh.';
  if (w.challenge.id === 'ferry') w.message = 'Bawa peti kargo ke platform tinggi dengan balon.';
}
function buildTower(w) {
  // A stack of cans (crates) with a star crate on top, centre-right.
  const cx = 820;
  for (let row = 0; row < 4; row++) {
    const n = row === 0 ? 3 : row === 1 ? 3 : row === 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 56;
      const y = ARENA.groundY - 26 - row * 54;
      const b = spawnPart(w, 'crate', x, y, 0);
      if (b) b.color = row % 2 ? '#c96a3d' : '#c98f3d';
    }
  }
  const star = spawnPart(w, 'crate', cx, ARENA.groundY - 26 - 4 * 54, 0);
  if (star) { star.star = true; star.color = '#ffd23f'; }
}
function buildFerry(w) {
  const cargo = spawnPart(w, 'crate', 300, ARENA.groundY - 26, 0);
  if (cargo) cargo.color = '#4d9de0';
  spawnPart(w, 'balloon', 300, ARENA.groundY - 100, 0);
}
export function challengeCheck(w, dt, sounds) {
  if (!w.running || w.challengeComplete) return;
  const c = w.challenge;
  if (c.id === 'bridge') {
    const crates = w.bodies.filter((b) => !b.isStatic && b.kind === 'crate' && !b.dead);
    const onBridge = crates.filter((b) => b.x > GAP.x0 - 40 && b.x < GAP.x1 + 40 && b.y < ARENA.groundY - 10);
    const fallen = crates.some((b) => b.y > ARENA.groundY + 60);
    if (onBridge.length >= 3 && !fallen) {
      w.challengeHold += dt;
      if (w.challengeHold >= c.holdSeconds) completeChallenge(w, sounds, 3);
    } else w.challengeHold = 0;
  } else if (c.id === 'tower') {
    const star = w.bodies.find((b) => b.star);
    if (!star || star.y > ARENA.groundY - 60) {
      completeChallenge(w, sounds, w.ammoBombs > 0 ? 3 : 2);
    }
  } else if (c.id === 'ferry') {
    const cargo = w.bodies.find((b) => !b.isStatic && b.kind === 'crate' && b.color === '#4d9de0');
    if (cargo && cargo.x > HIGH_PLATFORM.x - 10 && cargo.x < HIGH_PLATFORM.x + HIGH_PLATFORM.w + 10
      && cargo.y < HIGH_PLATFORM.y + 30 && Math.abs(cargo.vy) < 60) {
      w.challengeHold += dt;
      if (w.challengeHold >= c.holdSeconds) completeChallenge(w, sounds, 3);
    } else w.challengeHold = 0;
  }
}
function completeChallenge(w, sounds, stars) {
  w.challengeComplete = w.challenge.id;
  w.completeStars = stars;
  w.challengeDone[w.challengeIndex] = true;
  const gained = 100 * stars + 50;
  w.score += gained;
  w.banner = { text: 'CHALLENGE COMPLETE', sub: `${w.challenge.name}  •  ${'★'.repeat(stars)}  •  +${gained} pts`, life: 4 };
  sounds.fanfare();
  if (w.challengeIndex < CHALLENGES.length - 1) {
    w.message = `Tantangan ${w.challengeIndex + 2} terbuka! Klik panel kiri untuk lanjut.`;
  }
}
export function stepWorld(w, dt, sounds) {
  w.time += dt;
  const events = [];
  const g = [1500, 600, 0][w.gravityIndex];
  if (w.running) {
    // Bomb fuses tick only while the simulation runs.
    for (const b of [...w.bodies]) {
      if (b.kind === 'bomb' && !b.dead) {
        b.fuseLeft -= dt;
        if (b.fuseLeft <= 0) detonate(w, b, sounds);
      }
    }
    stepPhysics(w.bodies, dt, g, events);
    handleEvents(w, events, sounds);
    challengeCheck(w, dt, sounds);
  }
  for (const p of w.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; }
  w.particles = w.particles.filter((p) => p.life > 0);
  for (const d of w.debris) d.life -= dt;
  w.debris = w.debris.filter((d) => d.life > 0);
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);
  if (w.banner) { w.banner.life -= dt; if (w.banner.life <= 0) w.banner = null; }
}
