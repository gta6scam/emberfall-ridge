// render2d.js — canvas top-down renderer (variant 2D A). Ember palette,
// drifting ash, glowing lava crack, torch light, day/night sky tint.
import { TILE, WORLD_W, WORLD_H, T_ASH, T_ROCK, T_LAVA, T_TREE, T_SHARD, T_STONE, T_BUSH, ashParticle } from './world.js';
import { daylight, phaseOf } from './state.js';

const SKY = {
  dawn: ['#7a3b2e', '#2b1a24'],
  day: ['#c96a2e', '#3a1f16'],
  dusk: ['#8a2f1d', '#1c1016'],
  night: ['#120a18', '#050308'],
};

function skyFor(t) {
  const p = phaseOf(t);
  const dl = daylight(t);
  const a = SKY[p];
  return { top: a[0], bot: a[1], dl };
}

function drawTree(ctx, x, y, s, tick) {
  const sway = Math.sin((tick + x) * 0.03) * 2;
  ctx.fillStyle = '#4a2410';
  ctx.fillRect(x - 3 + sway * 0.3, y - 6, 6, 14);
  ctx.fillStyle = '#ff7a1e';
  ctx.beginPath();
  ctx.moveTo(x + sway, y - 34);
  ctx.lineTo(x - 13, y - 6);
  ctx.lineTo(x + 13, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x + sway, y - 46);
  ctx.lineTo(x - 9, y - 22);
  ctx.lineTo(x + 9, y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(x + sway - 1.5, y - 50, 3, 6);
}

function drawWraith(ctx, w, tick) {
  const bob = Math.sin((tick + w.x) * 0.08) * 4;
  const flash = w.hitFlash > 0;
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = flash ? '#ffffff' : '#cfc4e8';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(14, -14, 12, 2);
  ctx.quadraticCurveTo(6, 10, 0, 4);
  ctx.quadraticCurveTo(-6, 10, -12, 2);
  ctx.quadraticCurveTo(-14, -14, 0, -20);
  ctx.fill();
  ctx.fillStyle = '#1a0b2e';
  ctx.beginPath(); ctx.arc(-4, -8, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -8, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(-4, -8, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -8, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, tick) {
  const bob = p.moving ? Math.sin(tick * 0.35) * 2 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  if (p.hurtFlash > 0 && (tick % 6) < 3) ctx.globalAlpha = 0.45;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Body: ash-grey cloak, ember trim.
  ctx.fillStyle = '#e8dcc8';
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(11, -12, 10, 4);
  ctx.lineTo(-10, 4);
  ctx.quadraticCurveTo(-11, -12, 0, -16);
  ctx.fill();
  ctx.fillStyle = '#ff7a1e';
  ctx.fillRect(-10, 2, 20, 3);
  // Head + hood.
  ctx.fillStyle = '#f4e8d0';
  ctx.beginPath(); ctx.arc(0, -20, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a3b12';
  ctx.beginPath(); ctx.arc(0, -21, 8.5, Math.PI, 0); ctx.fill();
  // Torch in hand when lit.
  if (p.torchLit) {
    ctx.strokeStyle = '#6b3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(10 * p.dir, -6); ctx.lineTo(16 * p.dir, -18); ctx.stroke();
    const fl = 5 + Math.sin(tick * 0.5) * 2;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(16 * p.dir, -22, fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); ctx.arc(16 * p.dir, -22, fl * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  // Gather progress ring.
  if (p.gatherTarget && p.gatherProg > 0) {
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -20, 16, -Math.PI / 2, -Math.PI / 2 + p.gatherProg * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function render2d(ctx, state, W, H) {
  const { world, player, tick } = state;
  const sky = skyFor(state.timeOfDay);
  const camX = state.camX, camY = state.camY;

  // Sky gradient backdrop (fills the whole frame first).
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-camX, -camY);

  // Ground tiles.
  const x0 = Math.max(0, Math.floor(camX / TILE));
  const y0 = Math.max(0, Math.floor(camY / TILE));
  const x1 = Math.min(WORLD_W - 1, Math.ceil((camX + W) / TILE));
  const y1 = Math.min(WORLD_H - 1, Math.ceil((camY + H) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = world.tiles[ty * WORLD_W + tx];
      const px = tx * TILE, py = ty * TILE;
      const shade = ((tx * 7 + ty * 13) % 5) * 2;
      if (t === T_LAVA) {
        ctx.fillStyle = '#1c0505';
        ctx.fillRect(px, py, TILE, TILE);
        const pulse = 0.75 + Math.sin(tick * 0.08 + tx) * 0.25;
        ctx.fillStyle = `rgba(255,${Math.floor(90 * pulse)},20,${0.85 * pulse + 0.15})`;
        ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = '#ffd23c';
        ctx.fillRect(px + 11, py + 11, TILE - 22, TILE - 22);
      } else if (t === T_ROCK) {
        ctx.fillStyle = `rgb(${52 + shade},${44 + shade},${46 + shade})`;
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(px, py, TILE, 4);
      } else {
        ctx.fillStyle = `rgb(${58 + shade},${40 + shade},${32 + shade})`;
        ctx.fillRect(px, py, TILE, TILE);
        if ((tx + ty) % 7 === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.10)';
          ctx.fillRect(px + 8, py + 10, 5, 3);
        }
      }
    }
  }

  // Lava front pool (the creeping flow).
  const f = world.lavaFront;
  const fx = f.x + f.dir * state.lava.advance;
  const fg = ctx.createRadialGradient(fx, f.y, 4, fx, f.y, 70);
  fg.addColorStop(0, 'rgba(255,190,60,0.95)');
  fg.addColorStop(0.5, 'rgba(255,90,20,0.55)');
  fg.addColorStop(1, 'rgba(255,60,10,0)');
  ctx.fillStyle = fg;
  ctx.beginPath(); ctx.arc(fx, f.y, 70, 0, Math.PI * 2); ctx.fill();

  // Harvestable nodes.
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    const x = n.tx * TILE + TILE / 2, y = n.ty * TILE + TILE / 2;
    if (n.kind === T_TREE) drawTree(ctx, x, y, 1, tick);
    else if (n.kind === T_SHARD) {
      ctx.fillStyle = '#8a5cff';
      ctx.beginPath();
      ctx.moveTo(x, y - 16); ctx.lineTo(x + 9, y + 6); ctx.lineTo(x - 9, y + 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d9c8ff';
      ctx.beginPath();
      ctx.moveTo(x, y - 16); ctx.lineTo(x + 4, y + 6); ctx.lineTo(x - 2, y + 6);
      ctx.closePath(); ctx.fill();
    } else if (n.kind === T_STONE) {
      ctx.fillStyle = '#9a9a9a';
      ctx.beginPath(); ctx.arc(x, y + 4, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9c9c9';
      ctx.beginPath(); ctx.arc(x - 3, y, 6, 0, Math.PI * 2); ctx.fill();
    } else if (n.kind === T_BUSH) {
      ctx.fillStyle = '#5a7a2e';
      ctx.beginPath(); ctx.arc(x - 6, y + 2, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6, y + 2, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath(); ctx.arc(x - 6, y - 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 7, y + 3, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Buildings.
  for (const b of state.buildings) {
    if (b.kind === 'furnace') {
      ctx.fillStyle = '#3d3d3d';
      ctx.fillRect(b.x - 22, b.y - 18, 44, 34);
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(b.x - 26, b.y - 24, 52, 8);
      const fl = 0.7 + Math.sin(tick * 0.12) * 0.3;
      ctx.fillStyle = `rgba(255,${Math.floor(140 * fl)},30,0.95)`;
      ctx.fillRect(b.x - 10, b.y - 6, 20, 14);
      ctx.fillStyle = '#ffd23c';
      ctx.fillRect(b.x - 5, b.y - 2, 10, 7);
    } else {
      const h = 26 * b.buildProg;
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(b.x - 20, b.y - h, 40, h);
      ctx.fillStyle = '#8a5f36';
      ctx.fillRect(b.x - 20, b.y - h, 40, 5);
      if (b.buildProg < 1) {
        ctx.fillStyle = '#ffe08a';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(Math.round(b.buildProg * 100) + '%', b.x - 14, b.y - h - 6);
      }
    }
  }

  // Wraiths, then player on top.
  for (const w of state.wraiths) drawWraith(ctx, w, tick);
  drawPlayer(ctx, player, tick);

  // Particles (gather bursts).
  for (const pt of state.particles) {
    ctx.globalAlpha = 1 - pt.life / pt.maxLife;
    ctx.fillStyle = pt.kind;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Night darkness + light holes (torch, furnace, lava).
  const dl = sky.dl;
  if (dl < 0.95) {
    ctx.fillStyle = `rgba(6,4,16,${(1 - dl) * 0.62})`;
    ctx.fillRect(camX, camY, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const lights = [];
    if (player.torchLit) lights.push([player.x, player.y, 150]);
    for (const b of state.buildings) if (b.lit) lights.push([b.x, b.y, 130]);
    lights.push([fx, f.y, 110]);
    for (const [lx, ly, lr] of lights) {
      const lg = ctx.createRadialGradient(lx, ly, 8, lx, ly, lr);
      lg.addColorStop(0, 'rgba(0,0,0,1)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Warm glow re-added over the holes.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, lr] of lights) {
      const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, 'rgba(255,170,60,0.20)');
      lg.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Entities stay crisp at night: re-draw wraiths + player over the dark.
    for (const w of state.wraiths) drawWraith(ctx, w, tick);
    drawPlayer(ctx, player, tick);
  }

  // Drifting ash (screen space, deterministic).
  ctx.restore();
  ctx.fillStyle = 'rgba(220,200,180,0.5)';
  for (let i = 0; i < 46; i++) {
    const pt = ashParticle(i, tick, W, H);
    ctx.fillRect(pt.x, pt.y, pt.r, pt.r);
  }
}
