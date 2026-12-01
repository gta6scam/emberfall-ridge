// HOWLPEAK app.js — fixed-timestep 60Hz loop, gathering, crafting, threats
import { newState, RECIPES, isNight } from "./state.js";
import { buildWorld } from "./world.js";
import { drawWorld, drawSkyFx } from "./render.js";
import { drawHud } from "./hud.js";
import { bindInput, axis } from "./input.js";
import { initAudio, setWind, sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const scene = params.get("scene") || "";
const variant = params.get("variant") || "slope"; // slope | valley (duel variants)
const canvas = document.getElementById("cv");
const c = canvas.getContext("2d");
const g = newState();
const w = buildWorld(variant === "valley" ? "valley" : "slope");
g.px = 220; g.py = 1180;

function applyScene() {
  if (!scene) return;
  // Per-scene lived-in stats: each still is a different moment of the run,
  // so day/clock, bars and inventory all differ scene to scene.
  g.built = ["fire", "windbreak"]; g.hasAxe = true;
  g.gatheredFlash = "";
  if (scene === "cover") {
    // Day 1, late morning: mid-gather — logs climbing, nothing spent yet.
    g.day = 1; g.time = 0.45; g.health = 100; g.hunger = 82; g.warmth = 76;
    g.inv = { log: 5, stone: 3, crystal: 0, berry: 2, meat: 0 };
    g.px = 680; g.py = 1210; g.campShift = 300; g.camOX = 560; g.camOY = 390;
    g.sceneBanner = { title: "Gathering pine log… 60%", sub: "+1 Pine Log", progress: 0.6, col: "#8dff8a" };
    w.trees[0].x = 745; w.trees[0].y = 1195; // the pine being gathered, right beside the player
    w.leopards[0].x = 920; w.leopards[0].y = 1150; w.leopards[0].state = "stalk";
  }
  if (scene === "night") {
    // Day 1, deep night: 2 logs burned for warmth, 1 berry eaten,
    // hunger & warmth falling despite the fire, tent + lantern built.
    g.day = 1; g.time = 0.92; g.health = 100; g.hunger = 61; g.warmth = 47;
    g.inv = { log: 3, stone: 5, crystal: 1, berry: 1, meat: 2 };
    g.built = ["fire", "tent", "lantern"];
    g.px = 680; g.py = 1210; g.campShift = 300; g.camOX = 560; g.camOY = 390;
    g.sceneBanner = { title: "Night falls — temperature dropping", sub: "Stay near the campfire · leopards hunt now", col: "#9fd8ff" };
    w.leopards[0].x = 930; w.leopards[0].y = 1160; w.leopards[0].state = "stalk";
  }
  if (scene === "craft") {
    // Day 2, midday: Ice Lantern just crafted — crystal & a log consumed,
    // goat meat spent on the fur tent, the new lantern joins the inventory.
    g.day = 2; g.time = 0.5; g.health = 96; g.hunger = 71; g.warmth = 68;
    g.inv = { log: 3, stone: 5, crystal: 0, berry: 3, meat: 0 };
    g.craftOpen = true; g.built = ["fire", "windbreak", "tent", "lantern"];
    g.px = 240; g.py = 1120; g.camOX = 300; g.camOY = 480; // camp low in frame: FUR TENT clears the craft panel
    g.message = "Crafted: Ice Lantern!";
  }
  if (scene === "threat") {
    // Day 2, afternoon: leopard hit landed (health 88), berries eaten
    // while fleeing (pack down to 1), cold biting (warmth 33).
    g.day = 2; g.time = 0.58; g.hitFlash = 0.4; g.health = 88; g.hunger = 57; g.warmth = 33;
    g.inv = { log: 4, stone: 4, crystal: 1, berry: 1, meat: 1 };
    g.px = 680; g.py = 1210; g.campShift = 300; g.camOX = 560; g.camOY = 390;
    w.leopards[0].x = 810; w.leopards[0].y = 1150; w.leopards[0].state = "pounce";
    w.avalanche.warn = 99; w.avalanche.active = true; w.avalanche.x = 1030; w.avalanche.y = 1060;
  }
}
applyScene();

function nearest(list, maxD, filter) {
  let best = null, bd = maxD;
  for (const o of list) { if (filter && !filter(o)) continue; const d = Math.hypot(o.x - g.px, o.y - g.py); if (d < bd) { bd = d; best = o; } }
  return best;
}
function gather() {
  initAudio();
  let o;
  if ((o = nearest(w.trees, 46))) { o.hp -= g.hasAxe ? 2 : 1; if (o.hp <= 0) { w.trees.splice(w.trees.indexOf(o), 1); g.inv.log += 2; g.gatheredFlash = "Pine Log +2"; } else g.gatheredFlash = "Chopping pine…"; sfx.gather(); return; }
  if ((o = nearest(w.stones, 40))) { w.stones.splice(w.stones.indexOf(o), 1); g.inv.stone += 1; g.gatheredFlash = "Stone +1"; sfx.crack(); return; }
  if ((o = nearest(w.crystals, 40, (x) => !x.taken))) { o.taken = true; g.inv.crystal += 1; g.gatheredFlash = "Ice Crystal +1"; sfx.crack(); return; }
  if ((o = nearest(w.berries, 40, (x) => !x.taken))) { o.taken = true; g.inv.berry += 2; g.gatheredFlash = "Mountain Berries +2"; sfx.gather(); return; }
  if ((o = nearest(w.goats, 48))) { o.hp -= 1; if (o.hp <= 0) { w.goats.splice(w.goats.indexOf(o), 1); g.inv.meat += 2; g.gatheredFlash = "Goat Meat +2"; } sfx.hit(); return; }
  g.message = "Nothing in reach — stand next to a pine, rock, crystal, bush or goat.";
}
function craft(idx) {
  const r = RECIPES[idx]; if (!r) return;
  if (r.id === "axe" && g.hasAxe) { g.message = "Axe already crafted."; return; }
  if (r.id !== "fire" && r.id !== "axe" && g.built.includes(r.id)) { g.message = r.name + " already built."; return; }
  if (!Object.entries(r.cost).every(([k, v]) => g.inv[k] >= v)) { g.message = "Not enough for " + r.name + "."; return; }
  for (const [k, v] of Object.entries(r.cost)) g.inv[k] -= v;
  if (r.id === "axe") g.hasAxe = true;
  else { g.built.push(r.id); if (r.id === "bridge") g.bridgeBuilt = true; if (r.id === "fire") g.warmth = 100; }
  g.message = "Crafted: " + r.name + "!"; sfx.craft();
}
bindInput((k) => {
  if (k === "e") gather();
  if (k === "c") { initAudio(); g.craftOpen = !g.craftOpen; }
  if (k === "f") { if (g.inv.berry > 0) { g.inv.berry--; g.hunger = Math.min(100, g.hunger + 22); g.message = "Ate mountain berries."; } }
  if (g.craftOpen && ["1","2","3","4","5","6"].includes(k)) craft(Number(k) - 1);
  if (k === "r" && (g.over || g.won)) location.reload();
});

let last = 0, acc = 0;
function step(dt) {
  if (g.over || g.won) return;
  if (scene === "threat") g.hitFlash = Math.max(g.hitFlash, 0.28); // hold hit effect for the threat still
  const a = axis(), sp = 175;
  let nx = g.px + a.x * sp * dt, ny = g.py + a.y * sp * dt;
  // ravine blocks unless on bridge column
  if (!g.bridgeBuilt && ((g.py < w.ravineY && ny >= w.ravineY - 20) || (g.py > w.ravineY && ny <= w.ravineY + 20))) ny = g.py;
  g.px = Math.max(24, Math.min(w.W - 24, nx)); g.py = Math.max(70, Math.min(w.H - 24, ny));
  g.time += dt / 150; // full day = 150 s
  if (g.time >= 1) { g.time = 0; g.day++; g.nights++; if (g.nights >= 7) { g.won = true; } }
  const night = isNight(g.time);
  setWind(night);
  g.hunger = Math.max(0, g.hunger - dt * 0.55);
  const nearFire = g.built.includes("fire") && Math.hypot(g.px - 180, g.py - 1240) < 130;
  const sheltered = nearFire || g.built.includes("tent") || g.built.includes("lantern");
  if (night) g.warmth = Math.max(0, g.warmth - dt * (sheltered ? 0.4 : 3.4));
  else g.warmth = Math.min(100, g.warmth + dt * 1.2);
  if (g.warmth <= 0) g.health -= dt * 3.2;
  if (g.hunger <= 0) g.health -= dt * 2.2;
  if (g.health <= 0) { g.health = 0; g.over = true; }
  // goats wander
  for (const gt of w.goats) { gt.t += dt; gt.x += Math.sin(gt.t) * 22 * dt; gt.y += Math.cos(gt.t * 0.7) * 16 * dt; }
  // leopards: stalk by day, hunt at night; lantern scares them
  for (const L of w.leopards) {
    L.t += dt;
    const d = Math.hypot(g.px - L.x, g.py - L.y);
    const scared = g.built.includes("lantern") && d < 190;
    const hunt = night || L.state === "pounce";
    if (!scared && d < (hunt ? 460 : 240)) {
      const s = hunt ? 118 : 62; L.x += ((g.px - L.x) / (d || 1)) * s * dt; L.y += ((g.py - L.y) / (d || 1)) * s * dt;
      L.state = d < 60 ? "pounce" : "stalk";
      if (d < 34 && L.t > 1) { L.t = 0; g.health -= 12; g.hitFlash = 0.45; g.shake = 6; sfx.hit(); g.message = "Snow leopard hit you! Fight back with E or flee to the lantern light."; }
    } else L.state = "stalk";
    if (g.hitFlash > 0) g.hitFlash -= dt;
  }
  // avalanche cycle: rumble warning, then slide — more often by day, visible
  const A = w.avalanche;
  if (scene === "threat") { A.active = true; A.warn = 99; A.x = 1030; A.y = 1060; } // threat still: hold the slide mid-slope so it is photographed
  A.t -= dt;
  if (A.t <= 4 && A.warn === 0 && !A.active) { A.warn = 4; A.x = g.px + 120; sfx.rumble(); }
  if (A.warn > 0) { A.warn -= dt; if (A.warn <= 0) { A.active = true; A.y = g.py - 320; } }
  if (A.active) { A.y += 330 * dt; if (Math.abs(A.y - g.py) < 60 && Math.abs(A.x - g.px) < 130) { g.health -= 20 * dt; g.hitFlash = 0.3; g.message = "Caught by the avalanche!"; } if (A.y > g.py + 420) { A.active = false; A.t = night ? 26 : 15; } }
  // wind-blown snow
  for (const s of w.snow) { s.x += s.v * dt * 1.6; s.y += s.v * dt; if (s.y > 720) { s.y = -4; s.x = Math.random() * 900; } if (s.x > 1280) s.x = -4; }
}
function frame(ts) {
  requestAnimationFrame(frame);
  if (!last) last = ts; let el = (ts - last) / 1000; last = ts; acc += Math.min(el, 0.1);
  while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
  const night = isNight(g.time);
  const cam = { x: Math.max(0, Math.min(w.W - 1280, g.px - 640)), y: Math.max(0, Math.min(w.H - 720, g.py - 360)) };
  if (scene) { cam.x = Math.max(0, Math.min(w.W - 1280, g.px - (g.camOX || 300))); cam.y = Math.max(0, Math.min(w.H - 720, g.py - (g.camOY || 480))); }
  c.clearRect(0, 0, 1280, 720);
  c.save(); if (g.shake > 0) { c.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake); g.shake *= 0.88; }
  drawWorld(c, g, w, cam); c.restore();
  drawSkyFx(c, g, w, night);
  drawHud(c, g, night);
}
requestAnimationFrame(frame);
