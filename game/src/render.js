// TUMBLEYARD — rendering: sunset junkyard, textured materials, particles,
// screen shake, HUD on canvas, title screen and challenge banner.
import { ARENA, GAP, HIGH_PLATFORM, PARTS } from './config.js';

export function drawWorld(ctx, w) {
  ctx.save();
  if (w.shake > 0.5) ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  drawSky(ctx, w);
  drawCrane(ctx);
  drawGround(ctx, w);
  drawHighPlatform(ctx);
  drawJunkPiles(ctx);
  for (const b of w.bodies) drawBody(ctx, b, w.time);
  for (const d of w.debris) drawDebris(ctx, d);
  for (const p of w.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, w);
  ctx.restore();
  if (w.screen === 'title') drawTitle(ctx, w);
  if (w.banner) drawBanner(ctx, w);
}
function drawSky(ctx, w) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.h);
  g.addColorStop(0, '#3b2a63'); g.addColorStop(0.45, '#c65d7b'); g.addColorStop(0.75, '#f2a541'); g.addColorStop(1, '#ffd98a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  // Low sun.
  const sg = ctx.createRadialGradient(980, 420, 10, 980, 420, 190);
  sg.addColorStop(0, 'rgba(255,236,170,0.95)'); sg.addColorStop(0.4, 'rgba(255,190,90,0.55)'); sg.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = sg; ctx.fillRect(760, 200, 440, 440);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(980, 420, 58, 0, Math.PI * 2); ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,220,190,0.35)';
  for (const [x, y, s] of [[180, 120, 1], [520, 80, 0.7], [820, 150, 0.85]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 90 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
}
function drawCrane(ctx) {
  ctx.strokeStyle = 'rgba(40,24,48,0.85)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(150, 720); ctx.lineTo(150, 260); ctx.lineTo(430, 180); ctx.moveTo(150, 260); ctx.lineTo(60, 300); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(150, 260); ctx.lineTo(300, 180); ctx.moveTo(220, 220); ctx.lineTo(300, 300); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(430, 180); ctx.lineTo(430, 300); ctx.stroke();
  ctx.fillStyle = 'rgba(40,24,48,0.85)'; ctx.fillRect(414, 300, 32, 26);
  ctx.strokeStyle = 'rgba(40,24,48,0.6)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(1120, 720); ctx.lineTo(1120, 420); ctx.lineTo(1240, 380); ctx.stroke();
}
function drawGround(ctx, w) {
  ctx.fillStyle = '#5b4632';
  ctx.fillRect(0, ARENA.groundY, GAP.x0, ARENA.h - ARENA.groundY);
  ctx.fillRect(GAP.x1, ARENA.groundY, ARENA.w - GAP.x1, ARENA.h - ARENA.groundY);
  ctx.fillStyle = '#6d563e';
  ctx.fillRect(0, ARENA.groundY, GAP.x0, 10);
  ctx.fillRect(GAP.x1, ARENA.groundY, ARENA.w - GAP.x1, 10);
  // Rocky speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 60; i++) {
    const x = (i * 173) % ARENA.w, y = ARENA.groundY + 18 + ((i * 37) % 55);
    if (x > GAP.x0 - 10 && x < GAP.x1 + 10) continue;
    ctx.fillRect(x, y, 5, 3);
  }
  // The gap: dark pit with warning stripes on both lips.
  ctx.fillStyle = '#1c1226'; ctx.fillRect(GAP.x0, ARENA.groundY, GAP.x1 - GAP.x0, ARENA.h - ARENA.groundY);
  drawHazard(ctx, GAP.x0 - 26, ARENA.groundY - 8, 26, 8);
  drawHazard(ctx, GAP.x1, ARENA.groundY - 8, 26, 8);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('JURANG', (GAP.x0 + GAP.x1) / 2, ARENA.groundY + 44);
}
function drawHazard(ctx, x, y, w, h) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = -h; i < w + h; i += 10) {
    ctx.fillStyle = (i / 10) % 2 === 0 ? '#ffd23f' : '#222';
    ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + 5, y); ctx.lineTo(x + i + 10, y); ctx.lineTo(x + i + 5, y + h); ctx.fill();
  }
  ctx.restore();
}
function drawHighPlatform(ctx) {
  ctx.fillStyle = '#6b5a2a'; ctx.fillRect(HIGH_PLATFORM.x, HIGH_PLATFORM.y, HIGH_PLATFORM.w, HIGH_PLATFORM.h);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('PLATFORM', HIGH_PLATFORM.x + HIGH_PLATFORM.w / 2, HIGH_PLATFORM.y - 8);
}
function drawJunkPiles(ctx) {
  // Decorative junk heaps at both edges.
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath(); ctx.moveTo(24, 720); ctx.lineTo(90, 640); ctx.lineTo(170, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d8a99'; ctx.fillRect(60, 660, 46, 14);
  ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.arc(120, 668, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath(); ctx.moveTo(1180, 720); ctx.lineTo(1220, 655); ctx.lineTo(1256, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98f3d'; ctx.fillRect(1196, 676, 34, 30);
}
export function drawBody(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  if (b.shape === 'circle') drawCircleBody(ctx, b, time);
  else drawBoxBody(ctx, b);
  ctx.restore();
}
function drawCircleBody(ctx, b, time) {
  ctx.fillStyle = b.color;
  ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'transparent';
  if (b.kind === 'ball') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(-b.r * 0.35, -b.r * 0.4, b.r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = b.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, b.r * 0.55, 0.3, Math.PI * 1.2); ctx.stroke();
  } else if (b.kind === 'wheel') {
    ctx.fillStyle = b.dark; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9c9c9'; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9c9c9'; ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * b.r * 0.85, Math.sin(a) * b.r * 0.85); ctx.stroke();
    }
  } else if (b.kind === 'balloon') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-b.r * 0.3, -b.r * 0.4, b.r * 0.22, b.r * 0.32, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = b.dark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, b.r); ctx.quadraticCurveTo(6, b.r + 14, 0, b.r + 22); ctx.stroke();
  } else if (b.kind === 'bomb') {
    ctx.fillStyle = '#3a3d46'; ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.35, b.r * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a8f9c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -b.r); ctx.quadraticCurveTo(8, -b.r - 10, 16, -b.r - 8); ctx.stroke();
    const flick = 3 + Math.sin(time * 18) * 2;
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(16, -b.r - 8, flick, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a1f'; ctx.beginPath(); ctx.arc(16, -b.r - 8, flick * 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.stroke();
}
function drawBoxBody(ctx, b) {
  ctx.fillStyle = b.color;
  ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = b.dark; ctx.lineWidth = 2;
  ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
  if (b.kind === 'plank') {
    ctx.strokeStyle = 'rgba(90,50,10,0.6)'; ctx.lineWidth = 1.5;
    for (const off of [-4, 1, 5]) {
      ctx.beginPath(); ctx.moveTo(-b.w / 2 + 6, off); ctx.lineTo(b.w / 2 - 6, off + 2); ctx.stroke();
    }
    ctx.fillStyle = b.dark;
    ctx.beginPath(); ctx.arc(-b.w / 2 + 8, 0, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(b.w / 2 - 8, 0, 2, 0, Math.PI * 2); ctx.fill();
  } else if (b.kind === 'beam') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, 4);
    ctx.fillStyle = b.dark;
    for (const x of [-b.w / 2 + 10, 0, b.w / 2 - 10]) {
      ctx.beginPath(); ctx.arc(x, 0, 3, 0, Math.PI * 2); ctx.fill();
    }
    drawHazard(ctx, -b.w / 2, -b.h / 2, 18, b.h);
    drawHazard(ctx, b.w / 2 - 18, -b.h / 2, 18, b.h);
  } else if (b.kind === 'crate') {
    ctx.strokeStyle = b.dark; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-b.w / 2, -b.h / 2); ctx.lineTo(b.w / 2, b.h / 2); ctx.moveTo(b.w / 2, -b.h / 2); ctx.lineTo(-b.w / 2, b.h / 2); ctx.stroke();
    ctx.strokeStyle = b.dark; ctx.lineWidth = 2;
    ctx.strokeRect(-b.w / 2 + 5, -b.h / 2 + 5, b.w - 10, b.h - 10);
    if (b.star) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    }
  }
}
function drawDebris(ctx, d) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, d.life);
  ctx.translate(d.x, d.y); ctx.rotate(d.angle);
  ctx.fillStyle = '#b07a3e'; ctx.fillRect(-d.w / 4, -d.h / 2, d.w / 2, d.h);
  ctx.restore();
}
function drawHud(ctx, w) {
  // Ghost preview of the selected part at the mouse is drawn by main.js; here: status line.
  ctx.fillStyle = 'rgba(20,12,30,0.55)';
  ctx.fillRect(0, ARENA.h - 26, ARENA.w, 26);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const grav = ['Bumi 1x', 'Bulan 0.4x', 'Nol-G'][w.gravityIndex];
  ctx.fillText(`Skor ${w.score}  •  Gravitasi ${grav}  •  ${w.running ? 'SIMULASI JALAN' : 'PAUSED — bangun dulu'}  •  ${w.message || ''}`, 12, ARENA.h - 13);
  ctx.textAlign = 'right';
  ctx.fillText(`Tantangan: ${w.challenge.name}${w.challengeDone[w.challengeIndex] ? ' ✓' : ''}`, ARENA.w - 12, ARENA.h - 13);
}
function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(24,10,40,0.45)'; ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 92px sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillText('TUMBLEYARD', ARENA.w / 2, 300);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#fff';
  ctx.font = 'italic bold 34px sans-serif';
  ctx.fillText('Build it. Break it.', ARENA.w / 2, 360);
  ctx.font = '18px sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Sandbox fisika di halaman rongsokan — 7 suku cadang, 3 tantangan, tanpa batas.', ARENA.w / 2, 410);
  ctx.fillStyle = '#e5484d';
  roundRect(ctx, ARENA.w / 2 - 130, 450, 260, 56, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText('▶  Start Building', ARENA.w / 2, 479);
  ctx.textBaseline = 'alphabetic';
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Klik di mana saja untuk mulai  •  1–7 pilih suku cadang  •  Spasi jalan / jeda', ARENA.w / 2, 550);
}
function drawBanner(ctx, w) {
  const b = w.banner;
  ctx.save();
  ctx.globalAlpha = Math.min(1, b.life);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,12,30,0.7)'; ctx.fillRect(0, 250, ARENA.w, 130);
  ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 54px sans-serif';
  ctx.fillText(b.text, ARENA.w / 2, 310);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText(b.sub, ARENA.w / 2, 352);
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function drawToolbarSelection(ctx, w, mouse) {
  if (!mouse || w.screen === 'title' || w.running) return;
  const part = PARTS.find((p) => p.id === w.selected);
  if (!part) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(mouse.x, mouse.y); ctx.rotate(w.ghostAngle);
  ctx.fillStyle = part.color;
  if (part.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, part.r, 0, Math.PI * 2); ctx.fill(); }
  else ctx.fillRect(-part.w / 2, -part.h / 2, part.w, part.h);
  ctx.restore();
}
