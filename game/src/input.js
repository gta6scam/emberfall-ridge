// HOWLPEAK input.js — keyboard input
export const keys = {};
export function bindInput(onAction) {
  addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;
    if (["arrowup","arrowdown","arrowleft","arrowright"," "].includes(e.key.toLowerCase())) e.preventDefault();
    onAction(e.key.toLowerCase());
  });
  addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
}
export function axis() {
  let x = 0, y = 0;
  if (keys["a"] || keys["arrowleft"]) x -= 1;
  if (keys["d"] || keys["arrowright"]) x += 1;
  if (keys["w"] || keys["arrowup"]) y -= 1;
  if (keys["s"] || keys["arrowdown"]) y += 1;
  const m = Math.hypot(x, y) || 1;
  return { x: x / m, y: y / m, moving: x !== 0 || y !== 0 };
}
