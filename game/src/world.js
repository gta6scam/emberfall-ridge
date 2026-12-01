// world.js — Emberfall Ridge island generation. One fixed seed builds the
// same island every run: ash flats, basalt outcrops, a winding lava crack,
// emberwood groves, obsidian shards, stone and emberfruit bushes.
import { makeRng, intRange, range } from './rng.js';

export const TILE = 32;
export const WORLD_W = 48; // tiles
export const WORLD_H = 36; // tiles
export const WORLD_PX_W = WORLD_W * TILE;
export const WORLD_PX_H = WORLD_H * TILE;

// Tile codes
export const T_ASH = 0;
export const T_ROCK = 1;
export const T_LAVA = 2;
export const T_TREE = 3;
export const T_SHARD = 4;
export const T_STONE = 5;
export const T_BUSH = 6;

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const tiles = new Uint8Array(WORLD_W * WORLD_H); // all ash by default
  const nodes = []; // harvestable nodes: {tx, ty, kind, hp}
  const lavaFront = { x: 0, y: 0, dir: 0, advance: 0 };

  const at = (x, y) => tiles[y * WORLD_W + x];
  const set = (x, y, v) => { tiles[y * WORLD_W + x] = v; };

  // Basalt outcrop clusters (impassable-ish decoration + cover).
  for (let c = 0; c < 9; c++) {
    const cx = intRange(rng, 3, WORLD_W - 4);
    const cy = intRange(rng, 3, WORLD_H - 4);
    const r = intRange(rng, 1, 3);
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x < 1 || y < 1 || x >= WORLD_W - 1 || y >= WORLD_H - 1) continue;
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r && rng() < 0.8) {
          if (at(x, y) === T_ASH) set(x, y, T_ROCK);
        }
      }
    }
  }

  // Winding lava crack: random walk from the north ridge to the south shore.
  let lx = intRange(rng, 8, WORLD_W - 9);
  let ly = 1;
  const crack = [];
  while (ly < WORLD_H - 2) {
    set(lx, ly, T_LAVA);
    crack.push([lx, ly]);
    if (rng() < 0.5) lx += rng() < 0.5 ? -1 : 1;
    lx = Math.max(2, Math.min(WORLD_W - 3, lx));
    ly += 1;
    if (rng() < 0.12) { // side branch
      let bx = lx, by = ly;
      for (let s = 0; s < 3; s++) {
        bx = Math.max(2, Math.min(WORLD_W - 3, bx + (rng() < 0.5 ? -1 : 1)));
        set(bx, by, T_LAVA);
        crack.push([bx, by]);
      }
    }
  }
  // The live lava front: a glowing pool at the crack's southern end that
  // creeps forward as the nights pass.
  const last = crack[crack.length - 1];
  lavaFront.x = last[0] * TILE + TILE / 2;
  lavaFront.y = last[1] * TILE + TILE / 2;
  lavaFront.dir = rng() < 0.5 ? -1 : 1;
  lavaFront.advance = 0;

  // Scatter harvestables on ash only, away from the crack.
  function freeSpot() {
    for (let tries = 0; tries < 60; tries++) {
      const x = intRange(rng, 2, WORLD_W - 3);
      const y = intRange(rng, 2, WORLD_H - 3);
      if (at(x, y) === T_ASH) return [x, y];
    }
    return null;
  }
  function scatter(kind, count, hp) {
    for (let i = 0; i < count; i++) {
      const s = freeSpot();
      if (!s) break;
      set(s[0], s[1], kind);
      nodes.push({ tx: s[0], ty: s[1], kind, hp, maxHp: hp });
    }
  }
  scatter(T_TREE, 26, 3);   // emberwood — chop for wood
  scatter(T_SHARD, 16, 2);  // obsidian shard — mine for shards
  scatter(T_STONE, 18, 3);  // stone — mine for stone
  scatter(T_BUSH, 14, 1);   // emberfruit bush — pick fruit (food)

  // Ridge profile for the side-view camera: height in px for each world x.
  const ridge = new Float32Array(WORLD_PX_W + 1);
  let h = 430;
  const hrng = makeRng(seed + 77);
  for (let x = 0; x <= WORLD_PX_W; x++) {
    h += (hrng() - 0.5) * 6;
    h += Math.sin(x * 0.004) * 1.6;
    h = Math.max(340, Math.min(520, h));
    ridge[x] = h;
  }

  return { seed, tiles, nodes, crack, lavaFront, ridge };
}

export function tileAt(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return T_ROCK;
  return world.tiles[ty * WORLD_W + tx];
}

export function isSolidTile(t) {
  return t === T_ROCK || t === T_LAVA;
}

// Deterministic ash-drift particles: positions derive from tick + index only,
// so a staged screenshot is byte-identical across runs.
export function ashParticle(i, tick, w, h) {
  const s = (i * 2654435761) >>> 0;
  const x = ((s * 97 + tick * 13) % (w + 80)) - 40;
  const y = ((s * 57 + tick * 29) % (h + 80)) - 40 + Math.sin((tick + i * 31) * 0.05) * 6;
  return { x, y, r: 1 + ((s >> 8) % 3) };
}
