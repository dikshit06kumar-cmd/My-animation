import * as THREE from 'three';
import { INK, PALETTE, paint, rng, smoothstep } from './kit.js';

/* ------------------------------------------------------------------ *
 * 2D flat people standing inside the 3D world.
 * Large round pale head, calm half-lidded eyes, tiny smile, hair fringe,
 * white collar, tie, small pear-shaped two-tone torso with a pocket patch,
 * thin tapered limbs, dark disc hands. Every shape carries a hand-drawn
 * ink band of varying, slightly wobbly thickness.
 * ------------------------------------------------------------------ */

export const CHARACTER_HEIGHT = 1.76;

const SKIN = '#e8cdb2';
const SKIN_SHADE = '#d6b795';

export const PALS = {
  engineer: { jacket: '#5c6b78', jacket2: '#44525d', trous: '#3b434a', hair: '#4a3b33', tie: '#8c3f38', hat: 'bowler', shoe: '#2a2422' },
  fisherman: { jacket: '#41604c', jacket2: '#2f4a3a', trous: '#33372f', hair: '#5b4636', tie: '#7a6a4f', hat: 'cap', shoe: '#241f1d' },
  keeper: { jacket: '#a08559', jacket2: '#82673f', trous: '#41403a', hair: '#6a5641', tie: '#3f4a52', hat: 'none', shoe: '#241f1d' },
  builder: { jacket: '#8a5347', jacket2: '#6b3d33', trous: '#3e3a36', hair: '#3d3229', tie: '#5b5245', hat: 'none', shoe: '#241f1d' },
  official: { jacket: '#3f4a58', jacket2: '#2d3540', trous: '#333a42', hair: '#8d8377', tie: '#7a3f36', hat: 'top', shoe: '#241f1d' },
};

function partCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** A closed, slightly wobbly path through points — the hand of the line. */
function wobble(ctx, pts, jit = 1.6, seed = 3) {
  const r = rng(seed);
  const j = pts.map(([x, y]) => [x + (r() - 0.5) * jit, y + (r() - 0.5) * jit]);
  ctx.beginPath();
  ctx.moveTo(j[0][0], j[0][1]);
  for (let i = 1; i < j.length; i++) {
    const [px, py] = j[i - 1];
    const [cx, cy] = j[i];
    const mx = (px + cx) / 2 + (r() - 0.5) * jit * 0.5;
    const my = (py + cy) / 2 + (r() - 0.5) * jit * 0.5;
    ctx.quadraticCurveTo(px, py, mx, my);
  }
  ctx.closePath();
}

const ellipsePts = (cx, cy, rx, ry, n = 22, seed = 2, jit = 1.4) => {
  const r = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 0.02;
    out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return out;
};

/** Ink band: a wider stroke under a narrower one, plus a doubled offset line. */
function inkBand(ctx, pts, width, seed) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = `#${INK.toString(16)}`;
  ctx.lineWidth = width;
  wobble(ctx, pts, width * 0.7, seed);
  ctx.stroke();
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = width * 0.45;
  ctx.translate(1.3, 0.9);
  wobble(ctx, pts, width * 0.5, seed + 91);
  ctx.stroke();
  ctx.restore();
}

function headTexture(pal, glasses) {
  return partCanvas(300, 380, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h * 0.53;
    const rx = w * 0.36;
    const ry = h * 0.29;

    // neck
    ctx.fillStyle = SKIN_SHADE;
    ctx.fillRect(cx - 22, cy + ry * 0.6, 44, h * 0.2);

    // head
    inkBand(ctx, ellipsePts(cx, cy, rx + 3, ry + 3, 24, 7, 1.4), 9, 4);
    ctx.fillStyle = SKIN;
    wobble(ctx, ellipsePts(cx, cy, rx, ry, 24, 8, 1.2), 1.2, 8);
    ctx.fill();

    // ear
    ctx.fillStyle = SKIN_SHADE;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.98, cy + 4, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // hair fringe
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.99, cy - ry * 0.35);
    ctx.quadraticCurveTo(cx - rx * 0.9, cy - ry * 1.06, cx, cy - ry * 1.02);
    ctx.quadraticCurveTo(cx + rx * 0.92, cy - ry * 1.04, cx + rx * 0.99, cy - ry * 0.3);
    ctx.quadraticCurveTo(cx + rx * 0.5, cy - ry * 0.72, cx + rx * 0.1, cy - ry * 0.62);
    ctx.quadraticCurveTo(cx - rx * 0.42, cy - ry * 0.78, cx - rx * 0.99, cy - ry * 0.35);
    ctx.closePath();
    ctx.fill();
    inkBand(ctx, [[cx - rx * 0.99, cy - ry * 0.35], [cx - rx * 0.9, cy - ry * 1.04], [cx, cy - ry * 1.03], [cx + rx * 0.92, cy - ry * 1.04], [cx + rx * 0.99, cy - ry * 0.3]], 7, 12);

    const ink = `#${INK.toString(16)}`;

    // half-lidded eyes
    [-1, 1].forEach((s, i) => {
      const ex = cx + s * rx * 0.42;
      const ey = cy + ry * 0.06;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 19, ey);
      ctx.quadraticCurveTo(ex, ey - 12, ex + 19, ey - 1);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(ex + s * 3, ey + 8, 6.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // lid shadow
      ctx.strokeStyle = 'rgba(53,31,34,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 16, ey + 13);
      ctx.quadraticCurveTo(ex, ey + 6, ex + 17, ey + 12);
      ctx.stroke();
    });

    // brows
    [-1, 1].forEach((s) => {
      const ex = cx + s * rx * 0.42;
      ctx.strokeStyle = pal.hair;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 17, cy - ry * 0.26);
      ctx.lineTo(ex + 16, cy - ry * 0.29);
      ctx.stroke();
    });

    // nose and tiny smile
    ctx.strokeStyle = 'rgba(53,31,34,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy + ry * 0.34);
    ctx.quadraticCurveTo(cx + 10, cy + ry * 0.44, cx + 1, cy + ry * 0.48);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + ry * 0.62);
    ctx.quadraticCurveTo(cx, cy + ry * 0.74, cx + 17, cy + ry * 0.6);
    ctx.stroke();

    if (glasses) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 5;
      [-1, 1].forEach((s) => {
        const ex = cx + s * rx * 0.42;
        ctx.beginPath();
        ctx.roundRect(ex - 30, cy - ry * 0.08, 60, 40, 12);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy + 10);
      ctx.lineTo(cx + 10, cy + 10);
      ctx.stroke();
    }

    // hat
    ctx.fillStyle = pal.jacket2;
    inkBand(ctx, hullFor(hatShape(pal.hat, cx, cy - ry * 0.96, rx), 0), 8, 21);
    ctx.fill();
    ctx.fillStyle = pal.jacket;
    wobble(ctx, hatShape(pal.hat, cx, cy - ry * 0.96, rx), 1.2, 22);
    ctx.fill();
    if (pal.hat === 'bowler' || pal.hat === 'top') {
      ctx.fillStyle = pal.jacket2;
      ctx.fillRect(cx - rx * 0.5, cy - ry * 1.18, rx, 12);
    }
  });
}

function hullFor(pts, d, s = 1) {
  return pts.map(([x, y]) => [x * s, y]);
}

function hatShape(kind, cx, top, rx) {
  if (kind === 'top') {
    return [
      [cx - rx * 0.62, top + 6],
      [cx - rx * 0.5, top - 70],
      [cx + rx * 0.5, top - 70],
      [cx + rx * 0.62, top + 6],
      [cx + rx * 1.02, top + 12],
      [cx + rx * 1.02, top + 24],
      [cx - rx * 1.02, top + 24],
      [cx - rx * 1.02, top + 12],
    ];
  }
  if (kind === 'bowler') {
    return [
      [cx - rx * 0.72, top + 30],
      [cx - rx * 0.66, top + 2],
      [cx - rx * 0.3, top - 20],
      [cx + rx * 0.32, top - 18],
      [cx + rx * 0.68, top + 6],
      [cx + rx * 0.74, top + 30],
      [cx + rx * 1.1, top + 40],
      [cx - rx * 1.1, top + 40],
    ];
  }
  if (kind === 'cap') {
    return [
      [cx - rx * 0.86, top + 34],
      [cx - rx * 0.7, top - 4],
      [cx + rx * 0.2, top - 16],
      [cx + rx * 0.66, top + 10],
      [cx + rx * 0.72, top + 34],
      [cx + rx * 1.14, top + 42],
      [cx - rx * 0.86, top + 42],
    ];
  }
  return [
    [cx - rx * 1.1, top - 6],
    [cx + rx * 1.1, top - 6],
    [cx + rx * 0.9, top + 6],
    [cx - rx * 0.9, top + 6],
  ];
}

function torsoTexture(pal) {
  return partCanvas(300, 360, (ctx, w, h) => {
    const cx = w / 2;
    const top = h * 0.12;
    const bot = h * 0.96;
    const shape = (sx) => [
      [cx - 52 * sx, top + 16],
      [cx - 74 * sx, h * 0.42],
      [cx - 92 * sx, bot],
      [cx + 92 * sx, bot],
      [cx + 74 * sx, h * 0.42],
      [cx + 52 * sx, top + 16],
      [cx + 30 * sx, top],
      [cx - 30 * sx, top],
    ];
    inkBand(ctx, shape(1.03), 9, 31);
    ctx.fillStyle = pal.jacket;
    wobble(ctx, shape(1), 1.3, 32);
    ctx.fill();

    // two-tone: the lower panel is a shade darker
    ctx.save();
    wobble(ctx, shape(1), 1.1, 33);
    ctx.clip();
    ctx.fillStyle = pal.jacket2;
    ctx.fillRect(0, h * 0.64, w, h);
    // pocket patch
    ctx.fillStyle = pal.jacket;
    ctx.fillRect(cx + 26, h * 0.5, 44, 40);
    ctx.strokeStyle = `#${INK.toString(16)}`;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx + 26, h * 0.5, 44, 40);
    ctx.restore();

    // white collar and tie
    ctx.fillStyle = '#f4efe4';
    ctx.beginPath();
    ctx.moveTo(cx - 34, top + 6);
    ctx.lineTo(cx, top + 44);
    ctx.lineTo(cx + 34, top + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.tie;
    ctx.beginPath();
    ctx.moveTo(cx - 9, top + 30);
    ctx.lineTo(cx + 9, top + 30);
    ctx.lineTo(cx + 13, h * 0.52);
    ctx.lineTo(cx, h * 0.6);
    ctx.lineTo(cx - 13, h * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `#${INK.toString(16)}`;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

function armTexture(pal) {
  return partCanvas(110, 340, (ctx, w, h) => {
    const cx = w / 2;
    const shape = [
      [cx - 13, 12],
      [cx + 13, 12],
      [cx + 9, h * 0.72],
      [cx + 6, h * 0.86],
      [cx - 6, h * 0.86],
      [cx - 9, h * 0.72],
    ];
    inkBand(ctx, shape, 7, 41);
    ctx.fillStyle = pal.jacket;
    wobble(ctx, shape, 1, 42);
    ctx.fill();
    // sleeve cuff
    ctx.fillStyle = '#f4efe4';
    ctx.fillRect(cx - 9, h * 0.72, 18, 10);
    // dark disc hand
    ctx.fillStyle = `#${INK.toString(16)}`;
    ctx.beginPath();
    ctx.arc(cx, h * 0.9, 13, 0, Math.PI * 2);
    ctx.fill();
  });
}

function legsTexture(pal) {
  return partCanvas(280, 340, (ctx, w, h) => {
    const cx = w / 2;
    [-1, 1].forEach((s, i) => {
      const x = cx + s * 34;
      const shape = [
        [x - 15, 8],
        [x + 15, 8],
        [x + 12, h * 0.82],
        [x + 10, h * 0.9],
        [x - 10, h * 0.9],
        [x - 12, h * 0.82],
      ];
      inkBand(ctx, shape, 7, 51 + i * 7);
      ctx.fillStyle = pal.trous;
      wobble(ctx, shape, 0.9, 52 + i * 7);
      ctx.fill();
      // shoe
      ctx.fillStyle = pal.shoe;
      ctx.beginPath();
      ctx.ellipse(x + s * 4, h * 0.94, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      inkBand(ctx, ellipsePts(x + s * 4, h * 0.94, 22, 10, 14, 55 + i, 0.8), 4, 56 + i);
    });
  });
}

const planeMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, alphaTest: 0.02 });

/**
 * A character. Call `char.userData.tick(t, {nod, sway, yaw})` every frame.
 * Body 1.76 m tall; the caller scales it to fill 40–60% of the frame.
 */
export function character({ pal = 'engineer', glasses = false, scale = 1 } = {}) {
  const p = PALS[pal] || PALS.engineer;
  const g = new THREE.Group();

  const mk = (map, width) => {
    const h = (width * 380) / 300;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, h), planeMat(map));
    return m;
  };

  const legs = mk(legsTexture(p), 0.46);
  legs.position.set(0, 0.28, -0.01);
  g.add(legs);

  const torsoMap = torsoTexture(p);
  const torso = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.54 * (360 / 300)), planeMat(torsoMap));
  torso.position.set(0, 0.84, 0.0);
  g.add(torso);

  const head = mk(headTexture(p, glasses), 0.5);
  head.position.set(0, 1.42, 0.02);
  g.add(head);

  const armL = new THREE.Group();
  armL.position.set(-0.28, 1.12, 0.02);
  const armLMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15 * (340 / 110)), planeMat(armTexture(p)));
  armLMesh.position.y = -0.23;
  armL.add(armLMesh);
  g.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.28, 1.12, 0.02);
  const armRMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15 * (340 / 110)), planeMat(armTexture(p)));
  armRMesh.position.y = -0.23;
  armR.add(armRMesh);
  g.add(armR);

  g.scale.setScalar(scale);

  const phase = (p.jacket.charCodeAt(1) % 17) / 17;

  g.userData.tick = (t, pose = {}) => {
    const { nod = 0.5, sway = 0.5, yaw = 0 } = pose;
    const w = Math.sin(t * 1.9 + phase * 6.28);
    const breathe = Math.sin(t * 1.35 + phase * 3.1);

    g.position.y = w * 0.008 + Math.sin(t * 3.1) * 0.002;
    g.rotation.y = Math.max(-0.7, Math.min(0.7, yaw));

    head.position.y = 1.42 + breathe * 0.006 + Math.sin(t * 1.1 + 1) * 0.004;
    head.rotation.z = Math.sin(t * 1.4 + 0.7) * 0.02;
    head.rotation.x = Math.sin(t * 0.9) * nod * 0.03;

    torso.scale.y = 1 + breathe * 0.008;
    torso.rotation.z = Math.sin(t * 1.2) * 0.012;

    armL.rotation.z = 0.06 + Math.sin(t * 1.5 + 0.4) * sway * 0.09;
    armR.rotation.z = -0.06 - Math.sin(t * 1.35 + 1.2) * sway * 0.09;
    armL.rotation.x = Math.sin(t * 1.1) * 0.05;
    armR.rotation.x = Math.sin(t * 1.25 + 0.8) * 0.05;
  };

  g.userData.parts = { head, torso, armL, armR, legs };
  return g;
}

/** A two-person grouping, turned slightly toward each other. */
export function pair({ a, b, gap = 1.0, scale = 1 }) {
  const g = new THREE.Group();
  const ca = character({ ...a, scale });
  ca.position.x = -gap / 2;
  ca.rotation.y = 0.28;
  const cb = character({ ...b, scale });
  cb.position.x = gap / 2;
  cb.rotation.y = -0.28;
  g.add(ca, cb);
  g.userData.tick = (t) => {
    ca.userData.tick(t, { yaw: 0.28 });
    cb.userData.tick(t, { yaw: -0.28 });
  };
  return g;
}

export { smoothstep, PALETTE };
