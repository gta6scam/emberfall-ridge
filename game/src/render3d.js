// render3d.js — three.js renderer (variants 3D A tilted / 3D B top-down).
// Same state, same world: the island is rebuilt as low-poly meshes, the
// lava crack glows, the torch is a real point light. No Math.random here —
// ash positions derive from the tick, so staged frames are deterministic.
import * as THREE from '../vendor/three.module.min.js';
import { TILE, WORLD_W, WORLD_H, WORLD_PX_W, WORLD_PX_H, T_ROCK, T_LAVA, T_TREE, T_SHARD, T_STONE, T_BUSH } from './world.js';
import { daylight, phaseOf } from './state.js';

const toX = (px) => px - WORLD_PX_W / 2;
const toZ = (py) => py - WORLD_PX_H / 2;

let R = null; // persistent renderer bundle, built once per page load

function tileColor(t, tx, ty) {
  const v = ((tx * 7 + ty * 13) % 5) * 0.03;
  if (t === T_LAVA) return [0.16, 0.03, 0.02];
  if (t === T_ROCK) return [0.24 + v, 0.21 + v, 0.21 + v];
  return [0.26 + v, 0.18 + v, 0.14 + v];
}

function buildRenderer(state, canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1c1016, 0.0011);

  // Ground: one plane, per-vertex colours from the tile map.
  const geo = new THREE.PlaneGeometry(WORLD_PX_W, WORLD_PX_H, WORLD_W, WORLD_H);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + WORLD_PX_W / 2;
    const wz = pos.getZ(i) + WORLD_PX_H / 2;
    const tx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(wx / TILE)));
    const ty = Math.max(0, Math.min(WORLD_H - 1, Math.floor(wz / TILE)));
    const c = tileColor(state.world.tiles[ty * WORLD_W + tx], tx, ty);
    colors[i * 3] = c[0]; colors[i * 3 + 1] = c[1]; colors[i * 3 + 2] = c[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(ground);

  const lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a14 });
  const lavaCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd23c });
  const lavaGroup = new THREE.Group();
  for (let ty = 0; ty < WORLD_H; ty++) {
    for (let tx = 0; tx < WORLD_W; tx++) {
      if (state.world.tiles[ty * WORLD_W + tx] !== T_LAVA) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(28, 2, 28), lavaMat);
      m.position.set(toX(tx * TILE + 16), 1.5, toZ(ty * TILE + 16));
      lavaGroup.add(m);
      const c = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 14), lavaCoreMat);
      c.position.set(toX(tx * TILE + 16), 2, toZ(ty * TILE + 16));
      lavaGroup.add(c);
    }
  }
  scene.add(lavaGroup);

  // Nodes.
  const treeTrunkMat = new THREE.MeshLambertMaterial({ color: 0x4a2410 });
  const treeMat = new THREE.MeshLambertMaterial({ color: 0xff7a1e });
  const treeTopMat = new THREE.MeshLambertMaterial({ color: 0xffb347 });
  const shardMat = new THREE.MeshLambertMaterial({ color: 0x8a5cff, emissive: 0x2a0a5a });
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x9a9a9a });
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x5a7a2e });
  const fruitMat = new THREE.MeshLambertMaterial({ color: 0xff5a3c });
  const nodeMeshes = [];
  for (const n of state.world.nodes) {
    const x = toX(n.tx * TILE + 16), z = toZ(n.ty * TILE + 16);
    const grp = new THREE.Group();
    if (n.kind === T_TREE) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 14, 6), treeTrunkMat);
      trunk.position.y = 7; grp.add(trunk);
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(13, 26, 7), treeMat);
      c1.position.y = 24; grp.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(9, 18, 7), treeTopMat);
      c2.position.y = 38; grp.add(c2);
    } else if (n.kind === T_SHARD) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(9), shardMat);
      s.position.y = 10; grp.add(s);
    } else if (n.kind === T_STONE) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(10), stoneMat);
      s.position.y = 7; s.scale.y = 0.7; grp.add(s);
    } else if (n.kind === T_BUSH) {
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(9, 8, 6), bushMat);
      b1.position.set(-4, 6, 0); b1.scale.y = 0.8; grp.add(b1);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(8, 8, 6), bushMat);
      b2.position.set(5, 5, 2); b2.scale.y = 0.8; grp.add(b2);
      const f = new THREE.Mesh(new THREE.SphereGeometry(2.5, 6, 5), fruitMat);
      f.position.set(0, 12, 3); grp.add(f);
    }
    grp.position.set(x, 0, z);
    scene.add(grp);
    nodeMeshes.push({ grp, node: n });
  }

  // Buildings group (rebuilt from state each frame — cheap, few items).
  const buildingGroup = new THREE.Group();
  scene.add(buildingGroup);

  // Player: cloak cone + head + hood + torch stick.
  const playerGroup = new THREE.Group();
  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(11, 26, 8),
    new THREE.MeshLambertMaterial({ color: 0xe8dcc8 }));
  cloak.position.y = 13; playerGroup.add(cloak);
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(10, 1.2, 6, 12),
    new THREE.MeshLambertMaterial({ color: 0xff7a1e }));
  trim.rotation.x = Math.PI / 2; trim.position.y = 4; playerGroup.add(trim);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(7, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xf4e8d0 }));
  head.position.y = 30; playerGroup.add(head);
  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(7.6, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x8a3b12 }));
  hood.position.y = 31; playerGroup.add(hood);
  const torchStick = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 12, 5),
    new THREE.MeshLambertMaterial({ color: 0x6b3a1a }));
  torchStick.position.set(12, 22, 0); torchStick.rotation.z = -0.5; playerGroup.add(torchStick);
  const torchFlame = new THREE.Mesh(
    new THREE.SphereGeometry(4, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffb347 }));
  torchFlame.position.set(15, 29, 0); playerGroup.add(torchFlame);
  scene.add(playerGroup);

  // Wraiths: pale cone + red eyes.
  const wraithGroup = new THREE.Group();
  scene.add(wraithGroup);
  const wraithMeshes = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.ConeGeometry(14, 32, 7),
      new THREE.MeshLambertMaterial({ color: 0xcfc4e8, transparent: true, opacity: 0.92 }));
    body.position.y = 22; g.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 6, 5), eyeMat);
    e1.position.set(-4.5, 28, 9); g.add(e1);
    const e2 = new THREE.Mesh(new THREE.SphereGeometry(1.9, 6, 5), eyeMat);
    e2.position.set(4.5, 28, 9); g.add(e2);
    g.visible = false;
    wraithGroup.add(g);
    wraithMeshes.push(g);
  }

  // Lights.
  const hemi = new THREE.HemisphereLight(0xffc890, 0x2a160e, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb060, 1.4);
  sun.position.set(300, 500, 200);
  scene.add(sun);
  const torchLight = new THREE.PointLight(0xffa03c, 0, 260, 1.6);
  scene.add(torchLight);
  const furnaceLight = new THREE.PointLight(0xff7a1e, 0, 220, 1.6);
  scene.add(furnaceLight);
  const lavaLight = new THREE.PointLight(0xff5a14, 0, 240, 1.6);
  scene.add(lavaLight);

  // Ash particles: deterministic positions from tick.
  const ASH_N = 240;
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ASH_N * 3), 3));
  const ash = new THREE.Points(ashGeo, new THREE.PointsMaterial({
    color: 0xdcc8b4, size: 2.2, transparent: true, opacity: 0.65, sizeAttenuation: false,
  }));
  scene.add(ash);

  const camera = new THREE.PerspectiveCamera(50, 1280 / 720, 1, 4000);
  return {
    renderer, scene, camera, hemi, sun, torchLight, furnaceLight, lavaLight,
    playerGroup, torchFlame, wraithMeshes, buildingGroup, nodeMeshes, ash, lavaGroup,
  };
}

function rebuildBuildings(state) {
  const g = R.buildingGroup;
  while (g.children.length) {
    const c = g.children.pop();
    c.geometry?.dispose?.();
  }
  for (const b of state.buildings) {
    const x = toX(b.x), z = toZ(b.y);
    if (b.kind === 'furnace') {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(40, 26, 40),
        new THREE.MeshLambertMaterial({ color: 0x3d3d3d }));
      base.position.set(x, 13, z); g.add(base);
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(48, 7, 48),
        new THREE.MeshLambertMaterial({ color: 0x5a5a5a }));
      top.position.set(x, 30, z); g.add(top);
      const mouth = new THREE.Mesh(
        new THREE.BoxGeometry(18, 12, 4),
        new THREE.MeshBasicMaterial({ color: 0xff8c1e }));
      mouth.position.set(x, 12, z + 21); g.add(mouth);
    } else {
      const h = 26 * b.buildProg;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(40, h, 10),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2a }));
      wall.position.set(x, h / 2, z); g.add(wall);
    }
  }
}

export function render3d(state, canvas, mode) {
  if (!R) R = buildRenderer(state, canvas);
  const { tick } = state;
  const scene = R.scene, camera = R.camera;
  const dl = daylight(state.timeOfDay);
  const ph = phaseOf(state.timeOfDay);

  // Sky + fog + lights follow the time of day.
  const skyTop = ph === 'night' ? 0x120a18 : ph === 'dusk' ? 0x8a2f1d : ph === 'dawn' ? 0x7a3b2e : 0xc96a2e;
  scene.background = new THREE.Color(skyTop);
  scene.fog.color.setHex(skyTop);
  scene.fog.density = ph === 'night' ? 0.0016 : 0.0011;
  R.hemi.intensity = 0.25 + dl * 0.85;
  R.sun.intensity = dl * 1.5;
  R.sun.color.setHex(ph === 'night' ? 0x8a7aff : 0xffb060);

  // Nodes: hide harvested ones.
  for (const { grp, node } of R.nodeMeshes) grp.visible = node.hp > 0;

  rebuildBuildings(state);

  // Player.
  const p = state.player;
  R.playerGroup.position.set(toX(p.x), 0, toZ(p.y));
  R.playerGroup.rotation.y = p.dir > 0 ? 0 : Math.PI;
  R.torchFlame.visible = p.torchLit;
  const fl = p.torchLit ? 1 + Math.sin(tick * 0.5) * 0.25 : 0;
  R.torchFlame.scale.setScalar(Math.max(0.01, fl));
  R.torchLight.position.set(toX(p.x), 40, toZ(p.y));
  R.torchLight.intensity = p.torchLit ? 900 : 0;

  // Nearest lit furnace light.
  let fx = null;
  for (const b of state.buildings) if (b.lit) { fx = b; break; }
  if (fx) {
    R.furnaceLight.position.set(toX(fx.x), 40, toZ(fx.y));
    R.furnaceLight.intensity = 700 + Math.sin(tick * 0.12) * 120;
  } else {
    R.furnaceLight.intensity = 0;
  }

  // Lava front light.
  const f = state.world.lavaFront;
  const lx = f.x + f.dir * state.lava.advance;
  R.lavaLight.position.set(toX(lx), 30, toZ(f.y));
  R.lavaLight.intensity = 500 + Math.sin(tick * 0.08) * 120;

  // Wraiths.
  R.wraithMeshes.forEach((g, i) => {
    const w = state.wraiths[i];
    if (!w || w.hp <= 0) { g.visible = false; return; }
    g.visible = true;
    g.position.set(toX(w.x), 6 + Math.sin((tick + w.x) * 0.08) * 5, toZ(w.y));
    g.rotation.y = Math.atan2(toX(p.x) - toX(w.x), toZ(p.y) - toZ(w.y));
    if (w.hitFlash > 0) g.children[0].material.color.setHex(0xffffff);
    else g.children[0].material.color.setHex(0xcfc4e8);
  });

  // Ash drift (deterministic from tick).
  const pos = R.ash.geometry.attributes.position;
  for (let i = 0; i < 240; i++) {
    const s = (i * 2654435761) >>> 0;
    const ax = ((s * 97 + tick * 13) % 1600) - 800;
    const az = ((s * 57 + tick * 29) % 1200) - 600;
    const ay = 20 + ((s >> 7) % 120) + Math.sin((tick + i * 31) * 0.05) * 6;
    pos.setXYZ(i, ax, ay, az);
  }
  pos.needsUpdate = true;
  // Ash cloud follows the player.
  R.ash.position.set(toX(p.x), 0, toZ(p.y));

  // Camera.
  const px = toX(p.x), pz = toZ(p.y);
  if (mode === '3d-top') {
    camera.position.set(px, 460, pz + 0.5);
    camera.lookAt(px, 0, pz);
  } else {
    camera.position.set(px - 40, 330, pz + 330);
    camera.lookAt(px, 0, pz - 20);
  }
  camera.updateProjectionMatrix();

  R.renderer.render(scene, camera);
}
