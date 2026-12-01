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
  c.font = "bold 15px system-ui"; c.fillText("LOW CAMP · 2 400 m", 150 - cam.x, H - 110 - cam.y);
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
  // leopards: ~40% larger, bright fur, bold rosettes, dark outline, name + HP
  w.leopards.forEach((L, li) => {
    const lx = X(L), ly = Y(L);
    c.strokeStyle = "#3a2c18"; c.lineWidth = 5; c.beginPath(); c.moveTo(lx - 24, ly); c.quadraticCurveTo(lx - 42, ly - 16, lx - 36, ly + 8); c.stroke();
    c.fillStyle = "#f4ead2"; c.strokeStyle = "#3a2c18"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(lx, ly, 24, 11, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(lx + 26, ly - 8, 9, 0, 7); c.fill(); c.stroke();
    c.fillStyle = "#2e2113"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(lx - 18 + (i % 5) * 9, ly - 4 + Math.floor(i / 5) * 8, 2.8, 0, 7); c.fill(); }
    c.fillStyle = "#241a0e"; c.beginPath(); c.arc(lx + 23, ly - 12, 2.2, 0, 7); c.fill(); c.beginPath(); c.arc(lx + 30, ly - 12, 2.2, 0, 7); c.fill();
    c.fillStyle = "#ffcf3f"; c.beginPath(); c.arc(lx + 27, ly - 8, 2, 0, 7); c.fill();
    c.strokeStyle = "#3a2c18"; c.lineWidth = 3; c.beginPath(); c.moveTo(lx - 14, ly + 10); c.lineTo(lx - 14, ly + 17); c.moveTo(lx + 12, ly + 10); c.lineTo(lx + 12, ly + 17); c.stroke();
    if (li === 0) {
      const label = L.state === "pounce" ? "SNOW LEOPARD — POUNCES!" : "SNOW LEOPARD";
      c.font = "bold 12px system-ui"; const tw = c.measureText(label).width;
      const bx2 = Math.max(6, Math.min(1280 - tw - 22, lx - tw / 2 - 8)), by2 = ly - 52;
      c.fillStyle = "rgba(10,18,28,0.85)"; c.fillRect(bx2, by2, tw + 16, 20);
      c.fillStyle = L.state === "pounce" ? "#ffb3b3" : "#ffe9a8"; c.fillText(label, bx2 + 8, by2 + 15);
      c.fillStyle = "rgba(10,18,28,0.85)"; c.fillRect(bx2, by2 + 23, 64, 9);
      c.fillStyle = "#26313f"; c.fillRect(bx2 + 2, by2 + 25, 60, 5);
      c.fillStyle = "#8dff8a"; c.fillRect(bx2 + 2, by2 + 25, 60 * ((L.hp || 3) / 3), 5);
      c.fillStyle = "#fff"; c.font = "bold 9px system-ui"; c.fillText("HP", bx2 + 68, by2 + 31);
    }
  });
  // avalanche
  const A = w.avalanche;
  if (A.warn > 0) { c.fillStyle = "rgba(255,80,60,0.9)"; c.font = "bold 22px system-ui"; c.fillText("⚠ RUMBLE — AVALANCHE COMING!", 250, 120); }
  if (A.active) { c.fillStyle = "rgba(245,250,255,0.92)"; c.beginPath(); c.ellipse(A.x - cam.x, A.y - cam.y, 150, 90, 0, 0, 7); c.fill(); c.fillStyle = "#5b6b82"; c.font = "bold 16px system-ui"; c.fillText("AVALANCHE!", A.x - 52 - cam.x, A.y - cam.y); }
  // player: orange parka — the warm accent
  const px = g.px - cam.x, py = g.py - cam.y;
  c.fillStyle = "rgba(0,0,0,0.2)"; c.beginPath(); c.ellipse(px, py + 15, 13, 5, 0, 0, 7); c.fill();
  c.fillStyle = "#ff7a26"; c.fillRect(px - 10, py - 8, 20, 22);
  c.fillStyle = "#ffd9a8"; c.beginPath(); c.arc(px, py - 15, 8, 0, 7); c.fill();
  c.fillStyle = "#33404f"; c.fillRect(px - 9, py - 23, 18, 6);
  if (g.hasAxe) { c.strokeStyle = "#8a5a33"; c.lineWidth = 4; c.beginPath(); c.moveTo(px + 10, py); c.lineTo(px + 20, py - 10); c.stroke(); }
  // YOU label: opaque pill above the head, drawn last so no tree/structure covers it
  c.fillStyle = "rgba(10,18,28,0.88)"; c.fillRect(px - 24, py - 56, 48, 18);
  c.fillStyle = "#ffd23f"; c.font = "bold 12px system-ui"; c.fillText("YOU", px - 13, py - 43);
  c.font = "bold 11px system-ui"; const sub = g.hasAxe ? "parka + stone axe" : "parka · bare hands", sw = c.measureText(sub).width;
  c.fillStyle = "rgba(230,238,246,0.85)"; c.fillRect(px - 44 - 3, py + 22, sw + 6, 14);
  c.fillStyle = "#12202e"; c.fillText(sub, px - 44, py + 32);
}
function lab(c, x, y, txt) { // structure label on an opaque pill: never covered by trees/berries behind it
  c.font = "bold 11px system-ui"; const tw = c.measureText(txt).width;
  c.fillStyle = "rgba(230,238,246,0.88)"; c.fillRect(x - 3, y - 10, tw + 6, 14);
  c.fillStyle = "#12202e"; c.fillText(txt, x, y);
}
function drawStructures(c, g, cam) {
  const bx = 180 + (g.campShift || 0) - cam.x, by = 1240 - cam.y;
  if (g.built.includes("fire")) { c.fillStyle = "#ff8c2e"; c.beginPath(); c.arc(bx, by, 15 + Math.sin(performance.now() / 90) * 3, 0, 7); c.fill(); c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(bx, by, 8, 0, 7); c.fill(); lab(c, bx - 26, by + 32, "CAMPFIRE"); }
  if (g.built.includes("windbreak")) { c.fillStyle = "#7e8ea3"; c.fillRect(bx + 50, by - 26, 64, 30); lab(c, bx + 38, by + 20, "STONE WINDBREAK"); }
  if (g.built.includes("tent")) { c.fillStyle = "#a9805a"; c.beginPath(); c.moveTo(bx + 180, by - 34); c.lineTo(bx + 226, by + 8); c.lineTo(bx + 134, by + 8); c.closePath(); c.fill(); lab(c, bx + 158, by + 24, "FUR TENT"); }
  if (g.built.includes("lantern")) { c.fillStyle = "#8fe8ff"; c.fillRect(bx + 260, by - 22, 12, 18); const gr = c.createRadialGradient(bx + 266, by - 12, 2, bx + 266, by - 12, 52); gr.addColorStop(0, "rgba(160,240,255,0.55)"); gr.addColorStop(1, "rgba(160,240,255,0)"); c.fillStyle = gr; c.beginPath(); c.arc(bx + 266, by - 12, 52, 0, 7); c.fill(); lab(c, bx + 230, by + 16, "ICE LANTERN"); }
}
export function drawSkyFx(c, g, w, night) {
  if (night) {
    c.fillStyle = "rgba(38,22,74,0.52)"; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#f4eeda"; c.beginPath(); c.arc(928, 108, 42, 0, 7); c.fill();
    c.fillStyle = "rgba(38,22,74,0.9)"; c.beginPath(); c.arc(910, 98, 38, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "bold 14px system-ui"; c.fillText("BIG MOON — Night " + g.day + " of 7 · leopards hunt", 585, 172);
  } else {
    c.fillStyle = "rgba(255,255,240,0.10)"; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = "#fff7cc"; c.beginPath(); c.arc(918, 104, 27, 0, 7); c.fill();
    // label left of the sun disc, clear of the inventory panel (x>=1000)
    c.fillStyle = "rgba(255,247,204,0.9)"; c.fillRect(786, 134, 112, 18);
    c.fillStyle = "#8a6d1f"; c.font = "bold 12px system-ui"; c.fillText("SUN — daytime", 792, 148);
  }
  // slanted wind-blown snow
  c.fillStyle = "rgba(255,255,255,0.9)";
  for (const s of w.snow) { c.fillRect(s.x, s.y, s.s * 2.2, s.s); }
  if (g.hitFlash > 0) { c.fillStyle = "rgba(255,40,30," + Math.min(0.45, g.hitFlash) + ")"; c.fillRect(0, 0, 1280, 720); c.fillStyle = "#fff"; c.font = "bold 30px system-ui"; c.fillText("HIT! −12 HEALTH", 520, 290); }
}
