// HOWLPEAK world.js — altitude-zoned snowy slope, narrow-valley variant support
import { makeRng, SEED } from "./rng.js";
export function buildWorld(variant) {
  const rng = makeRng(SEED);
  const W = 2400, H = 1500;
  const trees = [], stones = [], crystals = [], berries = [], goats = [];
  const narrow = variant === "valley";
  const cx = narrow ? 1200 : 0;
  for (let i = 0; i < 90; i++) {
    const x = narrow ? cx + (rng() - 0.5) * 900 : 80 + rng() * (W - 160);
    const y = 120 + rng() * (H - 300);
    trees.push({ x, y, r: 16 + rng() * 10, hp: 3, kind: "pine" });
  }
  for (let i = 0; i < 46; i++) stones.push({ x: 60 + rng() * (W - 120), y: 100 + rng() * (H - 200), r: 9 + rng() * 8 });
  for (let i = 0; i < 16; i++) crystals.push({ x: 200 + rng() * (W - 400), y: 60 + rng() * 420, r: 8, taken: false });
  for (let i = 0; i < 26; i++) berries.push({ x: 60 + rng() * (W - 120), y: 500 + rng() * (H - 600), r: 7, taken: false });
  for (let i = 0; i < 7; i++) goats.push({ x: 300 + rng() * (W - 600), y: 300 + rng() * 800, vx: 0, vy: 0, hp: 2, t: rng() * 9 });
  const leopards = [];
  for (let i = 0; i < 3; i++) leopards.push({ x: 500 + i * 650, y: 240 + i * 160, vx: 0, vy: 0, state: "stalk", t: i * 2.1, hp: 3 });
  return {
    W, H, variant, trees, stones, crystals, berries, goats, leopards,
    ravineY: 470, // rope bridge crosses this ravine to the upper zone
    avalanche: { active: false, warn: 0, x: 0, y: -200, t: 14 },
    snow: Array.from({ length: 170 }, () => ({ x: rng() * 1280, y: rng() * 720, s: 1 + rng() * 2.4, v: 28 + rng() * 46 })),
  };
}
