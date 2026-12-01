// hud.js — DOM heads-up display, shared by all renderers so the HUD is
// identical (and identically readable at 768x480) in every variant.
import { RECIPES, canAfford } from './sim.js';
import { phaseLabel } from './state.js';

const INV_LABELS = {
  wood: ['Emberwood', '#ff9a3c'],
  shard: ['Obsidian', '#b78cff'],
  stone: ['Stone', '#c9c9c9'],
  fruit: ['Emberfruit', '#ff5a3c'],
  fuel: ['Fuel', '#ffd23c'],
  torch: ['Torch', '#ffb347'],
};

let built = false;

export function buildHud() {
  if (built) return;
  built = true;
  const root = document.getElementById('hud');
  root.innerHTML = `
    <div id="hud-top">
      <div id="hud-day"><span id="hud-daynum">DAY 1</span><span id="hud-phase">SIANG</span></div>
      <div class="bar-row"><span class="bar-ico">♥</span><div class="bar"><div id="bar-hp"></div></div><span id="hp-num" class="bar-num">100</span></div>
      <div class="bar-row"><span class="bar-ico">◆</span><div class="bar"><div id="bar-hunger"></div></div><span id="hunger-num" class="bar-num">100</span></div>
    </div>
    <div id="hud-inv"></div>
    <div id="hud-craft"><div id="craft-title">CRAFT — C untuk buka/tutup</div><div id="craft-list"></div></div>
    <div id="hud-hint"></div>
    <div id="hud-log"></div>
    <div id="hud-center"></div>
    <div id="hud-vignette"></div>`;
  const list = document.getElementById('craft-list');
  for (const [key, r] of Object.entries(RECIPES)) {
    const cost = Object.entries(r.cost).map(([k, v]) => v + ' ' + INV_LABELS[k][0]).join(' + ');
    const b = document.createElement('button');
    b.className = 'craft-btn';
    b.dataset.key = key;
    b.innerHTML = `<b>${r.name}</b><span>${cost}</span><i>${r.desc}</i>`;
    list.appendChild(b);
  }
  const burn = document.createElement('button');
  burn.className = 'craft-btn burn';
  burn.dataset.key = 'burn';
  burn.innerHTML = '<b>Burn Wood → Fuel</b><span>1 Emberwood</span><i>+2 fuel, tapi kayu dinding berkurang</i>';
  list.appendChild(burn);
}

export function updateHud(state, onCraft) {
  buildHud();
  const p = state.player;
  document.getElementById('hud-daynum').textContent = 'DAY ' + state.day + ' / 5';
  document.getElementById('hud-phase').textContent = phaseLabel(state.timeOfDay);
  document.getElementById('bar-hp').style.width = p.hp + '%';
  document.getElementById('bar-hunger').style.width = p.hunger + '%';
  document.getElementById('hp-num').textContent = Math.ceil(p.hp);
  document.getElementById('hunger-num').textContent = Math.ceil(p.hunger);

  const inv = document.getElementById('hud-inv');
  let html = '';
  for (const [k, [label, color]] of Object.entries(INV_LABELS)) {
    html += `<div class="inv-slot"><span class="inv-dot" style="background:${color}"></span><span class="inv-name">${label}</span><b>${state.inv[k] || 0}</b></div>`;
  }
  html += `<div class="inv-slot"><span class="inv-dot" style="background:#ff6a3c">☠</span><span class="inv-name">Wraith dibunuh</span><b>${state.kills}</b></div>`;
  inv.innerHTML = html;

  const craftEl = document.getElementById('hud-craft');
  craftEl.classList.toggle('open', state.craftOpen);
  document.querySelectorAll('.craft-btn').forEach((b) => {
    const key = b.dataset.key;
    const afford = key === 'burn' ? state.inv.wood >= 1 : canAfford(state.inv, RECIPES[key].cost);
    b.classList.toggle('cant', !afford);
    b.onclick = () => onCraft(key);
  });

  const hint = document.getElementById('hud-hint');
  const tgt = p.gatherTarget;
  hint.textContent = tgt
    ? 'E — mengumpulkan… ' + Math.round(p.gatherProg * 100) + '%'
    : 'WASD gerak · E kumpul · SPASI serang · T obor · 1-4 craft · F bakar kayu';

  const logEl = document.getElementById('hud-log');
  logEl.innerHTML = state.log.map((l) => `<div>${l.text}</div>`).join('');

  const center = document.getElementById('hud-center');
  if (state.over === 'won') {
    center.innerHTML = '<div class="end won">RIDGELINE HELD — 5 hari selamat!</div>';
  } else if (state.over === 'lost') {
    center.innerHTML = '<div class="end lost">KAMU TUMBANG — abu menelan Ridge… (R untuk ulang)</div>';
  } else {
    center.innerHTML = '';
  }

  const vg = document.getElementById('hud-vignette');
  vg.style.opacity = p.hurtFlash > 0 ? '0.55' : '0';
}
