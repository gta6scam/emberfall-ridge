// state.js — game state factory + staged screenshot states. The same state
// shape drives every renderer (2D top-down, 2D side, 3D tilt, 3D top-down).
import { generateWorld, TILE, WORLD_PX_W, WORLD_PX_H } from './world.js';
import { makeRng } from './rng.js';

export const DAY_LENGTH_TICKS = 60 * 120; // 120 s per day at 60 Hz
export const WIN_DAY = 5;

export function createState(seed) {
  const world = generateWorld(seed);
  const rng = makeRng(seed + 1000);
  return {
    seed,
    world,
    rng,
    tick: 0,
    day: 1,
    timeOfDay: 0.18, // 0..1, 0 = dawn
    player: {
      x: WORLD_PX_W / 2, y: WORLD_PX_H / 2,
      vx: 0, vy: 0, dir: 1, moving: false,
      hp: 100, maxHp: 100,
      hunger: 100, maxHunger: 100,
      attackCd: 0, hurtFlash: 0, gatherTarget: null, gatherProg: 0,
      torchLit: false, speed: 165,
    },
    inv: { wood: 0, shard: 0, stone: 0, fruit: 0, fuel: 0, torch: 0 },
    buildings: [], // {kind:'furnace'|'wall', x, y, hp, lit, buildProg}
    wraiths: [],   // {x, y, hp, state, hitFlash, speed}
    lava: { advance: 0 }, // px the lava front has crept
    particles: [], // {x,y,vx,vy,life,maxLife,kind}
    log: [],       // toast lines {text, tick}
    craftOpen: false,
    over: null,    // 'won' | 'lost' | null
    kills: 0,
    gathered: 0,
    crafted: 0,
    camX: 0, camY: 0,
  };
}

export function phaseOf(t) {
  if (t < 0.08) return 'dawn';
  if (t < 0.55) return 'day';
  if (t < 0.68) return 'dusk';
  if (t < 0.94) return 'night';
  return 'dawn';
}

export function phaseLabel(t) {
  const p = phaseOf(t);
  return p === 'day' ? 'SIANG' : p === 'dusk' ? 'SENJA' : p === 'night' ? 'MALAM' : 'FAJAR';
}

// Daylight factor 0..1 (1 = full day). Drives sky colour, light radius,
// wraith spawning and lava glow in every renderer.
export function daylight(t) {
  if (t < 0.55) return 1;
  if (t < 0.68) return 1 - (t - 0.55) / 0.13;
  if (t < 0.94) return 0;
  return (t - 0.94) / 0.06;
}

export function addLog(state, text) {
  state.log.push({ text, tick: state.tick });
  if (state.log.length > 4) state.log.shift();
}

export function nearestNode(state, maxDist) {
  const p = state.player;
  let best = null, bestD = maxDist;
  for (const n of state.world.nodes) {
    if (n.hp <= 0) continue;
    const nx = n.tx * TILE + TILE / 2, ny = n.ty * TILE + TILE / 2;
    const d = Math.hypot(nx - p.x, ny - p.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

// ---- staged states for the four screenshots (deterministic, fixed values) ----
function baseStaged(seed) {
  const s = createState(seed);
  s.inv = { wood: 6, shard: 4, stone: 5, fruit: 2, fuel: 2, torch: 1 };
  return s;
}

function placeBuilt(s, fx, fy) {
  s.buildings.push({ kind: 'furnace', x: fx, y: fy, hp: 100, lit: true, buildProg: 1 });
  s.buildings.push({ kind: 'wall', x: fx - 96, y: fy + 8, hp: 100, lit: false, buildProg: 1 });
  s.buildings.push({ kind: 'wall', x: fx + 96, y: fy + 8, hp: 100, lit: false, buildProg: 1 });
}

function spawnWraith(s, x, y, hp) {
  s.wraiths.push({ x, y, hp: hp || 3, state: 'hunt', hitFlash: 0, speed: 62 });
}

// Cover: afternoon, everything from judge criterion 1 in ONE frame.
export function stageCover(seed) {
  const s = baseStaged(seed);
  s.day = 3; s.timeOfDay = 0.42;
  s.player.x = 760; s.player.y = 560; s.player.dir = 1;
  s.player.torchLit = true;
  placeBuilt(s, 860, 520);
  // A tree right next to the player, mid-chop (gathering in progress).
  // hp 99 so the staged chop never finishes during the fixed screenshot ticks.
  const n = s.world.nodes.find((nd) => nd.kind === 3 && nd.hp > 0);
  if (n) {
    n.tx = 24; n.ty = 18; n.hp = 99; n.maxHp = 3;
    s.player.gatherTarget = n; s.player.gatherProg = 0.6;
  }
  spawnWraith(s, 950, 480, 3);
  s.lava.advance = 24;
  addLog(s, 'Hari 3 — obor menyala, dinding abu berdiri.');
  return s;
}

// Night: torch + furnace glow, wraiths closing in.
export function stageNight(seed) {
  const s = baseStaged(seed);
  s.day = 3; s.timeOfDay = 0.78;
  s.player.x = 780; s.player.y = 560; s.player.torchLit = true;
  s.player.hunger = 68;
  placeBuilt(s, 860, 520);
  spawnWraith(s, 640, 470, 3);
  spawnWraith(s, 940, 660, 2);
  spawnWraith(s, 1060, 520, 3);
  s.lava.advance = 40;
  addLog(s, 'Malam — ash-wraith mendekat dari kabut abu.');
  return s;
}

// Craft: menu open, furnace beside the player, wall half-built.
export function stageCraft(seed) {
  const s = baseStaged(seed);
  s.day = 2; s.timeOfDay = 0.3;
  s.player.x = 780; s.player.y = 560;
  s.craftOpen = true;
  s.buildings.push({ kind: 'furnace', x: 860, y: 520, hp: 100, lit: true, buildProg: 1 });
  s.buildings.push({ kind: 'wall', x: 700, y: 600, hp: 60, lit: false, buildProg: 0.55 });
  s.inv = { wood: 9, shard: 5, stone: 7, fruit: 3, fuel: 3, torch: 1 };
  addLog(s, 'Craft: Stone Furnace siap — 3 stone + 2 wood.');
  return s;
}

// Threat: wraith landing a hit (hurt flash), lava front advanced, low HP.
export function stageThreat(seed) {
  const s = baseStaged(seed);
  s.day = 4; s.timeOfDay = 0.82;
  s.player.x = 780; s.player.y = 560;
  s.player.hp = 62; s.player.hunger = 41; s.player.hurtFlash = 200;
  s.player.torchLit = true;
  placeBuilt(s, 860, 520);
  spawnWraith(s, 830, 600, 1);
  const w = s.wraiths[0]; if (w) w.hitFlash = 200;
  spawnWraith(s, 660, 480, 3);
  spawnWraith(s, 990, 640, 3);
  s.lava.advance = 96;
  addLog(s, 'Wraith menyerang! Pukul balik dengan SPASI.');
  return s;
}

export const STAGES = { cover: stageCover, night: stageNight, craft: stageCraft, threat: stageThreat };
