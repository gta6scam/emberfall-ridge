// HOWLPEAK audio.js — original WebAudio synth: wind, ice cracks, chimes. No external assets.
let ctx = null, windGain = null;
export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 480; f.Q.value = 0.6;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    src.connect(f); f.connect(windGain); windGain.connect(ctx.destination); src.start();
  } catch (e) { /* audio optional */ }
}
export function setWind(night) { if (windGain && ctx) windGain.gain.setTargetAtTime(night ? 0.09 : 0.05, ctx.currentTime, 0.4); }
export function blip(freq, dur, type, vol) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || "sine"; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
export const sfx = {
  gather: () => blip(660, 0.12, "triangle", 0.10),
  crack: () => { blip(180, 0.2, "sawtooth", 0.06); blip(1250, 0.08, "square", 0.04); },
  craft: () => { blip(523, 0.12, "triangle", 0.12); setTimeout(() => blip(784, 0.16, "triangle", 0.12), 90); },
  hit: () => blip(110, 0.25, "sawtooth", 0.16),
  rumble: () => blip(52, 0.7, "sine", 0.22),
};
