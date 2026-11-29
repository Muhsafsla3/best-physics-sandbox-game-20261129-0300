// TUMBLEYARD — physics: circles + rotated boxes, gravity, SAT collisions,
// iterative impulse solver with friction, balloon lift, bomb blast, plank break.
import { ARENA } from './config.js';

let nextId = 1;
export function makeBody(part, x, y, angle, extra) {
  const b = {
    id: nextId++, kind: part.id, shape: part.shape,
    x, y, vx: 0, vy: 0, angle: angle || 0, angVel: 0,
    w: part.w || 0, h: part.h || 0, r: part.r || 0,
    mass: part.mass, invMass: part.mass > 0 ? 1 / part.mass : 0,
    rest: part.rest, fric: part.fric, color: part.color, dark: part.dark,
    breaks: !!part.breaks, breakImpulse: part.breakImpulse || 0,
    lift: part.lift || 0, pops: !!part.pops, fuse: part.fuse || 0,
    fuseLeft: part.fuse || 0, isStatic: false, dead: false, star: false,
    inertia: 0, sleep: 0,
  };
  if (b.shape === 'circle') b.inertia = 0.5 * b.mass * b.r * b.r;
  else b.inertia = (b.mass * (b.w * b.w + b.h * b.h)) / 12;
  b.invInertia = b.inertia > 0 ? 1 / b.inertia : 0;
  if (extra) Object.assign(b, extra);
  return b;
}
export function makeStaticBox(x, y, w, h, color) {
  const b = {
    id: nextId++, kind: 'static', shape: 'box', x, y, vx: 0, vy: 0,
    angle: 0, angVel: 0, w, h, r: 0, mass: 0, invMass: 0, rest: 0.1, fric: 0.8,
    color: color || '#5b4632', dark: '#3e2f20', breaks: false, lift: 0,
    pops: false, fuse: 0, fuseLeft: 0, isStatic: true, dead: false, star: false,
    inertia: 0, invInertia: 0, sleep: 0,
  };
  return b;
}
export function bodyCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}
function projectBox(b, ax, ay) {
  const cs = bodyCorners(b);
  let mn = Infinity, mx = -Infinity;
  for (const p of cs) { const d = p.x * ax + p.y * ay; if (d < mn) mn = d; if (d > mx) mx = d; }
  return { mn, mx };
}
function circleBoxContact(c, b) {
  const cos = Math.cos(-b.angle), sin = Math.sin(-b.angle);
  const dx = c.x - b.x, dy = c.y - b.y;
  const lx = dx * cos - dy * sin, ly = dx * sin + dy * cos;
  const qx = Math.max(-b.w / 2, Math.min(b.w / 2, lx));
  const qy = Math.max(-b.h / 2, Math.min(b.h / 2, ly));
  const ddx = lx - qx, ddy = ly - qy;
  const d2 = ddx * ddx + ddy * ddy;
  if (d2 > c.r * c.r) return null;
  let nx, ny, pen;
  if (d2 > 0.0001) {
    const d = Math.sqrt(d2);
    const wx = ddx / d, wy = ddy / d;
    nx = wx * Math.cos(b.angle) - wy * Math.sin(b.angle);
    ny = wx * Math.sin(b.angle) + wy * Math.cos(b.angle);
    pen = c.r - d;
  } else {
    // Centre inside the box: push out along the smallest penetration axis.
    const px = b.w / 2 - Math.abs(lx), py = b.h / 2 - Math.abs(ly);
    if (px < py) { const s = lx >= 0 ? 1 : -1; nx = s * Math.cos(b.angle); ny = s * Math.sin(b.angle); pen = px + c.r; }
    else { const s = ly >= 0 ? 1 : -1; nx = -s * Math.sin(b.angle); ny = s * Math.cos(b.angle); pen = py + c.r; }
  }
  const px = c.x - nx * (c.r - pen * 0.5), py = c.y - ny * (c.r - pen * 0.5);
  return { nx, ny, pen, px, py };
}
function boxBoxContact(a, b) {
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    axes.push({ x: c, y: s }, { x: -s, y: c });
  }
  let best = null;
  for (const ax of axes) {
    const pa = projectBox(a, ax.x, ax.y), pb = projectBox(b, ax.x, ax.y);
    const overlap = Math.min(pa.mx, pb.mx) - Math.max(pa.mn, pb.mn);
    if (overlap <= 0) return null;
    if (!best || overlap < best.pen) best = { pen: overlap, nx: ax.x, ny: ax.y };
  }
  // Face the normal from a toward b.
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx * best.nx + dy * best.ny < 0) { best.nx = -best.nx; best.ny = -best.ny; }
  return { nx: best.nx, ny: best.ny, pen: best.pen, px: (a.x + b.x) / 2, py: (a.y + b.y) / 2 };
}
function applyImpulse(a, b, n, pen, px, py, events) {
  const rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y;
  const rvx = (b.vx + -b.angVel * rby) - (a.vx + -a.angVel * ray);
  const rvy = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vn = rvx * n.x + rvy * n.y;
  if (vn > 0) return;
  const e = Math.min(a.rest, b.rest);
  const raCn = rax * n.y - ray * n.x, rbCn = rbx * n.y - rby * n.x;
  const kn = a.invMass + b.invMass + a.invInertia * raCn * raCn + b.invInertia * rbCn * rbCn;
  if (kn <= 0) return;
  const jn = (-(1 + e) * vn) / kn;
  const ix = jn * n.x, iy = jn * n.y;
  a.vx -= ix * a.invMass; a.vy -= iy * a.invMass; a.angVel -= a.invInertia * (rax * iy - ray * ix);
  b.vx += ix * b.invMass; b.vy += iy * b.invMass; b.angVel += b.invInertia * (rbx * iy - rby * ix);
  // Friction.
  const tx = -n.y, ty = n.x;
  const rvx2 = (b.vx + -b.angVel * rby) - (a.vx + -a.angVel * ray);
  const rvy2 = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vt = rvx2 * tx + rvy2 * ty;
  const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
  const kt = a.invMass + b.invMass + a.invInertia * raCt * raCt + b.invInertia * rbCt * rbCt;
  if (kt > 0) {
    const mu = Math.sqrt(a.fric * b.fric);
    let jt = (-vt) / kt;
    jt = Math.max(-jn * mu, Math.min(jn * mu, jt));
    a.vx -= jt * tx * a.invMass; a.vy -= jt * ty * a.invMass; a.angVel -= a.invInertia * (rax * jt * ty - ray * jt * tx);
    b.vx += jt * tx * b.invMass; b.vy += jt * ty * b.invMass; b.angVel += b.invInertia * (rbx * jt * ty - rby * jt * tx);
  }
  // Positional correction.
  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0) {
    const corr = Math.max(pen - 0.5, 0) * 0.4 / totalInv;
    a.x -= n.x * corr * a.invMass; a.y -= n.y * corr * a.invMass;
    b.x += n.x * corr * b.invMass; b.y += n.y * corr * b.invMass;
  }
  const impact = Math.abs(vn);
  if (events && impact > 60) events.push({ type: 'hit', x: px, y: py, strength: impact });
  if (events && impact > 0) {
    for (const body of [a, b]) {
      if (body.breaks && impact * body.mass > body.breakImpulse) {
        events.push({ type: 'break', body });
      }
      if (body.pops && impact > 240) events.push({ type: 'pop', body });
    }
  }
}
export function collidePair(a, b, events) {
  if (a.dead || b.dead) return;
  if (a.isStatic && b.isStatic) return;
  if (a.shape === 'circle' && b.shape === 'circle') {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy, rsum = a.r + b.r;
    if (d2 >= rsum * rsum || d2 === 0) return;
    const d = Math.sqrt(d2);
    applyImpulse(a, b, { x: dx / d, y: dy / d }, rsum - d, (a.x + b.x) / 2, (a.y + b.y) / 2, events);
  } else if (a.shape === 'circle' && b.shape === 'box') {
    const c = circleBoxContact(a, b);
    if (c) applyImpulse(a, b, { x: c.nx, y: c.ny }, c.pen, c.px, c.py, events);
  } else if (a.shape === 'box' && b.shape === 'circle') {
    const c = circleBoxContact(b, a);
    if (c) applyImpulse(a, b, { x: -c.nx, y: -c.ny }, c.pen, c.px, c.py, events);
  } else {
    const c = boxBoxContact(a, b);
    if (c) applyImpulse(a, b, { x: c.nx, y: c.ny }, c.pen, c.px, c.py, events);
  }
}
export function stepPhysics(bodies, dt, gravity, events) {
  for (const b of bodies) {
    if (b.dead || b.isStatic) continue;
    b.vy += gravity * dt;
    if (b.lift > 0) b.vy -= b.lift * dt;
    b.vy *= 0.999; b.vx *= 0.999; b.angVel *= 0.99;
    b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.angVel * dt;
    // Arena walls and floor.
    const rad = b.shape === 'circle' ? b.r : Math.max(b.w, b.h) / 2;
    if (b.x < ARENA.wall + rad * 0.4) { b.x = ARENA.wall + rad * 0.4; if (b.vx < 0) b.vx = -b.vx * b.rest; }
    if (b.x > ARENA.w - ARENA.wall - rad * 0.4) { b.x = ARENA.w - ARENA.wall - rad * 0.4; if (b.vx > 0) b.vx = -b.vx * b.rest; }
    if (b.y > ARENA.h + 200) b.dead = true;
  }
  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        collidePair(bodies[i], bodies[j], iter === 0 ? events : null);
      }
    }
  }
}
export function explodeBomb(bodies, bomb, events) {
  const R = 260, POWER = 1500;
  for (const b of bodies) {
    if (b.dead || b.isStatic || b === bomb) continue;
    const dx = b.x - bomb.x, dy = b.y - bomb.y;
    const d = Math.max(30, Math.sqrt(dx * dx + dy * dy));
    if (d > R) continue;
    const f = POWER * (1 - d / R) * b.invMass;
    b.vx += (dx / d) * f; b.vy += (dy / d) * f - 200 * b.invMass;
    b.angVel += (Math.random() - 0.5) * 8;
  }
  if (events) events.push({ type: 'boom', x: bomb.x, y: bomb.y });
}
