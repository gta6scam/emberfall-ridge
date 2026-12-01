// render2d-side.js — canvas SIDE-VIEW renderer (variant 2D B). Same world,
// same state, projected onto the ridge profile: the player runs along a
// volcanic ridge, lava pools in the dips, wraiths drift above the slope.
import { TILE, WORLD_PX_W, T_TREE, T_SHARD, T_STONE, T_BUSH, ashParticle } from './world.js';
import { daylight, phaseOf } from './state.js';

export function render2dSide(ctx, state, W, H) {
  const { world, player, tick } = state;
  const dl = daylight(state.timeOfDay);
  const p = phaseOf(state.timeOfDay);

  // Sky.
  const top = p === 'night' ? '#120a18' : p === 'dusk' ? '#8a2f1d' : p === 'dawn' ? '#7a3b2e' : '#c96a2e';
  const bot = p === 'night' ? '#050308' : p === 'dusk' ? '#1c1016' : p === 'dawn' ? '#2b1a24' : '#3a1f16';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Sun / ember moon.
  const sunX = 1060, sunY = p === 'night' ? 110 : 120;
  ctx.fillStyle = p === 'night' ? '#e8d8ff' : '#ffd23c';
  ctx.beginPath(); ctx.arc(sunX, sunY, p === 'night' ? 26 : 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p === 'night' ? 'rgba(232,216,255,0.25)' : 'rgba(255,210,60,0.25)';
  ctx.beginPath(); ctx.arc(sunX, sunY, p === 'night' ? 44 : 62, 0, Math.PI * 2); ctx.fill();

  // Camera: follow player x, keep ridge mid-frame.
  const camX = Math.max(0, Math.min(WORLD_PX_W - W, player.x - W / 2));
  const groundAt = (x) => world.ridge[Math.max(0, Math.min(WORLD_PX_W, Math.floor(x)))];
  const yOff = groundAt(player.x) - 510;

  ctx.save();
  ctx.translate(-camX, -yOff);

  // Distant volcano silhouette + crater glow + smoke (fills the sky).
  const vx = camX + 180, vBase = groundAt(camX + 180) + 30;
  ctx.fillStyle = '#241009';
  ctx.beginPath();
  ctx.moveTo(vx - 40, vBase);
  ctx.lineTo(vx + 200, vBase - 300);
  ctx.lineTo(vx + 260, vBase - 300);
  ctx.lineTo(vx + 500, vBase);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,110,25,0.9)';
  ctx.beginPath();
  ctx.ellipse(vx + 230, vBase - 298, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,100,90,0.35)';
  for (let i = 0; i < 5; i++) {
    const sy = vBase - 330 - i * 26 - ((tick + i * 40) % 120) * 0.4;
    ctx.beginPath();
    ctx.arc(vx + 230 + Math.sin((tick + i * 50) * 0.02) * 14 + i * 8, sy, 16 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ridge silhouette + ground fill.
  ctx.beginPath();
  ctx.moveTo(camX - 10, groundAt(camX - 10));
  for (let x = camX - 10; x <= camX + W + 10; x += 8) ctx.lineTo(x, groundAt(x));
  ctx.lineTo(camX + W + 10, H + yOff + 40);
  ctx.lineTo(camX - 10, H + yOff + 40);
  ctx.closePath();
  ctx.fillStyle = '#4a3226';
  ctx.fill();
  ctx.strokeStyle = '#2e1d14';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Lava pools in the dips (deterministic dips of the ridge function).
  for (let x = 120; x < WORLD_PX_W; x += 260) {
    const gy = groundAt(x);
    const dip = groundAt(x + 40) > gy + 8;
    if (!dip) continue;
    const pulse = 0.7 + Math.sin(tick * 0.1 + x) * 0.3;
    ctx.fillStyle = `rgba(255,${Math.floor(100 * pulse)},20,0.9)`;
    ctx.beginPath();
    ctx.ellipse(x + 30, gy + 6, 46, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.ellipse(x + 30, gy + 4, 26, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nodes along the ridge.
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    const x = n.tx * TILE + 16;
    const gy = groundAt(x);
    if (x < camX - 60 || x > camX + W + 60) continue;
    if (n.kind === T_TREE) {
      ctx.fillStyle = '#4a2410';
      ctx.fillRect(x - 3, gy - 34, 6, 34);
      ctx.fillStyle = '#ff7a1e';
      ctx.beginPath(); ctx.moveTo(x, gy - 78); ctx.lineTo(x - 16, gy - 30); ctx.lineTo(x + 16, gy - 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.moveTo(x, gy - 96); ctx.lineTo(x - 10, gy - 58); ctx.lineTo(x + 10, gy - 58); ctx.closePath(); ctx.fill();
    } else if (n.kind === T_SHARD) {
      ctx.fillStyle = '#8a5cff';
      ctx.beginPath(); ctx.moveTo(x, gy - 26); ctx.lineTo(x + 9, gy); ctx.lineTo(x - 9, gy); ctx.closePath(); ctx.fill();
    } else if (n.kind === T_STONE) {
      ctx.fillStyle = '#9a9a9a';
      ctx.beginPath(); ctx.arc(x, gy - 8, 11, 0, Math.PI * 2); ctx.fill();
    } else if (n.kind === T_BUSH) {
      ctx.fillStyle = '#5a7a2e';
      ctx.beginPath(); ctx.arc(x, gy - 8, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath(); ctx.arc(x - 4, gy - 10, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 5, gy - 6, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Buildings on the ridge.
  for (const b of state.buildings) {
    const gy = groundAt(b.x);
    if (b.kind === 'furnace') {
      ctx.fillStyle = '#3d3d3d';
      ctx.fillRect(b.x - 22, gy - 36, 44, 36);
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(b.x - 26, gy - 42, 52, 8);
      ctx.fillStyle = 'rgba(255,140,30,0.95)';
      ctx.fillRect(b.x - 10, gy - 24, 20, 16);
    } else {
      const h = 30 * b.buildProg;
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(b.x - 20, gy - h, 40, h);
    }
  }

  // Wraiths drifting above the ridge.
  for (const w of state.wraiths) {
    const wy = groundAt(w.x) - 90 + Math.sin((tick + w.x) * 0.08) * 8;
    ctx.fillStyle = w.hitFlash > 0 ? '#ffffff' : '#cfc4e8';
    ctx.beginPath();
    ctx.moveTo(w.x, wy - 20);
    ctx.quadraticCurveTo(w.x + 14, wy - 14, w.x + 12, wy + 2);
    ctx.quadraticCurveTo(w.x + 6, wy + 10, w.x, wy + 4);
    ctx.quadraticCurveTo(w.x - 6, wy + 10, w.x - 12, wy + 2);
    ctx.quadraticCurveTo(w.x - 14, wy - 14, w.x, wy - 20);
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(w.x - 4, wy - 8, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w.x + 4, wy - 8, 1.6, 0, Math.PI * 2); ctx.fill();
  }

  // Player standing on the ridge.
  const py = groundAt(player.x);
  const bob = player.moving ? Math.sin(tick * 0.35) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(player.x, py, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (player.hurtFlash > 0 && (tick % 6) < 3) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.moveTo(player.x, py - 44 + bob);
  ctx.quadraticCurveTo(player.x + 11, py - 40 + bob, player.x + 10, py - 24);
  ctx.lineTo(player.x - 10, py - 24);
  ctx.quadraticCurveTo(player.x - 11, py - 40 + bob, player.x, py - 44 + bob);
  ctx.fill();
  ctx.fillStyle = '#ff7a1e';
  ctx.fillRect(player.x - 10, py - 26, 20, 3);
  ctx.fillStyle = '#f4e8d0';
  ctx.beginPath(); ctx.arc(player.x, py - 48 + bob, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a3b12';
  ctx.beginPath(); ctx.arc(player.x, py - 49 + bob, 8.5, Math.PI, 0); ctx.fill();
  if (player.torchLit) {
    const fl = 5 + Math.sin(tick * 0.5) * 2;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(player.x + 16 * player.dir, py - 52 + bob, fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); ctx.arc(player.x + 16 * player.dir, py - 52 + bob, fl * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  if (player.gatherTarget && player.gatherProg > 0) {
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, py - 48, 16, -Math.PI / 2, -Math.PI / 2 + player.gatherProg * Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Night darkness.
  if (dl < 0.95) {
    ctx.fillStyle = `rgba(6,4,16,${(1 - dl) * 0.55})`;
    ctx.fillRect(camX, yOff, W, H);
    // Entities stay crisp at night: re-draw wraiths + player over the dark.
    for (const w of state.wraiths) {
      const wy = groundAt(w.x) - 90 + Math.sin((tick + w.x) * 0.08) * 8;
      ctx.fillStyle = w.hitFlash > 0 ? '#ffffff' : '#cfc4e8';
      ctx.beginPath();
      ctx.moveTo(w.x, wy - 20);
      ctx.quadraticCurveTo(w.x + 14, wy - 14, w.x + 12, wy + 2);
      ctx.quadraticCurveTo(w.x + 6, wy + 10, w.x, wy + 4);
      ctx.quadraticCurveTo(w.x - 6, wy + 10, w.x - 12, wy + 2);
      ctx.quadraticCurveTo(w.x - 14, wy - 14, w.x, wy - 20);
      ctx.fill();
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(w.x - 4, wy - 8, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w.x + 4, wy - 8, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    const py2 = groundAt(player.x);
    const bob2 = player.moving ? Math.sin(tick * 0.35) * 2 : 0;
    ctx.fillStyle = '#e8dcc8';
    ctx.beginPath();
    ctx.moveTo(player.x, py2 - 44 + bob2);
    ctx.quadraticCurveTo(player.x + 11, py2 - 40 + bob2, player.x + 10, py2 - 24);
    ctx.lineTo(player.x - 10, py2 - 24);
    ctx.quadraticCurveTo(player.x - 11, py2 - 40 + bob2, player.x, py2 - 44 + bob2);
    ctx.fill();
    ctx.fillStyle = '#ff7a1e';
    ctx.fillRect(player.x - 10, py2 - 26, 20, 3);
    ctx.fillStyle = '#f4e8d0';
    ctx.beginPath(); ctx.arc(player.x, py2 - 48 + bob2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a3b12';
    ctx.beginPath(); ctx.arc(player.x, py2 - 49 + bob2, 8.5, Math.PI, 0); ctx.fill();
    if (player.torchLit) {
      const fl2 = 5 + Math.sin(tick * 0.5) * 2;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.arc(player.x + 16 * player.dir, py2 - 52 + bob2, fl2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.arc(player.x + 16 * player.dir, py2 - 52 + bob2, fl2 * 0.55, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Ash drift.
  ctx.fillStyle = 'rgba(220,200,180,0.5)';
  for (let i = 0; i < 46; i++) {
    const pt = ashParticle(i, tick, W, H);
    ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
  }
}
