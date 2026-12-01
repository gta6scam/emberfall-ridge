// sim.js — fixed-timestep simulation (60 Hz). Movement, gathering, crafting,
// wraith AI, lava creep, hunger, day/night. No wall-clock, no Math.random:
// the only entropy is state.rng, so identical inputs give identical ticks.
import {
  TILE, WORLD_PX_W, WORLD_PX_H, T_TREE, T_SHARD, T_STONE, T_BUSH,
  tileAt, isSolidTile,
} from './world.js';
import { DAY_LENGTH_TICKS, WIN_DAY, phaseOf, addLog, nearestNode } from './state.js';

export const RECIPES = {
  furnace: { name: 'Stone Furnace', cost: { stone: 3, wood: 2 }, desc: 'Masak buah + cahaya aman' },
  torch: { name: 'Ember Torch', cost: { wood: 2, shard: 1 }, desc: 'Cahaya, usir wraith' },
  wall: { name: 'Ash-Wall', cost: { wood: 4 }, desc: 'Halangi wraith' },
  meal: { name: 'Cooked Emberfruit', cost: { fruit: 1, fuel: 1 }, desc: '+30 hunger (di furnace)' },
};

export function canAfford(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}

export function payCost(inv, cost) {
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
}

// Craft a recipe. Furnace/wall become placed buildings; torch/meal go to
// inventory. Returns a message string or null when it cannot be crafted.
export function craft(state, key) {
  const r = RECIPES[key];
  if (!r) return null;
  const p = state.player;
  if (key === 'meal') {
    const nearFurnace = state.buildings.some(
      (b) => b.kind === 'furnace' && Math.hypot(b.x - p.x, b.y - p.y) < 150);
    if (!nearFurnace) return 'Butuh Stone Furnace di dekatmu.';
    if (!canAfford(state.inv, r.cost)) return 'Resource kurang.';
    payCost(state.inv, r.cost);
    p.hunger = Math.min(p.maxHunger, p.hunger + 30);
    state.crafted++;
    return 'Emberfruit matang — hunger +30.';
  }
  if (key === 'torch') {
    if (!canAfford(state.inv, r.cost)) return 'Resource kurang.';
    payCost(state.inv, r.cost);
    state.inv.torch++;
    state.crafted++;
    return 'Ember Torch dibuat — tekan T untuk menyalakan.';
  }
  // Placed buildings: furnace / wall.
  if (!canAfford(state.inv, r.cost)) return 'Resource kurang.';
  payCost(state.inv, r.cost);
  const bx = p.x + p.dir * 70, by = p.y + 30;
  state.buildings.push({
    kind: key, x: bx, y: by, hp: 100, lit: key === 'furnace', buildProg: 1,
  });
  state.crafted++;
  return r.name + ' berdiri.';
}

// Burn wood into furnace fuel — the sacrifice: wood for fire vs wood for walls.
export function burnWood(state) {
  if (state.inv.wood < 1) return 'Tidak ada kayu untuk dibakar.';
  state.inv.wood -= 1;
  state.inv.fuel += 2;
  return 'Kayu dibakar — fuel +2 (kayu untuk dinding berkurang).';
}

function collideMove(state, dx, dy) {
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const r = 13;
  const corners = [[nx - r, ny - r], [nx + r, ny - r], [nx - r, ny + r], [nx + r, ny + r]];
  for (const [cx, cy] of corners) {
    if (isSolidTile(tileAt(state.world, cx, cy))) return false;
  }
  p.x = Math.max(20, Math.min(WORLD_PX_W - 20, nx));
  p.y = Math.max(20, Math.min(WORLD_PX_H - 20, ny));
  return true;
}

function gatherTick(state) {
  const p = state.player;
  const n = nearestNode(state, 64);
  if (!n) { p.gatherTarget = null; p.gatherProg = 0; return; }
  p.gatherTarget = n;
  p.gatherProg += 1 / 45; // ~0.75 s per node hit-cycle
  if (p.gatherProg >= 1) {
    p.gatherProg = 0;
    n.hp -= 1;
    state.gathered++;
    if (n.hp <= 0) {
      const kindName = { [T_TREE]: 'wood', [T_SHARD]: 'shard', [T_STONE]: 'stone', [T_BUSH]: 'fruit' }[n.kind];
      state.inv[kindName] += kindName === 'wood' ? 2 : 1;
      addLog(state, kindName === 'wood' ? '+2 Emberwood' : '+1 ' + kindName);
      burst(state, n.tx * TILE + 16, n.ty * TILE + 16, kindName);
    }
  }
}

function burst(state, x, y, kind) {
  const colors = { wood: '#ff9a3c', shard: '#b78cff', stone: '#c9c9c9', fruit: '#ff5a3c' };
  for (let i = 0; i < 10; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 30 + state.rng() * 70;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0, maxLife: 24 + state.rng() * 20, kind: colors[kind] || '#ffb347',
    });
  }
}

function attackTick(state) {
  const p = state.player;
  if (p.attackCd > 0) p.attackCd--;
  for (const w of state.wraiths) {
    if (w.hp <= 0) continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < 64 && p.attackCd === 0) {
      w.hp -= 1;
      w.hitFlash = 10;
      p.attackCd = 22;
      burst(state, w.x, w.y, 'shard');
      if (w.hp <= 0) { state.kills++; addLog(state, 'Ash-wraith hancur!'); }
    }
  }
}

function wraithTick(state) {
  const p = state.player;
  const night = phaseOf(state.timeOfDay) === 'night';
  // Spawn at night, at the map edge away from light.
  if (night && state.wraiths.filter((w) => w.hp > 0).length < 2 + state.day) {
    if (state.tick % 600 === 0) {
      const edge = state.rng();
      const x = edge < 0.5 ? 60 : WORLD_PX_W - 60;
      const y = 60 + state.rng() * (WORLD_PX_H - 120);
      state.wraiths.push({ x, y, hp: 3, state: 'hunt', hitFlash: 0, speed: 58 + state.day * 3 });
    }
  }
  for (const w of state.wraiths) {
    if (w.hp <= 0) continue;
    if (w.hitFlash > 0) w.hitFlash--;
    // Torches and lit furnaces push wraiths back; walls block them.
    let repel = 0;
    if (p.torchLit) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < 190) repel = (190 - d) / 190;
    }
    for (const b of state.buildings) {
      if (b.lit) {
        const d = Math.hypot(w.x - b.x, w.y - b.y);
        if (d < 150) repel = Math.max(repel, (150 - d) / 150 * 0.8);
      }
    }
    const dx = p.x - w.x, dy = p.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = w.speed * (1 - repel * 0.7) * (night ? 1 : 0.4);
    w.x += (dx / d) * sp / 60;
    w.y += (dy / d) * sp / 60;
    // Attack when touching the player.
    if (d < 34) {
      if (state.tick % 50 === 0) {
        p.hp -= 7;
        p.hurtFlash = 12;
        addLog(state, 'Wraith mencakarmu! -7 HP');
      }
    }
  }
  state.wraiths = state.wraiths.filter((w) => w.hp > 0 || w.hitFlash > 0);
}

function lavaTick(state) {
  // The lava front creeps forward every night and hurts on contact.
  const night = phaseOf(state.timeOfDay) === 'night';
  if (night) state.lava.advance += 0.02;
  const f = state.world.lavaFront;
  const fx = f.x + f.dir * state.lava.advance;
  const p = state.player;
  if (Math.hypot(p.x - fx, p.y - f.y) < 46) {
    if (state.tick % 40 === 0) { p.hp -= 5; p.hurtFlash = 10; addLog(state, 'Lava membakar! -5 HP'); }
  }
}

function needsTick(state) {
  const p = state.player;
  if (state.tick % 60 === 0) {
    p.hunger = Math.max(0, p.hunger - 0.55);
    if (p.hunger <= 0) p.hp -= 0.5;
    if (phaseOf(state.timeOfDay) === 'night') p.hunger = Math.max(0, p.hunger - 0.2);
  }
  if (p.hurtFlash > 0) p.hurtFlash--;
}

// input: {up,down,left,right, gather, attack} — booleans for this tick.
export function step(state, input) {
  if (state.over) return;
  state.tick++;
  const p = state.player;

  // Day/night advance.
  state.timeOfDay += 1 / DAY_LENGTH_TICKS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay -= 1;
    state.day++;
    addLog(state, 'Hari ' + state.day + ' — abu kembali beterbangan.');
    if (state.day > WIN_DAY) { state.over = 'won'; return; }
  }

  // Movement.
  let mx = 0, my = 0;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.left) { mx -= 1; p.dir = -1; }
  if (input.right) { mx += 1; p.dir = 1; }
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    const len = Math.hypot(mx, my) || 1;
    const sp = p.speed / 60;
    collideMove(state, (mx / len) * sp, 0);
    collideMove(state, 0, (my / len) * sp);
  }

  if (input.gather) gatherTick(state);
  else { p.gatherTarget = null; p.gatherProg = 0; }
  if (input.attack) attackTick(state);

  wraithTick(state);
  lavaTick(state);
  needsTick(state);

  // Particles.
  for (const pt of state.particles) {
    pt.life++;
    pt.x += pt.vx / 60; pt.y += pt.vy / 60; pt.vy += 40 / 60;
  }
  state.particles = state.particles.filter((pt) => pt.life < pt.maxLife);

  // Camera follows the player (top-down / 3D); side view fixes Y.
  const VW = 1280, VH = 720;
  state.camX = Math.max(0, Math.min(WORLD_PX_W - VW, p.x - VW / 2));
  state.camY = Math.max(0, Math.min(WORLD_PX_H - VH, p.y - VH / 2));

  if (p.hp <= 0) { p.hp = 0; state.over = 'lost'; }
}
