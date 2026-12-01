// HOWLPEAK render.js — canvas drawing: altitude bands, pines, ravine, entities
export function drawWorld(c, g, w, cam) {
  const { W, H } = w;
  // altitude contour bands (slope ribbons)
  const bands = ["#dfe9f2", "#cfdce9", "#bccfe0", "#a9c0d4", "#97b0c8"];
  for (let i = 0; i < 5; i++) {
    c.fillStyle = bands[i];
    c.fillRect(0, (H / 5) * i - cam.y, W, H / 5 + 2);
    c.strokeStyle = "rgba(70,90,120,0.25)"; c.lineWidth = 2; c.beginPath();
    for (let x = 0; x <= W; x += 40) { const y = (H / 5) * i + Math.sin(x * 0.01 + i * 2) * 14 - cam.y; x === 0 ? c.moveTo(x - cam.x, y) : c.lineTo(x - cam.x, y); }
    c.stroke();
  }
  c.fillStyle = "rgba(255,255,255,0.5)";
  c.font = "bold 15px system-ui"; c.fillText("LOW CAMP · 2 400 m", 30 - cam.x, H - 60 - cam.y);
  c.fillText("HOWLPEAK SUMMIT · 3 900 m — RICH CRYSTAL ZONE", 700 - cam.x, 90 - cam.y);
  // ravine
  c.fillStyle = "#5b6b82"; c.fillRect(0, w.ravineY - 26 - cam.y, W, 52);
  c.fillStyle = "#39465c"; c.fillRect(0, w.ravineY - 8 - cam.y, W, 16);
  if (g.bridgeBuilt) {
    c.fillStyle = "#8a5a33"; c.fillRect(g.px - 16 - cam.x, w.ravineY - 30 - cam.y, 32, 60);
    c.strokeStyle = "#d8c9a3"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(g.px - 16 - cam.x, w.ravineY - 30 - cam.y); c.lineTo(g.px - 16 - cam.x, w.ravineY + 30 - cam.y);
    c.moveTo(g.px + 16 - cam.x, w.ravineY - 30 - cam.y); c.lineTo(g.px + 16 - cam.x, w.ravineY + 30 - cam.y); c.stroke();
    c.fillStyle = "#fff"; c.font = "bold 12px system-ui"; c.fillText("ROPE BRIDGE", g.px - 38 - cam.x, w.ravineY - 40 - cam.y);
  } else {
    c.fillStyle = "#ffe9a8"; c.font = "bold 13px system-ui";
    c.fillText("RAVINE — build a ROPE BRIDGE to cross", 480 - cam.x, w.ravineY - 38 - cam.y);
  }
  const X = (o) => o.x - cam.x, Y = (o) => o.y - cam.y;
  for (const s of w.stones) { c.fillStyle = "#7e8ea3"; c.beginPath(); c.ellipse(X(s), Y(s), s.r, s.r * 0.7, 0, 0, 7); c.fill(); }
  for (const b of w.berries) { if (b.taken) continue; c.fillStyle = "#7a4fd0"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(X(b) + (i % 3 - 1) * 6, Y(b) + Math.floor(i / 3) * 6, 3.4, 0, 7); c.fill(); } c.strokeStyle = "#3f7a3a"; c.strokeRect(X(b) - 8, Y(b) - 8, 16, 16); }
  for (const cr of w.crystals) { if (cr.taken) continue; c.fillStyle = "#8fe8ff"; c.beginPath(); c.moveTo(X(cr), Y(cr) - 14); c.lineTo(X(cr) + 8, Y(cr) + 8); c.lineTo(X(cr) - 8, Y(cr) + 8); c.closePath(); c.fill(); c.strokeStyle = "#dffaff"; c.stroke(); }
  for (const t of w.trees) {
    c.fillStyle = "#6b4a2c"; c.fillRect(X(t) - 3, Y(t), 6, 14);
    c.fillStyle = "#2e6b4f"; c.beginPath(); c.moveTo(X(t), Y(t) - t.r - 16); c.lineTo(X(t) + t.r, Y(t) + 4); c.lineTo(X(t) - t.r, Y(t) + 4); c.closePath(); c.fill();
    c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.moveTo(X(t), Y(t) - t.r - 16); c.lineTo(X(t) + t.r * 0.45, Y(t) - t.r * 0.3); c.lineTo(X(t) - t.r * 0.45, Y(t) - t.r * 0.3); c.closePath(); c.fill();
  }
  for (const gt of w.goats) { c.fillStyle = "#e8e2d4"; c.fillRect(X(gt) - 11, Y(gt) - 7, 22, 13); c.fillRect(X(gt) + 9, Y(gt) - 13, 9, 9); c.strokeStyle = "#8a7a5c"; c.beginPath(); c.moveTo(X(gt) + 12, Y(gt) - 13); c.lineTo(X(gt) + 16, Y(gt) - 19); c.stroke(); }
  // built structures near player start
  drawStructures(c, g, cam);
  // leopards: spotted rosettes, stalking pose
  for (const L of w.leopards) {
    c.fillStyle = "#e6ddc8"; c.fillRect(X(L) - 17, Y(L) - 8, 34, 15);
    c.fillRect(X(L) + 14, Y(L) - 14, 12, 11);
    c.fillStyle = "#4a3b28"; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(X(L) - 12 + i * 5, Y(L) - 2 + (i % 2) * 5, 2.2, 0, 7); c.fill(); }
    c.strokeStyle = "#e6ddc8"; c.lineWidth = 4; c.beginPath(); c.moveTo(X(L) - 17, Y(L)); c.quadraticCurveTo(X(L) - 30, Y(L) - 12, X(L) - 26, Y(L) + 6); c.stroke();
    c.fillStyle = "#ffcf3f"; c.beginPath(); c.arc(X(L) + 21, Y(L) - 9, 2.4, 0, 7); c.fill();
    c.fillStyle = "#ffb3b3"; c.font = "bold 11px system-ui"; c.fillText(L.state === "pounce" ? "SNOW LEOPARD POUNCES!" : "snow leopard stalking", X(L) - 44, Y(L) - 24);
  }
  // avalanche
  const A = w.avalanche;
  if (A.warn > 0) { c.fillStyle = "rgba(255,80,60,0.9)"; c.font = "bold 22px system-ui"; c.fillText("⚠ RUMBLE — AVALANCHE COMING! MOVE SIDEWAYS!", 330, 120); }
  if (A.active) { c.fillStyle = "rgba(245,250,255,0.92)"; c.beginPath(); c.ellipse(A.x - cam.x, A.y - cam.y, 150, 90, 0, 0, 7); c.fill(); c.fillStyle = "#5b6b82"; c.font = "bold 16px system-ui"; c.fillText("AVALANCHE!", A.x - 52 - cam.x, A.y - cam.y); }
  // player: orange parka — the warm accent
  const px = g.px - cam.x, py = g.py - cam.y;
  c.fillStyle = "rgba(0,0,0,0.2)"; c.beginPath(); c.ellipse(px, py + 15, 13, 5, 0, 0, 7); c.fill();
  c.fillStyle = "#ff7a26"; c.fillRect(px - 10, py - 8, 20, 22);
  c.fillStyle = "#ffd9a8"; c.beginPath(); c.arc(px, py - 15, 8, 0, 7); c.fill();
  c.fillStyle = "#33404f"; c.fillRect(px - 9, py - 23, 18, 6);
  if (g.hasAxe) { c.strokeStyle = "#8a5a33"; c.lineWidth = 4; c.beginPath(); c.moveTo(px + 10, py); c.lineTo(px + 20, py - 10); c.stroke(); }
  c.fillStyle = "#12202e"; c.font = "bold 12px system-ui"; c.fillText("YOU · parka + " + (g.hasAxe ? "stone axe" : "bare hands"), px - 46, py + 32);
}
function drawStructures(c, g, cam) {
  const bx = 180 - cam.x, by = 1240 - cam.y;
  if (g.built.includes("fire")) { c.fillStyle = "#ff8c2e"; c.beginPath(); c.arc(bx, by, 15 + Math.sin(performance.now() / 90) * 3, 0, 7); c.fill(); c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(bx, by, 8, 0, 7); c.fill(); c.fillStyle = "#12202e"; c.font = "bold 11px system-ui"; c.fillText("CAMPFIRE", bx - 26, by + 32); }
  if (g.built.includes("windbreak")) { c.fillStyle = "#7e8ea3"; c.fillRect(bx + 50, by - 26, 64, 30); c.fillStyle = "#12202e"; c.font = "bold 11px system-ui"; c.fillText("STONE WINDBREAK", bx + 38, by + 20); }
  if (g.built.includes("tent")) { c.fillStyle = "#a9805a"; c.beginPath(); c.moveTo(bx + 150, by - 34); c.lineTo(bx + 196, by + 8); c.lineTo(bx + 104, by + 8); c.closePath(); c.fill(); c.fillStyle = "#12202e"; c.font = "bold 11px system-ui"; c.fillText("FUR TENT", bx + 128, by + 24); }
  if (g.built.includes("lantern")) { c.fillStyle = "#8fe8ff"; c.fillRect(bx + 230, by - 22, 12, 18); const gr = c.createRadialGradient(bx + 236, by - 12, 2, bx + 236, by - 12, 52); gr.addColorStop(0, "rgba(160,240,255,0.55)"); gr.addColorStop(1, "rgba(160,240,255,0)"); c.fillStyle = gr; c.beginPath(); c.arc(bx + 236, by - 12, 52, 0, 7); c.fill(); c.fillStyle = "#12202e"; c.font = "bold 11px system-ui"; c.fillText("ICE LANTERN", bx + 200, by + 16); }
}
export function drawSkyFx(c, g, w, night) {
  if (night) {
    c.fillStyle = "rgba(38,22,74,0.52)"; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#f4eeda"; c.beginPath(); c.arc(928, 108, 42, 0, 7); c.fill();
    c.fillStyle = "rgba(38,22,74,0.9)"; c.beginPath(); c.arc(910, 98, 38, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "bold 14px system-ui"; c.fillText("BIG MOON — Night " + g.day + " of 7 · leopards hunt now", 700, 172);
  } else {
    c.fillStyle = "rgba(255,255,240,0.10)"; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#fff7cc"; c.beginPath(); c.arc(918, 104, 27, 0, 7); c.fill();
    c.fillStyle = "#8a6d1f"; c.font = "bold 12px system-ui"; c.fillText("SUN — daytime", 866, 148);
  }
  // slanted wind-blown snow
  c.fillStyle = "rgba(255,255,255,0.9)";
  for (const s of w.snow) { c.fillRect(s.x, s.y, s.s * 2.2, s.s); }
  if (g.hitFlash > 0) { c.fillStyle = "rgba(255,40,30," + Math.min(0.45, g.hitFlash) + ")"; c.fillRect(0, 0, 1280, 720); c.fillStyle = "#fff"; c.font = "bold 30px system-ui"; c.fillText("HIT! −12 HEALTH", 520, 330); }
}
