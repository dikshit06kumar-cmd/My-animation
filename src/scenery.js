import * as THREE from 'three';
import { INK, PALETTE, box, cylinder, paint, rng, toon, worn, stencilOn, inkMaterial, mesh } from './kit.js';

/* ------------------------------------------------------------------ *
 * The barrier itself, and the things that live on and around it.
 * Built at 0.6 of full size: a 42 m door next to 34 m pillars would put
 * the camera 60 m away to frame one door, which loses the row.
 * ------------------------------------------------------------------ */

const S = 0.6;

export const PILLAR_W = 9 * S;      // 5.4
export const PILLAR_D = 6 * S;      // 3.6
export const PILLAR_H = 36 * S;     // 21.6
export const DOOR_W = 42 * S;       // 25.2
export const DOOR_H = 8.6 * S;      // 5.16
export const SPACING = PILLAR_W + DOOR_W; // 30.6
export const DECK_Y = PILLAR_H - 1.1;

export const SEQ_TITLE = 'OOSTERSCHELDE';

/** One concrete tower: battered faces, a top cap, a lift shaft, a number. */
export function pillar({ pos = [0, 0, 0], number = null, wet = true }) {
  const g = new THREE.Group();
  const tex = worn(PALETTE.steel, 13);
  g.add(box({ size: [PILLAR_W, PILLAR_H, PILLAR_D], pos: [0, PILLAR_H / 2, 0], color: PALETTE.steel, map: tex }));
  g.add(box({ size: [PILLAR_W + 0.5, 1.2, PILLAR_D + 0.5], pos: [0, PILLAR_H - 0.4, 0], color: PALETTE.steelDark }));
  g.add(box({ size: [PILLAR_W + 0.4, 1.4, PILLAR_D + 0.4], pos: [0, 0.7, 0], color: PALETTE.steelDark }));
  // vertical ribs, so the tower has depth in the light
  [-1, 1].forEach((s) => {
    g.add(box({ size: [0.5, PILLAR_H - 2.4, 0.5], pos: [s * (PILLAR_W / 2 - 0.2), PILLAR_H / 2, PILLAR_D / 2 - 0.1], color: PALETTE.steelDark, ink: 0.04 }));
  });
  // the beam the doors hang from
  g.add(box({ size: [PILLAR_W + DOOR_W * 0.5, 1.3, PILLAR_D * 0.8], pos: [PILLAR_W / 2 + DOOR_W * 0.25, DOOR_H + 0.7, 0], color: PALETTE.steelDark }));
  if (wet) {
    const wetBand = box({ size: [PILLAR_W + 0.06, 2.2, PILLAR_D + 0.06], pos: [0, 1.1, 0], color: PALETTE.teal, ink: 0 });
    g.add(wetBand);
  }
  if (number != null) {
    g.add(stencilOn({ text: String(number), w: 2.2, h: 1.6, pos: [0, PILLAR_H * 0.62, PILLAR_D / 2 + 0.02], color: '#2b2422', font: 'bold 150px "DejaVu Sans", Arial, sans-serif' }));
  }
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

/** A steel door on its hinge beam: 0 closed, ~1.45 raised and open. */
export function doorPanel({ pos = [0, 0, 0], angle = 1.35, cols = 3, label = null }) {
  const pivot = new THREE.Group();
  pivot.position.set(pos[0], pos[1] + DOOR_H, pos[2]);
  const slab = new THREE.Group();
  const tex = worn(PALETTE.steelDark, 17);
  slab.add(box({ size: [DOOR_W, DOOR_H, 0.9], pos: [0, -DOOR_H / 2, 0], color: PALETTE.steelDark, map: tex }));
  // stiffening ribs across the face
  for (let r = 0; r < 2; r++) {
    slab.add(box({ size: [DOOR_W * 0.98, 0.34, 1.06], pos: [0, -DOOR_H * (0.3 + r * 0.42), 0], color: PALETTE.steel, ink: 0.045 }));
  }
  for (let c = 0; c < cols; c++) {
    const x = -DOOR_W / 2 + (DOOR_W / cols) * (c + 0.5);
    slab.add(box({ size: [0.34, DOOR_H * 0.94, 1.02], pos: [x, -DOOR_H / 2, 0], color: PALETTE.steel, ink: 0.045 }));
  }
  pivot.add(slab);
  // the stencil rides the slab, so the label stays on the door at any angle
  if (label) {
    slab.add(
      stencilOn({
        text: label,
        w: DOOR_W * 0.18,
        h: DOOR_W * 0.078,
        pos: [0, -DOOR_H * 0.5, 0.47],
        color: '#252122',
        font: 'bold 120px "DejaVu Sans", Arial, sans-serif',
      })
    );
  }
  pivot.userData.slab = slab;
  pivot.userData.setAngle = (a) => {
    pivot.rotation.x = -a;
  };
  pivot.userData.setAngle(angle);
  return pivot;
}

/**
 * A run of pillars and doors.
 * `openAt(i)` returns the door angle for door i, so a single run can show
 * part of the barrier raised and part of it shut.
 */
export function gateRun({ count = 5, pos = [0, 0, 0], angle = 1.35, numbers = true }) {
  const g = new THREE.Group();
  const doors = [];
  for (let i = 0; i < count; i++) {
    g.add(pillar({ pos: [i * SPACING, 0, 0], number: numbers ? 71 - i * 2 : null }));
    if (i < count - 1) {
      const a = typeof angle === 'function' ? angle(i) : angle;
      const d = doorPanel({ pos: [(i + 0.5) * SPACING, 0, 0], angle: a });
      doors.push(d);
      g.add(d);
    }
  }
  g.position.set(pos[0], pos[1], pos[2]);
  g.userData.doors = doors;
  g.userData.setDoorAngle = (i, a) => doors[i] && doors[i].userData.setAngle(a);
  return g;
}

/** The road deck across the top of the barrier, with parapets and lamps. */
export function deck({ from = 0, to = 5, pos = [0, 0, 0], color = PALETTE.road }) {
  const g = new THREE.Group();
  const len = (to - from) * SPACING + PILLAR_W;
  const tex = worn(color, 23);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(len / 8, 1);
  g.add(box({ size: [len, 0.7, PILLAR_D + 5.4], pos: [(from + to) * (SPACING / 2), DECK_Y, 0], color, map: tex }));
  [-1, 1].forEach((s) => {
    g.add(box({ size: [len, 1.1, 0.4], pos: [(from + to) * (SPACING / 2), DECK_Y + 0.9, s * (PILLAR_D + 5.4) / 2], color: PALETTE.steelDark }));
    g.add(box({ size: [len, 0.14, 0.5], pos: [(from + to) * (SPACING / 2), DECK_Y + 1.45, s * (PILLAR_D + 5.4) / 2], color: PALETTE.steel, ink: 0.04 }));
  });
  // a centre line, painted
  g.add(box({ size: [len, 0.03, 0.3], pos: [(from + to) * (SPACING / 2), DECK_Y + 0.37, 0], color: PALETTE.white, ink: 0 }));
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

/** A small coaster passing through an open gap. */
export function coaster({ pos = [0, 0, 0], rot = [0, 0, 0], scale = 1 }) {
  const g = new THREE.Group();
  const tex = worn(0x7a3f34, 29, 'plank');
  const hull = box({ size: [26, 3.4, 7.2], pos: [0, 1.2, 0], color: 0x7a3f34, map: tex });
  g.add(hull);
  g.add(box({ size: [9, 3.6, 5.4], pos: [-6, 4.6, 0], color: PALETTE.white }));
  g.add(box({ size: [10, 0.3, 5.8], pos: [-6, 6.5, 0], color: PALETTE.steelDark }));
  for (let i = 0; i < 4; i++) {
    g.add(box({ size: [1.2, 0.8, 0.06], pos: [-8 + i * 1.6, 5.1, 2.72], color: PALETTE.night, ink: 0 }));
  }
  // containers on deck
  const cols = [PALETTE.rust, PALETTE.teal, PALETTE.steel];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 2; j++) {
      g.add(box({ size: [3.5, 1.5, 2.6], pos: [0.5 + i * 3.9, 3.6 + j * 1.5, -0.8 + j * 1.4], color: cols[(i + j) % 3] }));
    }
  }
  g.add(cylinder({ r: 0.18, h: 5, pos: [4.5, 6.4, 0], color: PALETTE.steelDark, ink: 0.04 }));
  g.scale.setScalar(scale);
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

/** The keeper's hut on the deck: a small brick house with one lit window. */
export function keeperHut({ pos = [0, 0, 0], rot = [0, 0, 0] }) {
  const g = new THREE.Group();
  const tex = worn(PALETTE.brick, 31, 'brick');
  g.add(box({ size: [4.4, 3.2, 3.4], pos: [0, 1.6, 0], color: PALETTE.brick, map: tex }));
  g.add(box({ size: [5, 0.4, 4], pos: [0, 3.3, 0], color: PALETTE.roofSlate }));
  g.add(box({ size: [1.1, 2.1, 0.16], pos: [0.9, 1.05, 1.72], color: PALETTE.brickDark }));
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), new THREE.MeshBasicMaterial({ color: PALETTE.lampWarm }));
  win.position.set(-1.0, 2.0, 1.73);
  g.add(win);
  g.add(box({ size: [1.4, 1.3, 0.14], pos: [-1.0, 2.0, 1.7], color: PALETTE.wallPale, ink: 0.04 }));
  g.add(box({ size: [1.2, 1.1, 0.18], pos: [-1.0, 2.0, 1.72], color: PALETTE.night, ink: 0 }));
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.9), new THREE.MeshBasicMaterial({ color: PALETTE.lampWarm }));
  win2.position.set(-1.0, 2.0, 1.83);
  g.add(win2);
  g.add(box({ size: [0.7, 0.5, 0.4], pos: [1.4, 3.7, -0.4], color: PALETTE.brickDark }));
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

/** The painted board that counts the closures: 28 tallies. */
export function tallyBoard({ pos = [0, 0, 0], rot = [0, 0, 0], n = 28 }) {
  const tex = paint(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = `#${INK.toString(16)}`;
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = `#${INK.toString(16)}`;
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "DejaVu Serif", Georgia, serif';
    ctx.fillText('CLOSURES SINCE 1986', w / 2, 62);
    const r = rng(41);
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / 7);
      const row = i % 7;
      const x = 74 + col * 120;
      const y = 96 + row * 21;
      ctx.save();
      ctx.translate(x + (r() - 0.5) * 4, y);
      ctx.rotate((r() - 0.5) * 0.14);
      ctx.fillRect(0, 0, 4, 20);
      ctx.restore();
    }
    ctx.font = 'bold 76px "DejaVu Sans", Arial, sans-serif';
    ctx.fillText(String(n), w - 66, h - 34);
  });
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.z = 0.04;
  g.add(face);
  g.add(box({ size: [2.5, 1.3, 0.08], color: PALETTE.timberDark, ink: 0.045 }));
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

/** Rain, as instanced streaks that fall on a loop. */
export function rain({ count = 150, area = 30, height = 18, speed = 16, seed = 61, color = 0xbcc7c6 }) {
  const geo = new THREE.BoxGeometry(0.035, 0.75, 0.035);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.frustumCulled = false;
  const r = rng(seed);
  const base = [];
  for (let i = 0; i < count; i++) {
    base.push({
      x: (r() - 0.5) * area,
      z: (r() - 0.5) * area,
      off: r() * height,
      sp: speed * (0.75 + r() * 0.5),
      tilt: (r() - 0.5) * 0.25,
    });
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const s = new THREE.Vector3(1, 1, 1);
  const tick = (t) => {
    for (let i = 0; i < count; i++) {
      const b = base[i];
      const y = height - ((b.off + t * b.sp) % height);
      v.set(b.x, y, b.z);
      e.set(b.tilt, 0, b.tilt * 0.6);
      q.setFromEuler(e);
      s.set(1, 1 + b.tilt, 1);
      m.compose(v, q, s);
      inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
  };
  tick(0);
  return { object: inst, tick };
}

/** Foam where water is being pushed against a door. */
export function foam({ pos = [0, 0, 0], w = 20, d = 6, seed = 71 }) {
  const tex = paint(256, 128, (ctx, cw, ch) => {
    const r = rng(seed);
    ctx.clearRect(0, 0, cw, ch);
    for (let i = 0; i < 160; i++) {
      const a = 0.1 + r() * 0.5;
      ctx.fillStyle = `rgba(240,244,240,${a})`;
      const x = r() * cw;
      const y = ch * 0.35 + r() * ch * 0.6;
      ctx.beginPath();
      ctx.ellipse(x, y, 4 + r() * 22, 2 + r() * 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos[0], pos[1], pos[2]);
  m.userData.texture = tex;
  return m;
}

export { mesh, inkMaterial, toon, cylinder };
