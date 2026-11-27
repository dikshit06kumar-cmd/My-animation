import * as THREE from 'three';
import {
  PALETTE,
  INK,
  box,
  cylinder,
  facade,
  ground,
  water,
  sky,
  sign,
  banner,
  stencilOn,
  lampPost,
  barrel,
  crate,
  plankWalk,
  worn,
  paint,
  toon,
  mesh,
  rng,
  lettering,
} from './kit.js';
import { character } from './char3.js';
import { rain, foam } from './scenery.js';

/* ------------------------------------------------------------------ *
 * Shots 1–6. Each builder fills a group at its own origin; the shots
 * table places the group at an x offset and flies the camera inside it.
 * ------------------------------------------------------------------ */

/** A grass sea dike: real cross-section, extruded along its length. */
function dike({ len = 46, height = 5.4, top = 6.4, base = 15, pos = [0, 0, 0], color = PALETTE.grass, seed = 3 }) {
  const s = new THREE.Shape();
  s.moveTo(-base / 2, 0);
  s.lineTo(base / 2, 0);
  s.lineTo(top / 2, height);
  s.lineTo(-top / 2, height);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, steps: 1 });
  geo.rotateY(Math.PI / 2);
  geo.translate(-len / 2, 0, 0);
  const tex = worn(color, seed);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(len / 10, 2);
  const m = mesh(geo, toon(color, { map: tex }));
  const g = new THREE.Group();
  g.add(m);
  // a stone revetment along the seaward foot
  g.add(box({ size: [len, 0.9, 1.2], pos: [0, 0.4, -base / 2 + 0.4], color: PALETTE.stone }));
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

/* ---------------------------------------------------------------- 1 */
export function world1() {
  const g = new THREE.Group();
  const ticks = [];

  g.add(ground({ w: 90, d: 90, color: PALETTE.mud, seed: 13, rough: 0.1 }));

  // the dike, and the surge running over its crest
  const d = dike({ len: 50, height: 5.4, top: 6.4, base: 16, pos: [0, 0, -5] });
  g.add(d);
  const sea = water({ w: 90, d: 46, pos: [0, 5.85, -30], color: PALETTE.waterDeep, deep: 0x24444a, seed: 4 });
  ticks.push((t) => {
    sea.userData.texture.offset.set(t * 0.02, t * 0.05);
  });
  g.add(sea);
  // the overflow spilling down the landward face, toward the street
  const spill = box({ size: [50, 0.25, 3.2], pos: [0, 4.2, -0.6], rot: [0.34, 0, 0], color: PALETTE.waterGrey, ink: 0 });
  g.add(spill);
  const skim = box({ size: [50, 0.2, 2.2], pos: [0, 1.6, 1.6], rot: [0.2, 0, 0], color: PALETTE.waterGrey, ink: 0 });
  g.add(skim);

  // the flooded street and the house it is standing in
  const streetWater = water({ w: 40, d: 26, pos: [0, 0.9, 6], color: PALETTE.waterGrey, deep: 0x3f5a5e, seed: 8 });
  streetWater.scale.set(1, 1, 1);
  ticks.push((t) => {
    streetWater.userData.texture.offset.set(-t * 0.01, -t * 0.03);
  });
  g.add(streetWater);

  const house = facade({
    size: [11, 5.2, 0.7],
    pos: [-6, 0, 8],
    color: PALETTE.wallBlue,
    seed: 6,
    cols: 3,
    rows: 2,
    glass: 0x14181b,
    door: true,
  });
  g.add(house);
  g.add(box({ size: [11.6, 0.5, 2.6], pos: [-6, 5.4, 7.6], color: PALETTE.roofSlate }));
  g.add(box({ size: [0.9, 2.2, 0.9], pos: [-9.2, 6.2, 8.4], color: PALETTE.brickDark }));
  g.add(box({ size: [1.1, 0.2, 1.1], pos: [-9.2, 7.35, 8.4], color: PALETTE.stone }));

  const houseB = facade({ size: [8, 4.2, 0.6], pos: [9, 0, 11], rot: [0, -0.5, 0], color: PALETTE.wallWarm, seed: 9, cols: 2, rows: 1, glass: 0x14181b });
  g.add(houseB);

  // the marker post that dates the night
  const post = new THREE.Group();
  post.add(box({ size: [1.1, 2.2, 0.3], pos: [0, 1.1, 0], color: PALETTE.stone, ink: 0.05 }));
  const tex = lettering({ text: '1 FEB', sub: '1953', fg: `#${INK.toString(16)}`, bg: PALETTE.stone, w: 256, h: 512, border: 8, font: 'bold 92px "DejaVu Serif", Georgia, serif', subFont: 'bold 96px "DejaVu Serif", Georgia, serif' });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.0), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 1.1, 0.17);
  post.add(face);
  post.position.set(3.4, 0.9, 5.0);
  post.rotation.y = -0.18;
  g.add(post);

  g.add(lampPost({ pos: [6.6, 0.9, 6.4], h: 3.4, lit: false }));
  g.add(barrel({ pos: [-9.5, 0.9, 4.0] }));
  g.add(crate({ size: [0.7, 0.5, 0.6], pos: [1.6, 0.9, 10.4], rot: [0, 0.5, 0], label: null }));
  const floatingCrate = crate({ size: [0.7, 0.55, 0.6], pos: [-1.4, 1.2, 6.6], rot: [0, 0.9, 0] });
  g.add(floatingCrate);
  ticks.push((t) => {
    floatingCrate.position.y = 1.2 + Math.sin(t * 1.3) * 0.05;
    floatingCrate.rotation.z = Math.sin(t * 1.1) * 0.10;
  });

  const rainFx = rain({ count: 190, area: 44, height: 22, speed: 19, seed: 3 });
  g.add(rainFx.object);
  ticks.push((t) => rainFx.tick(t));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 2 */
export function world2() {
  const g = new THREE.Group();
  const ticks = [];

  g.add(ground({ w: 90, d: 90, color: PALETTE.grassDark, seed: 21, rough: 0.08 }));

  const d = dike({ len: 60, height: 4.4, top: 5.2, base: 13, pos: [0, 0, -12], color: PALETTE.grass, seed: 8 });
  g.add(d);
  const sea = water({ w: 120, d: 60, pos: [0, 3.5, -42], color: PALETTE.water, deep: PALETTE.waterDeep, seed: 12 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.012, t * 0.03));
  g.add(sea);

  // farmhouse, its ground floor below the water line behind the dike
  const house = facade({
    size: [8, 4.6, 0.6],
    pos: [-1.5, 0, 6],
    color: PALETTE.wallPale,
    seed: 17,
    cols: 3,
    rows: 2,
    glass: PALETTE.night,
    door: true,
    doorColor: PALETTE.teal,
  });
  g.add(house);
  g.add(box({ size: [8.6, 0.4, 2.0], pos: [-1.5, 4.7, 5.8], color: PALETTE.roof }));
  g.add(box({ size: [0.8, 1.9, 0.8], pos: [1.4, 5.5, 6.4], color: PALETTE.brickDark }));
  g.add(box({ size: [1.0, 0.18, 1.0], pos: [1.4, 6.5, 6.4], color: PALETTE.stone }));
  // an awning over the door
  g.add(box({ size: [2.4, 0.12, 1.0], pos: [-3.4, 2.7, 7.0], rot: [0.28, 0, 0], color: PALETTE.red }));

  // a small mill further left, for the horizon to have something in it
  const mill = new THREE.Group();
  mill.add(cylinder({ r: 2.2, rTop: 1.5, h: 7.5, pos: [0, 3.75, 0], color: PALETTE.wallPale, seg: 12 }));
  mill.add(cylinder({ r: 2.5, rTop: 1.9, h: 1.4, pos: [0, 8.1, 0], color: PALETTE.roof, seg: 12 }));
  for (let i = 0; i < 4; i++) {
    const blade = box({ size: [0.24, 5.4, 0.14], pos: [0, 0, 0], color: PALETTE.timberDark, ink: 0.04 });
    blade.position.set(Math.cos((i * Math.PI) / 2) * 2.6, 8.4 + Math.sin((i * Math.PI) / 2) * 2.6, 2.3);
    blade.rotation.z = (i * Math.PI) / 2;
    mill.add(blade);
  }
  mill.position.set(-12, 0, 2);
  g.add(mill);

  // the stone that gives the number in the voice-over a place to live
  const stone = sign({ text: '-2.3 m', size: [1.5, 0.75], pos: [4.6, 0.9, 4.2], rot: [0, -0.2, 0], bg: PALETTE.stone, frame: PALETTE.stone });
  g.add(stone);
  g.add(box({ size: [0.7, 0.9, 0.7], pos: [4.6, 0.45, 4.25], color: PALETTE.stone }));

  g.add(plankWalk({ from: [-8, 0, 3.2], to: [6, 0, 3.2], width: 1.8, color: PALETTE.timberDark }));
  g.add(barrel({ pos: [2.6, 0, 4.6] }));
  g.add(crate({ size: [0.6, 0.6, 0.6], pos: [3.4, 0, 4.8], rot: [0, 0.3, 0] }));

  // one person, small, so the water behind him reads as high
  const villager = character({ pal: 'keeper' });
  villager.position.set(2.4, 0, -0.6);
  villager.rotation.y = -0.5;
  g.add(villager);
  ticks.push((t) => villager.userData.tick(t, { yaw: -0.5, sway: 0.3 }));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 3 */
export function world3() {
  const g = new THREE.Group();
  const ticks = [];

  // an interior: floor, back wall, one side wall, a window with real light
  const floorTex = worn(PALETTE.timber, 33, 'plank');
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(3, 3);
  g.add(box({ size: [16, 0.3, 12], pos: [0, -0.15, 0], color: PALETTE.timber, map: floorTex }));
  g.add(facade({ size: [16, 6.5, 0.5], pos: [0, 0, -5.2], color: PALETTE.wallPale, seed: 37, cols: 2, rows: 2, glass: PALETTE.lampWarm, lit: true }));
  g.add(box({ size: [0.5, 6.5, 12], pos: [-7.8, 3.25, 0], color: PALETTE.wallWarm }));
  g.add(box({ size: [12, 0.4, 12], pos: [0, 6.4, 0], color: PALETTE.wallPale, ink: 0.04 }));

  // the drafting table
  const table = new THREE.Group();
  table.add(box({ size: [7, 0.18, 3.4], pos: [0, 1.0, 0], color: PALETTE.timberDark }));
  [-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => table.add(box({ size: [0.16, 1.0, 0.16], pos: [sx * 3.2, 0.5, sz * 1.5], color: PALETTE.timberDark, ink: 0.04 })))
  );
  // the plan, painted: the estuary, the islands, a solid dam across the mouth
  const planTex = paint(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#a9bcc0';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.08);
    ctx.lineTo(w * 0.92, h * 0.05);
    ctx.lineTo(w * 0.95, h * 0.95);
    ctx.lineTo(w * 0.2, h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9bfa2';
    ctx.beginPath();
    ctx.moveTo(w * 0.18, h * 0.08);
    ctx.lineTo(w * 0.55, h * 0.1);
    ctx.lineTo(w * 0.62, h * 0.46);
    ctx.lineTo(w * 0.5, h * 0.9);
    ctx.lineTo(w * 0.2, h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.46);
    ctx.lineTo(w * 0.95, h * 0.42);
    ctx.lineTo(w * 0.95, h * 0.95);
    ctx.lineTo(w * 0.5, h * 0.9);
    ctx.closePath();
    ctx.fill();
    // the dam, drawn as a heavy line across the mouth
    ctx.strokeStyle = `#${INK.toString(16)}`;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.46);
    ctx.lineTo(w * 0.95, h * 0.42);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.02, h * 0.02, w * 0.96, h * 0.96);
    ctx.fillStyle = `#${INK.toString(16)}`;
    ctx.font = 'bold 44px "DejaVu Serif", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('DELTA PLAN', w * 0.05, h * 0.14);
    ctx.font = '26px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText('OOSTERSCHELDE', w * 0.05, h * 0.2);
    ctx.fillText('9 km', w * 0.66, h * 0.53);
  });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: planTex }));
  plan.rotation.x = -Math.PI / 2;
  plan.position.set(0, 1.12, 0.1);
  table.add(plan);

  // the paper model of a solid wall, laid across the mouth on the plan
  for (let i = 0; i < 7; i++) {
    table.add(box({ size: [0.34, 0.22, 0.5], pos: [1.1 + i * 0.36, 1.24, -0.35], color: PALETTE.paper }));
  }
  table.add(box({ size: [1.2, 0.5, 0.9], pos: [-2.0, 1.36, 0.6], color: PALETTE.teal }));
  table.position.set(0, 0, -1.4);
  g.add(table);

  g.add(sign({ text: 'RIJKSWATERSTAAT', size: [2.6, 0.5], pos: [-3.4, 0.72, 0.4], rot: [0, 0.16, 0], bg: PALETTE.paper, frame: PALETTE.timberDark }));

  // a lamp over the table
  const lamp = new THREE.Group();
  lamp.add(cylinder({ r: 0.03, h: 2.2, pos: [0, 5.6, 0], color: PALETTE.steelDark, ink: 0 }));
  lamp.add(cylinder({ r: 0.55, rTop: 0.18, h: 0.5, pos: [0, 4.4, 0], color: PALETTE.steelDark }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: PALETTE.lampWarm }));
  glow.position.set(0, 4.2, 0);
  lamp.add(glow);
  lamp.position.set(0, 0, -1.4);
  g.add(lamp);

  const engineer = character({ pal: 'official', glasses: true });
  engineer.position.set(-1.6, 0, -3.7);
  engineer.rotation.y = 0.08;
  g.add(engineer);
  ticks.push((t) => engineer.userData.tick(t, { yaw: 0.08, nod: 0.9, sway: 0.7 }));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 4 */
export function world4() {
  const g = new THREE.Group();
  const ticks = [];

  g.add(ground({ w: 90, d: 90, color: PALETTE.stone, seed: 41, rough: 0.04 }));
  const quayTex = worn(PALETTE.stone, 43);
  quayTex.wrapS = quayTex.wrapT = THREE.RepeatWrapping;
  quayTex.repeat.set(8, 2);
  g.add(box({ size: [46, 0.8, 14], pos: [0, 0.4, 7], color: PALETTE.stone, map: quayTex }));
  g.add(box({ size: [46, 0.5, 0.6], pos: [0, 1.05, 0.2], color: PALETTE.steelDark }));

  const harbour = water({ w: 90, d: 60, pos: [0, -0.35, -26], color: PALETTE.water, deep: PALETTE.waterDeep, seed: 47 });
  ticks.push((t) => harbour.userData.texture.offset.set(t * 0.008, t * 0.02));
  g.add(harbour);

  // mussel boat, heeled over on the falling tide
  const boat = new THREE.Group();
  const hullTex = worn(0x4a5f6b, 49, 'plank');
  boat.add(box({ size: [9, 1.7, 3.4], pos: [0, 1.0, 0], color: 0x4a5f6b, map: hullTex }));
  boat.add(box({ size: [7.5, 1.0, 2.6], pos: [-0.6, 1.9, 0], color: PALETTE.timber }));
  boat.add(box({ size: [2.2, 1.6, 2.2], pos: [-3.6, 2.6, 0], color: PALETTE.white }));
  boat.add(box({ size: [2.4, 0.16, 2.4], pos: [-3.6, 3.44, 0], color: PALETTE.steelDark }));
  for (let i = 0; i < 3; i++) boat.add(box({ size: [0.7, 0.5, 0.06], pos: [-4.2 + i * 0.7, 2.75, 1.12], color: PALETTE.night, ink: 0 }));
  boat.add(cylinder({ r: 0.08, h: 6.5, pos: [-1.2, 3.2, 0], color: PALETTE.steelDark, ink: 0.03 }));
  boat.position.set(2.6, -0.9, -4.6);
  boat.rotation.set(0, 0.22, 0.10);
  g.add(boat);
  ticks.push((t) => {
    boat.rotation.z = 0.10 + Math.sin(t * 0.9) * 0.02;
    boat.position.y = -0.9 + Math.sin(t * 1.1) * 0.03;
  });

  // oyster beds staked out in the shallows
  const bed = new THREE.Group();
  const r = rng(51);
  for (let i = 0; i < 26; i++) {
    const x = -8 + (i % 13) * 1.5;
    const z = -12 - Math.floor(i / 13) * 2.2;
    bed.add(cylinder({ r: 0.06, h: 1.5, pos: [x, 0.35, z], rot: [(r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2], color: PALETTE.timberDark, ink: 0.035 }));
  }
  g.add(bed);

  // the catch: crates stencilled MUSSELS
  for (let i = 0; i < 4; i++) {
    g.add(crate({ size: [0.9, 0.6, 0.7], pos: [-4.2 + (i % 2) * 0.95, (i > 1 ? 0.8 : 0), 4.2 + Math.floor(i / 2) * 0.75], rot: [0, 0.1 * i, 0], color: PALETTE.timber, label: 'MUSSELS' }));
  }
  g.add(barrel({ pos: [-6.2, 0.8, 5.4] }));
  g.add(barrel({ pos: [6.4, 0.8, 5.0], color: PALETTE.teal }));

  const fisherman = character({ pal: 'fisherman' });
  fisherman.position.set(0.8, 0.8, 2.6);
  fisherman.rotation.y = -0.35;
  g.add(fisherman);
  ticks.push((t) => fisherman.userData.tick(t, { yaw: -0.35, nod: 0.8, sway: 0.8 }));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 5 */
export function world5() {
  const g = new THREE.Group();
  const ticks = [];

  g.add(box({ size: [22, 0.3, 14], pos: [0, -0.15, 0], color: PALETTE.stone }));
  g.add(facade({ size: [22, 7.5, 0.5], pos: [0, 0, -6.4], color: PALETTE.wallBlue, seed: 53, cols: 4, rows: 2, glass: PALETTE.wallBlue, lit: false }));
  g.add(box({ size: [0.5, 7.5, 14], pos: [-11, 3.75, 0], color: PALETTE.wallBlue }));

  // the flume: a channel with glass sides and a scale model of the barrier in it
  const flume = new THREE.Group();
  flume.add(box({ size: [16, 0.5, 4.4], pos: [0, 0.75, 0], color: PALETTE.steelDark }));
  const chanWater = water({ w: 15.6, d: 4.0, pos: [0, 1.02, 0], color: 0x6f9aa2, deep: 0x4a7078, seed: 57 });
  ticks.push((t) => chanWater.userData.texture.offset.set(t * 0.09, t * 0.16));
  flume.add(chanWater);
  [-1, 1].forEach((s) => {
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(16, 1.1, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xbcd3d6, transparent: true, opacity: 0.24 })
    );
    glass.position.set(0, 1.3, s * 2.2);
    flume.add(glass);
    flume.add(box({ size: [16, 0.1, 0.12], pos: [0, 1.88, s * 2.2], color: PALETTE.brass }));
  });
  // miniature pillars and raised doors
  for (let i = 0; i < 5; i++) {
    flume.add(box({ size: [0.5, 1.5, 1.1], pos: [-6 + i * 2.6, 1.75, 0], color: PALETTE.steel }));
    if (i < 4) {
      const d = box({ size: [2.1, 0.1, 0.9], pos: [-6 + i * 2.6 + 1.3, 2.3, 0.2], rot: [0, 0, 0], color: PALETTE.steelDark, ink: 0.03 });
      d.rotation.x = -1.15;
      flume.add(d);
    }
  }
  flume.position.set(0, 0, -1.6);
  g.add(flume);

  g.add(banner({ text: 'OPEN OR SHUT', sub: '1 : 50', width: 8.5, pos: [0, 0, -4.4], cloth: PALETTE.paper }));

  // the console the engineer stands at
  const console3d = new THREE.Group();
  console3d.add(box({ size: [2.6, 1.05, 1.1], pos: [0, 0.62, 0], color: PALETTE.steelDark }));
  console3d.add(box({ size: [2.5, 0.10, 1.0], pos: [0, 1.16, 0], rot: [-0.24, 0, 0], color: PALETTE.steel }));
  for (let i = 0; i < 3; i++) {
    const knob = cylinder({ r: 0.11, h: 0.08, pos: [-0.7 + i * 0.7, 1.24, 0.3], color: i === 1 ? PALETTE.red : PALETTE.brass, ink: 0.03 });
    console3d.add(knob);
  }
  console3d.position.set(-1.7, 0, 1.6);
  console3d.rotation.y = 0.28;
  g.add(console3d);

  const engineer = character({ pal: 'engineer', glasses: true });
  engineer.position.set(-1.2, 0, 2.9);
  engineer.rotation.y = -0.18;
  g.add(engineer);
  ticks.push((t) => engineer.userData.tick(t, { yaw: -0.18, nod: 0.6, sway: 0.9 }));

  const lamp = lampPost({ pos: [7.6, 0, 3.0], h: 3.4, lit: true });
  g.add(lamp);

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 6 */
export function world6() {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 160, d: 160, pos: [0, -0.4, -20], color: PALETTE.waterGrey, deep: 0x37565c, seed: 61 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.03, t * 0.09));
  g.add(sea);

  // the lifting ship: a wide pontoon with a portal tall enough to straddle a pillar
  const ship = new THREE.Group();
  const hullTex = worn(0x5b5b57, 63, 'plank');
  ship.add(box({ size: [26, 4.2, 12], pos: [0, 1.4, 0], color: 0x5b5b57, map: hullTex }));
  ship.add(box({ size: [24, 0.5, 10], pos: [0, 3.6, 0], color: PALETTE.steelDark }));
  ship.add(box({ size: [8, 3.2, 7], pos: [-9.4, 5.2, 0], color: PALETTE.white }));
  for (let i = 0; i < 3; i++) ship.add(box({ size: [1.0, 0.7, 0.06], pos: [-11.4 + i * 1.7, 5.6, 3.53], color: PALETTE.night, ink: 0 }));
  ship.add(box({ size: [9.2, 0.22, 7.4], pos: [-9.4, 6.9, 0], color: PALETTE.steelDark }));
  // portal legs and the top beam
  [-1, 1].forEach((s) => {
    ship.add(box({ size: [2.0, 24, 2.2], pos: [4.2 + s * 0.0, 15.4, s * 5.0], color: PALETTE.rust }));
  });
  ship.add(box({ size: [3.2, 2.2, 11.4], pos: [4.2, 27.4, 0], color: PALETTE.rust }));
  ship.add(box({ size: [1.0, 3.2, 1.0], pos: [4.2, 24.6, 0], color: PALETTE.steelDark }));

  // the pillar, hanging under the portal, half in the water
  const pillarModel = new THREE.Group();
  const pTex = worn(PALETTE.steel, 67);
  pillarModel.add(box({ size: [5.4, 21.6, 3.6], pos: [0, 0, 0], color: PALETTE.steel, map: pTex }));
  pillarModel.add(box({ size: [5.8, 1.0, 4.0], pos: [0, 10.6, 0], color: PALETTE.steelDark }));
  pillarModel.position.set(4.2, 6.0, 0);
  ship.add(pillarModel);
  ticks.push((t) => {
    pillarModel.position.y = 6.0 + Math.sin(t * 0.5) * 0.25;
  });

  // a cable from the beam to the pillar
  ship.add(cylinder({ r: 0.09, h: 8.0, pos: [4.2, 19.0, 0], color: PALETTE.steelDark, ink: 0.02 }));
  ship.position.set(0, 0, -6);
  g.add(ship);
  ticks.push((t) => {
    ship.rotation.z = Math.sin(t * 0.42) * 0.014;
    ship.position.y = Math.sin(t * 0.55) * 0.18;
  });

  // the concrete barge alongside
  const barge = new THREE.Group();
  barge.add(box({ size: [10, 2.2, 6.5], pos: [0, 0.6, 0], color: PALETTE.steelDark }));
  barge.add(box({ size: [3.2, 2.6, 3.2], pos: [-2.4, 2.9, 0], color: PALETTE.white }));
  barge.add(cylinder({ r: 1.1, rTop: 0.7, h: 0.9, pos: [-2.4, 4.4, 0], color: PALETTE.steel }));
  barge.add(box({ size: [3.6, 0.8, 2.6], pos: [2.0, 2.2, 0], color: PALETTE.timberDark }));
  barge.position.set(-15, 0.1, 3.5);
  g.add(barge);

  const builderA = character({ pal: 'builder' });
  builderA.position.set(-3.2, 3.9, 2.0);
  builderA.rotation.y = 0.5;
  g.add(builderA);
  const builderB = character({ pal: 'builder' });
  builderB.position.set(-1.0, 3.9, 2.6);
  builderB.rotation.y = -0.2;
  g.add(builderB);
  ticks.push((t) => {
    builderA.userData.tick(t, { yaw: 0.5, nod: 0.7, sway: 0.8 });
    builderB.userData.tick(t, { yaw: -0.2, nod: 0.5, sway: 0.6 });
  });
  // both are children of the world here, so lift them with the deck height
  g.children.forEach(() => {});
  const bA = builderA;
  const bB = builderB;
  ticks.push((t) => {
    bA.position.y = 3.9 + Math.sin(t * 0.55) * 0.18;
    bB.position.y = 3.9 + Math.sin(t * 0.55) * 0.18;
  });

  const rainFx = rain({ count: 90, area: 60, height: 26, speed: 14, seed: 71, color: 0xa8b3b2 });
  g.add(rainFx.object);
  ticks.push((t) => rainFx.tick(t));

  const chop = foam({ pos: [0, -0.3, -6], w: 40, d: 10, seed: 73 });
  g.add(chop);
  ticks.push((t) => {
    chop.material.opacity = 0.55;
    chop.userData.texture.offset.x = t * 0.03;
  });

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}
