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
      c.fillStyle = "#0a121c"; c.fillRect(bx2, by2, tw + 16, 20);
      c.fillStyle = L.state === "pounce" ? "#ffb3b3" : "#ffe9a8"; c.fillText(label, bx2 + 8, by2 + 15);
      c.fillStyle = "#0a121c"; c.fillRect(bx2, by2 + 23, 64, 9);
      c.fillStyle = "#26313f"; c.fillRect(bx2 + 2, by2 + 25, 60, 5);
      c.fillStyle = "#8dff8a"; c.fillRect(bx2 + 2, by2 + 25, 60 * ((L.hp || 3) / 3), 5);
      c.fillStyle = "#fff"; c.font = "bold 9px system-ui"; c.fillText("HP", bx2 + 68, by2 + 31);
    }
  });
  // avalanche: a real tumbling mass — snow boulders, dark rocks, dust cloud
  const A = w.avalanche;
  if (A.warn > 0) { c.fillStyle = "rgba(255,80,60,0.9)"; c.font = "bold 22px system-ui"; c.fillText("⚠ RUMBLE — AVALANCHE COMING!", 250, 120); }
  if (A.active) {
    const ax = A.x - cam.x, ay = A.y - cam.y;
    // powder dust cloud trailing behind / below the mass
    c.fillStyle = "rgba(245,250,255,0.55)";
    for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(ax - 60 + i * 26, ay + 44 + Math.sin(i * 2.3) * 12, 34 + (i % 3) * 10, 20 + (i % 2) * 7, 0, 0, 7); c.fill(); }
    c.fillStyle = "rgba(230,240,250,0.75)";
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(ax - 30 + i * 30, ay + 74, 26, 13, 0, 0, 7); c.fill(); }
    // motion streaks above the mass (falling direction)
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 3;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(ax - 70 + i * 28, ay - 78 - (i % 3) * 14); c.lineTo(ax - 62 + i * 28, ay - 34 - (i % 3) * 10); c.stroke(); }
    // snow boulders (deterministic pseudo-random sizes/offsets)
    for (let i = 0; i < 13; i++) {
      const bx2 = ax - 84 + ((i * 53) % 168), by2 = ay - 30 + ((i * 37) % 62), br = 13 + ((i * 29) % 17);
      c.fillStyle = i % 3 === 2 ? "#c9d8e8" : "#f7fbff";
      c.beginPath(); c.arc(bx2, by2, br, 0, 7); c.fill();
      c.strokeStyle = "#8fa5bd"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "rgba(160,185,210,0.7)"; c.beginPath(); c.arc(bx2 + br * 0.3, by2 + br * 0.35, br * 0.45, 0, 7); c.fill();
    }
    // dark rocks mixed into the slide
    c.fillStyle = "#4c5a6e";
    for (let i = 0; i < 5; i++) {
      const rx = ax - 66 + ((i * 67) % 140), ry = ay - 18 + ((i * 41) % 48), rs = 8 + ((i * 13) % 7);
      c.beginPath(); c.moveTo(rx - rs, ry + rs * 0.6); c.lineTo(rx - rs * 0.2, ry - rs); c.lineTo(rx + rs, ry - rs * 0.3); c.lineTo(rx + rs * 0.6, ry + rs * 0.7); c.closePath(); c.fill();
    }
    c.fillStyle = "rgba(10,18,28,0.88)"; c.fillRect(ax - 62, ay + 92, 124, 22);
    c.fillStyle = "#ffb3b3"; c.font = "bold 15px system-ui"; c.fillText("AVALANCHE!", ax - 52, ay + 108);
  }
  // player: orange parka — the warm accent
  const px = g.px - cam.x, py = g.py - cam.y;
  c.fillStyle = "rgba(0,0,0,0.2)"; c.beginPath(); c.ellipse(px, py + 15, 13, 5, 0, 0, 7); c.fill();
  c.fillStyle = "#ff7a26"; c.fillRect(px - 10, py - 8, 20, 22);
  c.fillStyle = "#ffd9a8"; c.beginPath(); c.arc(px, py - 15, 8, 0, 7); c.fill();
  c.fillStyle = "#33404f"; c.fillRect(px - 9, py - 23, 18, 6);
  if (g.hasAxe) { c.strokeStyle = "#8a5a33"; c.lineWidth = 4; c.beginPath(); c.moveTo(px + 10, py); c.lineTo(px + 20, py - 10); c.stroke(); }
  // YOU label: fully opaque pill above the head, drawn last so no tree/structure covers it
  c.fillStyle = "#0a121c"; c.fillRect(px - 24, py - 56, 48, 18);
  c.fillStyle = "#ffd23f"; c.font = "bold 12px system-ui"; c.fillText("YOU", px - 13, py - 43);
  c.font = "bold 11px system-ui"; const sub = g.hasAxe ? "parka + stone axe" : "parka · bare hands", sw = c.measureText(sub).width;
  c.fillStyle = "#e6eef6"; c.fillRect(px - 44 - 3, py + 22, sw + 6, 14);
  c.fillStyle = "#12202e"; c.fillText(sub, px - 44, py + 32);
}
function lab(c, x, y, txt) { // structure label on a FULLY opaque pill: never covered, stays readable at night
  c.font = "bold 11px system-ui"; const tw = c.measureText(txt).width;
  c.fillStyle = "#e6eef6"; c.fillRect(x - 3, y - 10, tw + 6, 14);
  c.fillStyle = "#12202e"; c.fillText(txt, x, y);
}
function drawStructures(c, g, cam) {
  const bx = 180 + (g.campShift || 0) - cam.x, by = 1240 - cam.y;
  const flick = Math.sin(performance.now() / 90) * 2;
  if (g.built.includes("fire")) {
    // stone ring
    c.fillStyle = "#7e8ea3"; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(bx - 18 + i * 6, by + 7 - Math.abs(i - 3) * 1.6, 3.6, 0, 7); c.fill(); }
    // crossed log stack
    c.save(); c.translate(bx, by + 4); c.rotate(0.5); c.fillStyle = "#6b4a2c"; c.fillRect(-15, -3, 30, 6); c.fillStyle = "#8a6238"; c.fillRect(-15, -3, 30, 2.4); c.restore();
    c.save(); c.translate(bx, by + 4); c.rotate(-0.5); c.fillStyle = "#5d3f24"; c.fillRect(-15, -3, 30, 6); c.fillStyle = "#7d562e"; c.fillRect(-15, -3, 30, 2.4); c.restore();
    c.fillStyle = "#a9805a"; c.beginPath(); c.arc(bx - 13, by + 4, 3, 0, 7); c.fill(); c.beginPath(); c.arc(bx + 13, by + 4, 3, 0, 7); c.fill();
    // tongue-shaped flames: outer orange, mid gold, inner pale — teardrops, not circles
    const flame = (w2, h2, col, dx) => { c.fillStyle = col; c.beginPath(); c.moveTo(bx + dx, by + 3 - h2); c.bezierCurveTo(bx + dx + w2, by - h2 * 0.35, bx + dx + w2 * 0.55, by + 2, bx + dx, by + 3); c.bezierCurveTo(bx + dx - w2 * 0.55, by + 2, bx + dx - w2, by - h2 * 0.35, bx + dx, by + 3 - h2); c.fill(); };
    flame(11, 27 + flick * 2, "#ff7a26", 0); flame(7.5, 19 + flick, "#ffb02e", 1.5); flame(4, 11 + flick, "#fff3b0", -0.5);
    lab(c, bx - 27, by + 34, "CAMPFIRE");
  }
  if (g.built.includes("windbreak")) {
    // wooden stake fence: vertical planks, diagonal brace, angled ground stakes
    const fx = bx + 52, fy = by - 28;
    c.strokeStyle = "#5d3f24"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(fx - 2, fy + 30); c.lineTo(fx - 9, fy + 40); c.moveTo(fx + 62, fy + 30); c.lineTo(fx + 69, fy + 40); c.stroke();
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i % 2 ? "#8a6238" : "#77552f"; c.fillRect(fx + i * 13, fy + (i % 2) * 3, 11, 30 - (i % 2) * 3);
      c.fillStyle = "#e8eef4"; c.fillRect(fx + i * 13, fy + (i % 2) * 3, 11, 3); // snow cap
    }
    c.save(); c.translate(fx + 31, fy + 15); c.rotate(0.62); c.fillStyle = "#6b4a2c"; c.fillRect(-36, -3, 72, 6); c.restore();
    c.fillStyle = "#4c3820"; c.fillRect(fx, fy + 8, 64, 3);
    lab(c, bx + 44, by + 22, "WINDBREAK");
  }
  if (g.built.includes("tent")) {
    const tx = bx + 180, ty = by + 8;
    // fur tent: solid triangle body, darker seams, fur speckle, door, apex pole
    c.fillStyle = "#a9805a"; c.beginPath(); c.moveTo(tx, ty - 36); c.lineTo(tx + 46, ty); c.lineTo(tx - 46, ty); c.closePath(); c.fill();
    c.strokeStyle = "#6e5233"; c.lineWidth = 2; c.stroke();
    c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.moveTo(tx, ty - 36); c.lineTo(tx + 13, ty - 20); c.lineTo(tx - 13, ty - 20); c.closePath(); c.fill(); // snow cap
    c.strokeStyle = "rgba(110,82,51,0.65)"; c.lineWidth = 1.4;
    for (let i = 0; i < 8; i++) { const sx = tx - 30 + ((i * 17) % 58), sy = ty - 16 + ((i * 11) % 12); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 5, sy + 2.4); c.stroke(); } // fur strokes
    c.strokeStyle = "#6e5233"; c.beginPath(); c.moveTo(tx - 30, ty - 12); c.lineTo(tx + 30, ty - 12); c.stroke(); // seam
    c.fillStyle = "#3d2c1a"; c.beginPath(); c.moveTo(tx, ty - 19); c.lineTo(tx + 11, ty); c.lineTo(tx - 11, ty); c.closePath(); c.fill(); // door
    c.strokeStyle = "#5d3f24"; c.lineWidth = 3; c.beginPath(); c.moveTo(tx, ty - 36); c.lineTo(tx, ty - 44); c.stroke();
    lab(c, bx + 152, by + 26, "FUR TENT");
  }
  if (g.built.includes("lantern")) { c.fillStyle = "#8fe8ff"; c.fillRect(bx + 306, by - 22, 12, 18); c.strokeStyle = "#dffaff"; c.lineWidth = 1.6; c.strokeRect(bx + 306, by - 22, 12, 18); const gr = c.createRadialGradient(bx + 312, by - 12, 2, bx + 312, by - 12, 52); gr.addColorStop(0, "rgba(160,240,255,0.55)"); gr.addColorStop(1, "rgba(160,240,255,0)"); c.fillStyle = gr; c.beginPath(); c.arc(bx + 312, by - 12, 52, 0, 7); c.fill(); lab(c, bx + 282, by + 18, "ICE LANTERN"); }
}
export function drawSkyFx(c, g, w, night) {
  if (night) {
    c.fillStyle = "rgba(38,22,74,0.52)"; c.fillRect(0, 0, 1280, 720);
    // campfire light: warm radial glow around the fire & the player beside it,
    // then a vignette so the frame edges fall darker than the firelit camp
    const camX = Math.max(0, Math.min(w.W - 1280, g.px - (g.camOX || 300)));
    const camY = Math.max(0, Math.min(w.H - 720, g.py - (g.camOY || 480)));
    const fx2 = 180 + (g.campShift || 0) - camX, fy2 = 1240 - camY;
    if (g.built.includes("fire")) {
      // finely stepped flat-alpha rings: smooth warm falloff, few unique colours
      for (let r = 264; r >= 24; r -= 20) {
        const a = (0.30 * Math.pow(1 - r / 288, 1.4)).toFixed(3);
        c.fillStyle = "rgba(255," + Math.round(120 + (264 - r) * 0.35) + ",40," + a + ")";
        c.beginPath(); c.arc(fx2, fy2, r, 0, 7); c.fill();
      }
      const px2 = g.px - camX, py2 = g.py - camY;
      for (let r = 108; r >= 28; r -= 20) {
        const a = (0.16 * Math.pow(1 - r / 128, 1.3)).toFixed(3);
        c.fillStyle = "rgba(255,175,85," + a + ")";
        c.beginPath(); c.arc(px2, py2, r, 0, 7); c.fill();
      }
    }
    // vignette: finely stepped flat-alpha frame strokes, edges darkest
    for (let i = 0; i < 8; i++) {
      const lw = 16 + i * 26, a = (0.30 - i * 0.038).toFixed(3);
      c.strokeStyle = "rgba(6,6,22," + a + ")"; c.lineWidth = 16;
      const off = 8 + i * 26;
      c.strokeRect(off, off, 1280 - off * 2, 720 - off * 2);
    }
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
