// HOWLPEAK state.js — game state, recipes, survival stats
export const RECIPES = [
  { id: "axe", name: "Stone Axe", cost: { log: 1, stone: 2 }, desc: "Chop pine twice as fast" },
  { id: "windbreak", name: "Stone Windbreak", cost: { stone: 4, log: 1 }, desc: "Blocks summit wind" },
  { id: "tent", name: "Fur Tent", cost: { log: 3, meat: 2 }, desc: "Warm sleep, stops night cold" },
  { id: "lantern", name: "Ice Lantern", cost: { crystal: 1, log: 1 }, desc: "Light that scares leopards" },
  { id: "bridge", name: "Rope Bridge", cost: { log: 5, crystal: 1 }, desc: "Opens the rich upper zone" },
  { id: "fire", name: "Campfire", cost: { log: 2 }, desc: "Warmth OR save wood for the bridge?" },
];
export function newState() {
  return {
    day: 1, time: 0.32, // 0..1, 0.25 dawn, 0.5 noon, 0.78 dusk
    health: 100, hunger: 82, warmth: 76, nights: 0,
    inv: { log: 3, stone: 2, crystal: 0, berry: 2, meat: 0 },
    built: [], hasAxe: false, bridgeBuilt: false,
    message: "Gather pine logs. Survive 7 summit nights.",
    hitFlash: 0, shake: 0, over: false, won: false, craftOpen: false,
    gatheredFlash: "",
    campShift: 0, sceneBanner: null, camOX: 0, camOY: 0,
  };
}
export function isNight(t) { return t > 0.80 || t < 0.20; }
