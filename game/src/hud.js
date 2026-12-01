// HOWLPEAK hud.js — HUD bars, inventory, craft menu, banners
import { RECIPES } from "./state.js";
function bar(c, x, y, w, v, col, label) {
  c.fillStyle = "rgba(10,18,28,0.78)"; c.fillRect(x - 4, y - 16, w + 8, 38);
  c.fillStyle = "#fff"; c.font = "bold 12px system-ui"; c.fillText(label, x, y - 3);
  c.fillStyle = "#26313f"; c.fillRect(x, y + 2, w, 10);
  c.fillStyle = col; c.fillRect(x, y + 2, w * Math.max(0, Math.min(1, v / 100)), 10);
  c.fillStyle = "#fff"; c.font = "bold 11px system-ui"; c.fillText(Math.round(v) + "", x + w + 8, y + 12);
}
export function drawHud(c, g, night) {
  c.fillStyle = "rgba(10,18,28,0.85)"; c.fillRect(0, 0, 1280, 54);
  c.fillStyle = "#ffd23f"; c.font = "bold 24px system-ui"; c.fillText("▲ HOWLPEAK", 16, 36);
  c.fillStyle = "#fff"; c.font = "bold 15px system-ui";
  const hh = Math.floor(g.time * 24), mm = Math.floor((g.time * 24 - hh) * 60);
  const clock = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
  c.fillText((night ? "☾ NIGHT " : "☀ DAY ") + g.day + " / 7 · " + clock + " · Survive 7 Summit Nights", 300, 36);
  c.fillText(g.message, 700, 36);
  bar(c, 18, 86, 170, g.health, "#ff5252", "♥ HEALTH");
  bar(c, 18, 128, 170, g.hunger, "#ffb02e", "● HUNGER");
  bar(c, 18, 170, 170, g.warmth, "#4fc3ff", "▲ WARMTH " + (night ? "(falling!)" : ""));
  // inventory panel (grows when crafted gear joins the pack)
  const items = [["Pine Log", g.inv.log], ["Stone", g.inv.stone], ["Ice Crystal", g.inv.crystal], ["Mtn Berries", g.inv.berry], ["Goat Meat", g.inv.meat]];
  if (g.hasAxe) items.push(["Stone Axe", "✔"]);
  if (g.built.includes("lantern")) items.push(["Ice Lantern", "✔ NEW"]);
  c.fillStyle = "rgba(10,18,28,0.82)"; c.fillRect(1000, 62, 264, 40 + items.length * 17);
  c.fillStyle = "#ffd23f"; c.font = "bold 14px system-ui"; c.fillText("INVENTORY", 1014, 84);
  c.fillStyle = "#fff"; c.font = "bold 13px system-ui";
  items.forEach((it, i) => c.fillText(it[0] + ": " + it[1], 1014, 106 + i * 17));
  if (g.sceneBanner) {
    const b = g.sceneBanner, bw = 500, bh = b.progress != null ? 56 : 46;
    c.fillStyle = "rgba(10,18,28,0.85)"; c.fillRect(390, 62, bw, bh);
    c.fillStyle = b.col || "#8dff8a"; c.font = "bold 16px system-ui"; c.fillText(b.title, 406, 86);
    if (b.progress != null) {
      c.fillStyle = "#26313f"; c.fillRect(406, 96, 300, 9);
      c.fillStyle = "#8dff8a"; c.fillRect(406, 96, 300 * b.progress, 9);
      c.fillStyle = "#fff"; c.font = "bold 13px system-ui"; c.fillText(b.sub, 716, 105);
    } else if (b.sub) { c.fillStyle = "#dfe9f2"; c.font = "12px system-ui"; c.fillText(b.sub, 406, 106); }
  } else if (g.gatheredFlash) { c.fillStyle = "rgba(10,18,28,0.8)"; c.fillRect(452, 62, 300, 26); c.fillStyle = "#8dff8a"; c.font = "bold 15px system-ui"; c.fillText("Collected: " + g.gatheredFlash, 462, 80); }
  c.fillStyle = "rgba(10,18,28,0.75)"; c.fillRect(16, 660, 880, 44);
  c.fillStyle = "#fff"; c.font = "13px system-ui";
  c.fillText("WASD/Arrows move · E gather / hunt · F eat berries · C craft menu · 1-6 craft · Wood: burn for warmth OR save for the rope bridge", 26, 687);
  if (g.built.length) {
    // right-aligned opaque pill, fully on-screen: never clipped, never under a tree
    c.font = "bold 12px system-ui"; const bt = "Built: " + g.built.join(" · "), bw2 = c.measureText(bt).width;
    const bx3 = 1280 - bw2 - 30;
    c.fillStyle = "#0a121c"; c.fillRect(bx3 - 7, 646, bw2 + 14, 22);
    c.fillStyle = "#ffe9a8"; c.fillText(bt, bx3, 662);
  }
  if (g.craftOpen) drawCraft(c, g);
  if (g.over) banner(c, "#ff5252", "THE MOUNTAIN TOOK YOU — Night " + g.day + ". Press R to try again.");
  if (g.won) banner(c, "#8dff8a", "★ YOU SURVIVED 7 SUMMIT NIGHTS ON HOWLPEAK!");
}
function banner(c, col, txt) { c.fillStyle = "rgba(8,10,20,0.88)"; c.fillRect(190, 300, 900, 90); c.fillStyle = col; c.font = "bold 25px system-ui"; c.fillText(txt, 220, 355); }
export function drawCraft(c, g) {
  // panel starts at y=168 so its top edge stays clear of the SUN pill (y 134-152)
  c.fillStyle = "rgba(10,16,26,0.94)"; c.fillRect(330, 168, 620, 392);
  c.strokeStyle = "#ffd23f"; c.lineWidth = 3; c.strokeRect(330, 168, 620, 392);
  c.fillStyle = "#ffd23f"; c.font = "bold 22px system-ui"; c.fillText("CRAFT — press number key", 360, 210);
  c.font = "14px system-ui";
  RECIPES.forEach((r, i) => {
    const cost = Object.entries(r.cost).map(([k, v]) => k + "×" + v).join(" ");
    const can = Object.entries(r.cost).every(([k, v]) => g.inv[k] >= v);
    c.fillStyle = g.built.includes(r.id) || (r.id === "axe" && g.hasAxe) ? "#8dff8a" : can ? "#ffffff" : "#9fb2c8";
    c.fillText((i + 1) + ". " + r.name + "  [" + cost + "] — " + r.desc, 360, 248 + i * 44);
  });
  c.fillStyle = "#ffe9a8"; c.font = "bold 14px system-ui";
  c.fillText("Chain: log+stone → axe · crystal+log → ice lantern · bridge opens upper zone", 360, 532);
}
