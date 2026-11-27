import * as THREE from 'three';
import {
  PALETTE,
  box,
  cylinder,
  ground,
  water,
  sign,
  stencilOn,
  barrel,
  plankWalk,
  worn,
  paint,
  toon,
  mesh,
  lettering,
} from './kit.js';
import { character } from './char3.js';
import { gateRun, deck, coaster, keeperHut, tallyBoard, rain, foam, SPACING, DECK_Y, PILLAR_H, gateRun as run, pillar, doorPanel } from './scenery.js';

/* ------------------------------------------------------------------ *
 * Shots 7–11: the barrier as built, and the sea it holds.
 * ------------------------------------------------------------------ */

const sunDisc = (pos, size = 14, color = 0xffdca8) => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(size, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.position.set(pos[0], pos[1], pos[2]);
  return m;
};

/* ---------------------------------------------------------------- 7 */
export function world7() {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 180, d: 180, pos: [0, -1.4, -60], color: PALETTE.water, deep: PALETTE.waterDeep, seed: 81 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.004, t * 0.012));
  g.add(sea);

  const row = gateRun({ count: 6, angle: 1.32 });
  g.add(row);
  g.add(deck({ from: 0, to: 5 }));

  // the engineer on the walkway, looking down the row
  const eng = character({ pal: 'engineer', glasses: true });
  eng.position.set(0.5, DECK_Y + 0.35, 3.4);
  eng.rotation.y = -0.55;
  g.add(eng);
  ticks.push((t) => eng.userData.tick(t, { yaw: -0.55, nod: 0.7, sway: 0.5 }));

  // painted number plates on the near pillars
  g.add(stencilOn({ text: 'OOSTERSCHELDE', w: 6, h: 2.2, pos: [SPACING * 0.5, DECK_Y + 2.4, 3.0], color: '#242020', font: 'bold 90px "DejaVu Sans", Arial, sans-serif' }));

  const sun = sunDisc([40, 12, -160], 13);
  g.add(sun);
  ticks.push((t) => row.userData.doors.forEach((d, i) => d.userData.setAngle(1.32 + Math.sin(t * 0.4 + i) * 0.02)));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 8 */
export function world8() {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 180, d: 180, pos: [0, -1.4, -50], color: PALETTE.water, deep: PALETTE.waterDeep, seed: 85 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.005, t * 0.014));
  g.add(sea);

  // one pillar, one door, and the gap the door leaves when it is raised
  g.add(pillar({ pos: [0, 0, 0], number: null }));
  g.add(pillar({ pos: [SPACING, 0, 0], number: 71 }));
  const door = doorPanel({ pos: [SPACING * 0.5, 0, 0], angle: 1.28 });
  g.add(door);
  g.add(stencilOn({ text: '18 000 t', w: 3.4, h: 1.5, pos: [SPACING, PILLAR_H * 0.44, 1.83], color: '#252122', font: 'bold 120px "DejaVu Sans", Arial, sans-serif' }));
  g.add(stencilOn({ text: '42 m', w: 4.2, h: 1.8, pos: [SPACING * 0.5, 2.2, 1.2], color: '#252122', font: 'bold 120px "DejaVu Sans", Arial, sans-serif' }));

  // a coaster threading the gap behind
  const ship = coaster({ pos: [-70, 0.4, -34], rot: [0, 0, 0], scale: 1.1 });
  g.add(ship);
  ticks.push((t) => {
    ship.position.x = -70 + t * 5.4;
  });

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 9 */
export function world9({ start = 34.93, end = 37.02 } = {}) {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 180, d: 180, pos: [0, -1.0, -40], color: PALETTE.waterGrey, deep: 0x2f4f55, seed: 91 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.05, t * 0.16));
  g.add(sea);

  const row = gateRun({ count: 4, angle: 1.2, numbers: false });
  g.add(row);

  // the doors come down through the shot: the storm shutting the sea out
  const closeAt = 0.35;
  ticks.push((t) => {
    const p = Math.min(1, Math.max(0, (t - start) / Math.max(0.01, end - start)));
    const a = 1.2 - 1.05 * Math.min(1, Math.max(0, (p - closeAt) / (1 - closeAt)));
    row.userData.doors.forEach((d, i) => d.userData.setAngle(Math.max(0.16, a + i * 0.02)));
  });

  // water piling against the shut doors
  const pile = foam({ pos: [SPACING * 1.5, 0.05, 8], w: 60, d: 16, seed: 93 });
  g.add(pile);
  ticks.push((t) => {
    pile.userData.texture.offset.x = -t * 0.08;
    pile.userData.texture.offset.y = Math.sin(t * 2.1) * 0.03;
  });

  g.add(box({ size: [2.4, 1.4, 0.12], pos: [SPACING * 0.5, 1.9, 6.2], rot: [0, -0.18, 0], color: PALETTE.paper, ink: 0.05 }));
  g.add(stencilOn({ text: '3 m', w: 1.9, h: 1.0, pos: [SPACING * 0.5, 1.95, 6.27], rot: [0, -0.18, 0], color: '#221f1e', font: 'bold 130px "DejaVu Sans", Arial, sans-serif' }));

  const rainFx = rain({ count: 220, area: 70, height: 30, speed: 22, seed: 95, color: 0xc3cdcc });
  g.add(rainFx.object);
  ticks.push((t) => rainFx.tick(t));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 10 */
export function world10() {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 180, d: 180, pos: [0, -1.4, -60], color: PALETTE.waterGrey, deep: PALETTE.waterDeep, seed: 97 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.006, t * 0.018));
  g.add(sea);

  const row = gateRun({ count: 5, angle: 0.2, numbers: false });
  g.add(row);
  g.add(deck({ from: 0, to: 4 }));

  g.add(keeperHut({ pos: [-3.0, DECK_Y + 0.35, 3.6], rot: [0, -0.12, 0] }));
  g.add(tallyBoard({ pos: [3.4, DECK_Y + 2.1, 3.4], rot: [0, -0.26, 0], n: 28 }));
  g.add(box({ size: [0.16, 2.6, 0.16], pos: [2.4, DECK_Y + 1.3, 3.42], color: PALETTE.timberDark, ink: 0.04 }));
  g.add(box({ size: [0.16, 2.6, 0.16], pos: [4.4, DECK_Y + 1.3, 3.42], color: PALETTE.timberDark, ink: 0.04 }));
  g.add(cylinder({ r: 0.09, h: 3.6, pos: [6.4, DECK_Y + 1.8, 3.2], color: PALETTE.steelDark, ink: 0.04 }));
  g.add(barrel({ pos: [6.0, DECK_Y + 0.35, 2.2], color: PALETTE.teal }));

  // 1986 on the door of the hut
  g.add(stencilOn({ text: '1986', w: 0.9, h: 0.4, pos: [-2.1, DECK_Y + 1.35, 5.32], rot: [0, -0.12, 0], color: '#efe6d2', font: 'bold 110px "DejaVu Sans", Arial, sans-serif' }));

  const keeper = character({ pal: 'keeper' });
  keeper.position.set(1.8, DECK_Y + 0.35, 2.6);
  keeper.rotation.y = -0.2;
  g.add(keeper);
  ticks.push((t) => keeper.userData.tick(t, { yaw: -0.2, nod: 0.8, sway: 0.5 }));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}

/* ---------------------------------------------------------------- 11 */
export function world11({ start = 39.71, end = 42.99 } = {}) {
  const g = new THREE.Group();
  const ticks = [];

  const sea = water({ w: 200, d: 200, pos: [0, -1.2, -70], color: 0x486d76, deep: 0x2c4950, seed: 101 });
  ticks.push((t) => sea.userData.texture.offset.set(t * 0.003, t * 0.01));
  g.add(sea);

  // the row runs away from the camera, the near door the last one still shutting
  const row = gateRun({ count: 7, angle: 0.18, numbers: false });
  g.add(row);
  ticks.push((t) => {
    const p = Math.min(1, Math.max(0, (t - start) / Math.max(0.01, end - start)));
    const a = 1.1 - 1.0 * Math.min(1, p * 1.15);
    if (row.userData.doors[0]) row.userData.doors[0].userData.setAngle(Math.max(0.12, a));
  });

  // the land behind the barrier: a low strip with a village on it
  const land = ground({ w: 260, d: 60, pos: [0, 0.2, 96], color: PALETTE.grassDark, seed: 103, rough: 0.5 });
  g.add(land);
  const r = (i) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
  for (let i = 0; i < 26; i++) {
    const x = -70 + r(i) * 140;
    const z = 78 + r(i + 40) * 26;
    const h = 2.2 + r(i + 7) * 2.6;
    g.add(box({ size: [4 + r(i + 3) * 3, h, 4], pos: [x, 0.2 + h / 2, z], color: i % 3 === 0 ? PALETTE.wallPale : PALETTE.wallWarm, ink: 0.045 }));
    g.add(box({ size: [1.0, 0.7, 0.1], pos: [x + 0.6, 0.2 + h * 0.55, z - 2.02], color: PALETTE.lampWarm, ink: 0 }));
  }
  // a church tower, so the skyline has one thing taller than the houses
  g.add(box({ size: [4.4, 16, 4.4], pos: [14, 8.2, 96], color: PALETTE.wallPale }));
  g.add(box({ size: [5.4, 0.8, 5.4], pos: [14, 16.4, 96], color: PALETTE.roofSlate }));
  g.add(box({ size: [2.4, 3.4, 2.4], pos: [14, 18.3, 96], color: PALETTE.roofSlate }));

  // the place name, in the world, on a road sign by the camera
  g.add(sign({ text: 'ZIERIKZEE', sub: '5 km', size: [3.6, 1.5], pos: [-14, 3.1, 14], rot: [0, 0.34, 0], bg: PALETTE.cream, frame: PALETTE.teal }));
  g.add(cylinder({ r: 0.09, h: 3.0, pos: [-14, 1.5, 14], color: PALETTE.steelDark, ink: 0.04 }));

  g.add(sunDisc([-60, 9, -220], 22, 0xf6c78e));

  return { group: g, tick: (t) => ticks.forEach((f) => f(t)) };
}
