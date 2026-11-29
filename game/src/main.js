// TUMBLEYARD — boot, fixed-timestep game loop, screen switching, HUD wiring.
import { ARENA, PARTS, GRAVITY_MODES, CHALLENGES } from './config.js';
import { createWorld, stepWorld, setChallenge } from './world.js';
import { bindInput, selectPart, selectChallenge } from './input.js';
import { drawWorld, drawToolbarSelection } from './render.js';
import { createSounds } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = createWorld();
const sounds = createSounds();
const mouse = { x: 0, y: 0, inside: false };

const ui = {
  refresh() {
    document.querySelectorAll('#toolbar button[data-part]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.part === world.selected);
    });
    document.querySelectorAll('#challenges button[data-challenge]').forEach((btn) => {
      const i = Number(btn.dataset.challenge);
      btn.classList.toggle('active', i === world.challengeIndex);
      btn.classList.toggle('done', world.challengeDone[i]);
    });
    const runBtn = document.getElementById('runBtn');
    if (runBtn) runBtn.textContent = world.running ? '⏸ Pause' : '▶ Play';
    const gravBtn = document.getElementById('gravBtn');
    if (gravBtn) gravBtn.textContent = '🌍 ' + GRAVITY_MODES[world.gravityIndex].label;
    const scoreEl = document.getElementById('score');
    if (scoreEl) scoreEl.textContent = 'Skor ' + world.score;
    const ammoEl = document.getElementById('ammo');
    if (ammoEl) {
      ammoEl.textContent = world.challenge.id === 'tower'
        ? `🎱 ${world.ammoBalls} bola • 💣 ${world.ammoBombs} bom`
        : '';
    }
    const msgEl = document.getElementById('message');
    if (msgEl) msgEl.textContent = world.message || '';
  },
};

function buildToolbar() {
  const bar = document.getElementById('toolbar');
  bar.innerHTML = '';
  for (const p of PARTS) {
    const btn = document.createElement('button');
    btn.dataset.part = p.id;
    btn.title = `${p.name} (tombol ${p.key})`;
    btn.innerHTML = `<span class="icon" style="background:${p.color}"></span>${p.key}. ${p.name}`;
    btn.addEventListener('click', () => selectPart(world, p.id, ui, sounds));
    bar.appendChild(btn);
  }
  const erase = document.createElement('button');
  erase.textContent = '⌫ Eraser (X)';
  erase.addEventListener('click', () => {
    for (let i = world.bodies.length - 1; i >= 0; i--) {
      if (!world.bodies[i].isStatic) {
        world.bodies.splice(i, 1);
        sounds.click();
        break;
      }
    }
  });
  bar.appendChild(erase);
  const clear = document.createElement('button');
  clear.textContent = '🗑 Clear (C)';
  clear.addEventListener('click', () => {
    world.bodies = world.bodies.filter((b) => b.isStatic);
    world.particles = [];
    sounds.click();
  });
  bar.appendChild(clear);
}
function buildChallengePanel() {
  const panel = document.getElementById('challenges');
  panel.innerHTML = '<h2>Tantangan</h2>';
  CHALLENGES.forEach((c, i) => {
    const btn = document.createElement('button');
    btn.dataset.challenge = String(i);
    btn.innerHTML = `<b>${c.short}</b><span>${c.goal}</span>`;
    btn.addEventListener('click', () => selectChallenge(world, i, ui, sounds));
    panel.appendChild(btn);
  });
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = 'Selesaikan tantangan untuk membuka yang berikutnya. Bintang 1–3 + skor.';
  panel.appendChild(hint);
}
function buildTopButtons() {
  document.getElementById('runBtn').addEventListener('click', () => {
    if (world.screen === 'title') world.screen = 'play';
    world.running = !world.running;
    sounds.click();
    ui.refresh();
  });
  document.getElementById('gravBtn').addEventListener('click', () => {
    world.gravityIndex = (world.gravityIndex + 1) % GRAVITY_MODES.length;
    world.message = 'Gravitasi: ' + GRAVITY_MODES[world.gravityIndex].label;
    sounds.click();
    ui.refresh();
  });
  document.getElementById('resetBtn').addEventListener('click', () => {
    setChallenge(world, world.challengeIndex);
    world.running = false;
    sounds.click();
    ui.refresh();
  });
}

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - r.left) / r.width) * ARENA.w;
  mouse.y = ((e.clientY - r.top) / r.height) * ARENA.h;
  mouse.inside = true;
});
canvas.addEventListener('mouseleave', () => { mouse.inside = false; });

buildToolbar();
buildChallengePanel();
buildTopButtons();
bindInput(canvas, world, sounds, ui);
ui.refresh();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || 1);
  stageShot(shot, world, seed);
  ui.refresh();
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let n = 0;
  while (acc >= STEP && n < 5) {
    stepWorld(world, STEP, sounds);
    acc -= STEP;
    n++;
  }
  if (n === 5) acc = 0;
  ctx.clearRect(0, 0, ARENA.w, ARENA.h);
  drawWorld(ctx, world);
  drawToolbarSelection(ctx, world, mouse.inside ? mouse : null);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
