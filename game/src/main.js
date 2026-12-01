// main.js — entry point. Reads ?view= (2d-top | 2d-side | 3d-tilt | 3d-top)
// and ?scene= (cover | night | craft | threat). Default load = the normal
// playable game. Staged scenes advance a FIXED number of ticks from a fixed
// state, then render one frame and stop — deterministic screenshots.
import { createState, STAGES } from './state.js';
import { step, craft, burnWood } from './sim.js';
import { buildHud, updateHud } from './hud.js';
import { render2d } from './render2d.js';
import { render2dSide } from './render2d-side.js';
import { render3d } from './render3d.js';

const SEED = 1337;
const params = new URLSearchParams(location.search);
const VIEW = params.get('view') || '2d-top';
const SCENE = params.get('scene') || '';
const STILL = params.get('still') === '1';

const canvas2d = document.getElementById('game');
const canvas3d = document.getElementById('gl');
const ctx = canvas2d.getContext('2d');

let state = SCENE && STAGES[SCENE] ? STAGES[SCENE](SEED) : createState(SEED);

const input = { up: false, down: false, left: false, right: false, gather: false, attack: false };
const keys = {};

function doCraft(key) {
  let msg;
  if (key === 'burn') msg = burnWood(state);
  else msg = craft(state, key);
  if (msg) {
    state.log.push({ text: msg, tick: state.tick });
    if (state.log.length > 4) state.log.shift();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'KeyE') input.gather = true;
  if (e.code === 'Space') { input.attack = true; e.preventDefault(); }
  if (e.code === 'KeyC') state.craftOpen = !state.craftOpen;
  if (e.code === 'KeyT' && state.inv.torch > 0) state.player.torchLit = !state.player.torchLit;
  if (e.code === 'KeyF') doCraft('burn');
  if (e.code === 'Digit1') doCraft('furnace');
  if (e.code === 'Digit2') doCraft('torch');
  if (e.code === 'Digit3') doCraft('wall');
  if (e.code === 'Digit4') doCraft('meal');
  if (e.code === 'KeyR' && state.over) {
    const keepSeed = state.seed;
    state = createState(keepSeed);
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'KeyE') input.gather = false;
  if (e.code === 'Space') input.attack = false;
});
canvas2d.addEventListener('mousedown', (e) => {
  const r = canvas2d.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (1280 / r.width) + state.camX;
  const my = (e.clientY - r.top) * (720 / r.height) + state.camY;
  const w = state.wraiths.find((w2) => w2.hp > 0 && Math.hypot(w2.x - mx, w2.y - my) < 50);
  if (w) { input.attack = true; setTimeout(() => { input.attack = false; }, 120); return; }
  state.clickTarget = { x: mx, y: my };
});

function pollKeys() {
  input.up = !!(keys['KeyW'] || keys['ArrowUp']);
  input.down = !!(keys['KeyS'] || keys['ArrowDown']);
  input.left = !!(keys['KeyA'] || keys['ArrowLeft']);
  input.right = !!(keys['KeyD'] || keys['ArrowRight']);
  // Click-to-move: steer toward the click target until close.
  if (state.clickTarget) {
    const dx = state.clickTarget.x - state.player.x;
    const dy = state.clickTarget.y - state.player.y;
    if (Math.hypot(dx, dy) < 12) state.clickTarget = null;
    else {
      input.right = dx > 8; input.left = dx < -8;
      input.down = dy > 8; input.up = dy < -8;
    }
  }
}

function render() {
  if (VIEW === '3d-tilt' || VIEW === '3d-top') {
    canvas2d.style.display = 'none';
    canvas3d.style.display = 'block';
    render3d(state, canvas3d, VIEW);
  } else {
    canvas3d.style.display = 'none';
    canvas2d.style.display = 'block';
    if (VIEW === '2d-side') render2dSide(ctx, state, 1280, 720);
    else render2d(ctx, state, 1280, 720);
  }
  updateHud(state, doCraft);
}

function frame() {
  pollKeys();
  step(state, input);
  render();
}

// Staged screenshot mode: fixed ticks, one frame, stop. Deterministic.
// The cover keeps the chop going so the gather ring + hint are visible.
if (STILL) {
  const stillInput = { up: false, down: false, left: false, right: false, gather: SCENE === 'cover', attack: false };
  for (let i = 0; i < 150; i++) step(state, stillInput);
  render();
  document.title = 'READY';
} else {
  buildHud();
  let last = 0;
  let acc = 0;
  const STEP_MS = 1000 / 60;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (!last) last = ts;
    let dt = ts - last;
    last = ts;
    if (dt > 250) dt = 250; // clamp: tab-switch spikes never fast-forward the sim
    acc += dt;
    let n = 0;
    while (acc >= STEP_MS && n < 5) { pollKeys(); step(state, input); acc -= STEP_MS; n++; }
    if (n === 5) acc = 0;
    render();
  }
  requestAnimationFrame(loop);
}
