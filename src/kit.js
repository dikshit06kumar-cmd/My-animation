import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 * One ink colour, one palette, procedural everything.
 * ------------------------------------------------------------------ */

export const INK = 0x351f22;
export const CREAM = 0xf2e8d5;

export const PALETTE = {
  ink: INK,
  cream: 0xf2e8d5,
  paper: 0xe8dcc0,
  wallWarm: 0xd9c4a3,
  wallPale: 0xe6ddca,
  wallBlue: 0xb9c3c0,
  brick: 0xa4705a,
  brickDark: 0x7e5343,
  roof: 0x6b5a52,
  roofSlate: 0x5b6169,
  grass: 0x8a9a63,
  grassDark: 0x6d7c4e,
  mud: 0x6f5b48,
  road: 0x9a938a,
  water: 0x4f7d84,
  waterDeep: 0x35585f,
  waterGrey: 0x6d8890,
  steel: 0x8d959b,
  steelDark: 0x5c6469,
  rust: 0xa4643f,
  timber: 0x9c7a53,
  timberDark: 0x6f5638,
  white: 0xf4efe4,
  sand: 0xd8c9a5,
  stone: 0xb9b0a0,
  red: 0xa2473c,
  teal: 0x3f6f6b,
  brass: 0xb08c4b,
  lampWarm: 0xffd9a0,
  night: 0x2b3138,
};

/* deterministic noise, so every frame renders the same texture */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ *
 * toon shading: three bands, one warm key, one hemisphere fill
 * ------------------------------------------------------------------ */

let gradient = null;
function bandMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([80, 158, 236]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map();

export function toon(color, opts = {}) {
  const key = `${color}|${opts.map || ''}|${opts.transparent ? 't' : 'o'}|${opts.side || 0}`;
  if (!opts.unique && matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({
    color: new THREE.Color(color),
    gradientMap: bandMap(),
    map: opts.map || null,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    emissive: new THREE.Color(opts.emissive ?? 0x000000),
    emissiveIntensity: opts.emissiveIntensity ?? 1,
  });
  if (!opts.unique) matCache.set(key, m);
  return m;
}

/* ------------------------------------------------------------------ *
 * ink outlines: inverted hull, constant thickness in screen space
 * ------------------------------------------------------------------ */

const inkMats = new Map();

export function inkMaterial(width = 0.05) {
  const w = Math.round(width * 1000) / 1000;
  if (inkMats.has(w)) return inkMats.get(w);
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(INK) }, uW: { value: w } },
    vertexShader: /* glsl */ `
      uniform float uW;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        mv.xyz += n * uW * max(1.0, -mv.z * 0.06);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() { gl_FragColor = vec4(uColor, 1.0); }`,
    side: THREE.BackSide,
  });
  inkMats.set(w, m);
  return m;
}

/* ------------------------------------------------------------------ *
 * painted flat colour with wear, drawn once into a canvas
 * ------------------------------------------------------------------ */

export function paint(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = tex.wrapT = opts.wrap ?? THREE.ClampToEdgeWrapping;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

function shade(n, amount) {
  const c = new THREE.Color(n);
  const hsl = {};
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(0.98, Math.max(0.02, hsl.l + amount)));
  return `#${c.getHexString()}`;
}

/** Painted plaster, brick or plank with stains, chips and scratches. */
export function worn(color, seed = 1, kind = 'plaster') {
  return paint(512, 512, (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = hex(color);
    ctx.fillRect(0, 0, w, h);

    if (kind === 'brick') {
      const rows = 16;
      const bh = h / rows;
      for (let y = 0; y < rows; y++) {
        const off = (y % 2) * (w / 16);
        for (let x = -1; x < 8; x++) {
          const bw = w / 8;
          const jitter = (r() - 0.5) * 0.16;
          ctx.fillStyle = shade(color, jitter * 0.5);
          ctx.fillRect(x * bw + off + 2, y * bh + 2, bw - 4, bh - 4);
        }
      }
      ctx.fillStyle = shade(color, -0.12);
      for (let y = 0; y <= rows; y++) ctx.fillRect(0, y * bh - 1, w, 2);
    } else if (kind === 'plank') {
      const n = 10;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = shade(color, (r() - 0.5) * 0.14);
        const y = (i * h) / n;
        ctx.fillRect(0, y + 1, w, h / n - 2);
        ctx.fillStyle = shade(color, -0.18);
        ctx.fillRect(0, y, w, 2);
      }
    }

    // stains
    for (let i = 0; i < 26; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 20 + r() * 90;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(60,44,32,${0.05 + r() * 0.09})`);
      g.addColorStop(1, 'rgba(60,44,32,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    // chips
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(52,36,30,${0.1 + r() * 0.2})`;
      const x = r() * w;
      const y = r() * h;
      ctx.fillRect(x, y, 2 + r() * 8, 1 + r() * 4);
    }
    // fine grain
    ctx.globalAlpha = 0.12;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? '#000' : '#fff';
      ctx.fillRect(r() * w, r() * h, 1, 1);
    }
    ctx.globalAlpha = 1;
  });
}

/** Lettering painted onto a surface (a sign, a stencil, a counting board). */
export function lettering({
  text,
  sub,
  bg = null,
  fg = hex(INK),
  w = 512,
  h = 256,
  border = 0,
  borderColor = null,
  font = 'bold 96px "DejaVu Serif", Georgia, serif',
  subFont = '52px "DejaVu Sans", Arial, sans-serif',
  pad = 0.14,
}) {
  return paint(w, h, (ctx) => {
    if (bg !== null) {
      ctx.fillStyle = hex(bg);
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
    if (border > 0) {
      ctx.strokeStyle = hex(borderColor ?? INK);
      ctx.lineWidth = border;
      ctx.strokeRect(border / 2, border / 2, w - border, h - border);
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font;
    const y = sub ? h * (0.5 - pad * 0.5) : h * 0.52;
    ctx.fillText(text, w / 2, y, w * 0.9);
    if (sub) {
      ctx.font = subFont;
      ctx.fillText(sub, w / 2, h * (0.5 + pad * 1.3), w * 0.9);
    }
  });
}

/** Tileable water: light bands on a flat base, scrolled by the frame. */
export function waterTexture(color = PALETTE.water, seed = 7) {
  return paint(
    512,
    512,
    (ctx, w, h) => {
      const r = rng(seed);
      ctx.fillStyle = hex(color);
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(255,255,255,${0.04 + r() * 0.1})`;
        ctx.lineWidth = 1 + r() * 5;
        const y = r() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) {
          ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 + i) * (3 + r() * 6));
        }
        ctx.stroke();
      }
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = `rgba(20,40,44,${0.05 + r() * 0.08})`;
        ctx.lineWidth = 2 + r() * 6;
        const y = r() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + (r() - 0.5) * 20);
        ctx.stroke();
      }
    },
    { repeat: [1, 1] }
  );
}

/* ------------------------------------------------------------------ *
 * primitives
 * ------------------------------------------------------------------ */

export function mesh(geo, mat, opts = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.cast ?? true;
  m.receiveShadow = opts.receive ?? true;
  return m;
}

export function box({ size, pos = [0, 0, 0], rot = [0, 0, 0], color, map, ink = 0.05, cast, receive, visible = true }) {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const fill = mesh(geo, map ? toon(color ?? PALETTE.white, { map }) : toon(color), { cast, receive });
  g.add(fill);
  if (ink > 0) {
    const out = new THREE.Mesh(geo, inkMaterial(ink));
    out.castShadow = false;
    out.receiveShadow = false;
    g.add(out);
  }
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  g.visible = visible;
  return g;
}

export function cylinder({ r = 0.2, rTop = null, h = 1, seg = 14, pos = [0, 0, 0], rot = [0, 0, 0], color, ink = 0.05, cast, receive }) {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(rTop ?? r, r, h, seg);
  const fill = mesh(geo, toon(color), { cast, receive });
  g.add(fill);
  if (ink > 0) {
    const out = new THREE.Mesh(geo, inkMaterial(ink));
    out.castShadow = false;
    g.add(out);
  }
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

export function plane({ size, pos = [0, 0, 0], rot = [0, 0, 0], mat }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.receiveShadow = true;
  return m;
}

/* a sign board that lives inside the world, never a floating caption */
export function sign({ text, sub, size = [1.6, 0.8], pos = [0, 1.2, 0], rot = [0, 0, 0], bg = PALETTE.paper, fg = hex(INK), border = 10, frame = PALETTE.timberDark, legColor = PALETTE.timber }) {
  const g = new THREE.Group();
  const tex = lettering({ text, sub, bg, fg, border, w: 512, h: 256 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), new THREE.MeshBasicMaterial({ map: tex, transparent: bg === null }));
  face.position.z = 0.03;
  g.add(face);
  const back = box({ size: [size[0], size[1], 0.08], color: frame, ink: 0.04 });
  g.add(back);
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  g.userData.face = face;
  return g;
}

/** A banner on two poles — used where a whole wall of lettering is wanted. */
export function banner({ text, sub, width = 6, height = 1.6, pos = [0, 0, 0], rot = [0, 0, 0], cloth = PALETTE.cream, poleColor = PALETTE.timberDark }) {
  const g = new THREE.Group();
  const tex = lettering({ text, sub, bg: cloth, fg: hex(INK), border: 14, w: 1024, h: 256, font: 'bold 120px "DejaVu Serif", Georgia, serif' });
  const clothMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshToonMaterial({ map: tex, side: THREE.DoubleSide, gradientMap: bandMap() })
  );
  clothMesh.position.y = 2.6;
  clothMesh.castShadow = true;
  g.add(clothMesh);
  [-1, 1].forEach((s) => {
    g.add(cylinder({ r: 0.08, h: 3.4, pos: [(s * width) / 2, 1.7, 0], color: poleColor, ink: 0.045 }));
  });
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

/** Lettering painted straight onto a surface, as a stencil. */
export function stencilOn({ text, w = 2, h = 1, pos = [0, 1, 0], rot = [0, 0, 0], color = hex(INK), font }) {
  const tex = lettering({ text, fg: color, w: 512, h: 256, font: font || 'bold 120px "DejaVu Sans", Arial, sans-serif' });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  return m;
}

/* ------------------------------------------------------------------ *
 * shared props
 * ------------------------------------------------------------------ */

export function lampPost({ pos = [0, 0, 0], h = 3.6, lit = false }) {
  const g = new THREE.Group();
  g.add(cylinder({ r: 0.09, rTop: 0.07, h, pos: [0, h / 2, 0], color: PALETTE.steelDark, ink: 0.045 }));
  g.add(box({ size: [0.34, 0.1, 0.34], pos: [0, h, 0], color: PALETTE.steelDark }));
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.3, 0.24),
    new THREE.MeshBasicMaterial({ color: lit ? PALETTE.lampWarm : PALETTE.steelDark })
  );
  bulb.position.y = h - 0.16;
  g.add(bulb);
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

export function barrel({ pos = [0, 0, 0], color = PALETTE.rust, r = 0.28, h = 0.72 }) {
  const g = new THREE.Group();
  g.add(cylinder({ r, h, pos: [0, h / 2, 0], color, ink: 0.05 }));
  [0.22, 0.5].forEach((f) => g.add(cylinder({ r: r * 1.02, h: 0.05, pos: [0, h * f, 0], color: PALETTE.steelDark, ink: 0 })));
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

export function crate({ size = [0.6, 0.6, 0.6], pos = [0, 0, 0], rot = [0, 0, 0], color = PALETTE.timber, label = null }) {
  const g = new THREE.Group();
  const tex = worn(color, label ? label.length + 3 : 2, 'plank');
  g.add(box({ size, pos: [0, size[1] / 2, 0], rot, color, map: tex }));
  if (label) {
    const st = stencilOn({ text: label, w: size[0] * 0.82, h: size[1] * 0.42, pos: [0, size[1] * 0.56, size[2] / 2 + 0.012] });
    g.add(st);
  }
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

export function plankWalk({ from = [0, 0, 0], to = [10, 0, 0], width = 2.2, color = PALETTE.timberDark }) {
  const g = new THREE.Group();
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dz);
  const tex = worn(color, 11, 'plank');
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(len / 3, width / 3);
  const deck = box({
    size: [len, 0.16, width],
    pos: [(from[0] + to[0]) / 2, 0.08, (from[2] + to[2]) / 2],
    rot: [0, Math.atan2(-dz, dx), 0],
    color,
    map: tex,
  });
  g.add(deck);
  const n = Math.max(2, Math.round(len / 2.4));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    g.add(cylinder({ r: 0.07, h: 0.5, pos: [from[0] + dx * f, 0.25, from[2] + dz * f], color: PALETTE.timberDark, ink: 0.04 }));
  }
  return g;
}

/** A wall with real window reveals and sills, no holes in the outline. */
export function facade({
  size = [8, 5, 0.5],
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  color = PALETTE.wallWarm,
  seed = 3,
  cols = 3,
  rows = 2,
  glass = PALETTE.night,
  lit = false,
  door = false,
  doorColor = PALETTE.brickDark,
}) {
  const g = new THREE.Group();
  const tex = worn(color, seed);
  g.add(box({ size, pos: [0, size[1] / 2, 0], color, map: tex }));

  const usableW = size[0] * 0.78;
  const usableH = size[1] * 0.62;
  const stepX = cols > 1 ? usableW / (cols - 1) : 0;
  const stepY = rows > 1 ? usableH / (rows - 1) : 0;
  const winW = Math.min(0.9, (stepX || usableW) * 0.42);
  const winH = Math.min(1.3, (stepY || usableH) * 0.55);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (door && r === 0 && c === Math.floor(cols / 2)) continue;
      const x = cols > 1 ? -usableW / 2 + c * stepX : 0;
      const y = size[1] * 0.28 + (rows > 1 ? r * stepY : 0);
      const z = size[2] / 2;
      // reveal: a dark recess set back, then the glass, then the frame
      g.add(box({ size: [winW, winH, 0.16], pos: [x, y, z - 0.12], color: PALETTE.night, ink: 0 }));
      const glassMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(winW * 0.92, winH * 0.92),
        new THREE.MeshBasicMaterial({ color: lit ? PALETTE.lampWarm : glass })
      );
      glassMesh.position.set(x, y, z - 0.05);
      g.add(glassMesh);
      g.add(box({ size: [winW + 0.16, 0.1, 0.14], pos: [x, y + winH / 2, z + 0.03], color: PALETTE.wallPale, ink: 0.04 }));
      g.add(box({ size: [winW + 0.16, 0.1, 0.14], pos: [x, y - winH / 2, z + 0.03], color: PALETTE.wallPale, ink: 0.04 }));
      g.add(box({ size: [0.09, winH, 0.14], pos: [x - winW / 2, y, z + 0.03], color: PALETTE.wallPale, ink: 0.04 }));
      g.add(box({ size: [0.09, winH, 0.14], pos: [x + winW / 2, y, z + 0.03], color: PALETTE.wallPale, ink: 0.04 }));
      // sill
      g.add(box({ size: [winW + 0.34, 0.09, 0.22], pos: [x, y - winH / 2 - 0.1, z + 0.07], color: PALETTE.stone, ink: 0.04 }));
    }
  }

  if (door) {
    const dx = 0;
    const dh = Math.min(2.1, size[1] * 0.5);
    g.add(box({ size: [1.2, dh, 0.2], pos: [dx, dh / 2, size[2] / 2 - 0.14], color: PALETTE.night, ink: 0 }));
    g.add(box({ size: [1.0, dh - 0.1, 0.1], pos: [dx, dh / 2 - 0.05, size[2] / 2 - 0.02], color: doorColor, ink: 0.05 }));
    g.add(box({ size: [1.36, 0.12, 0.26], pos: [dx, dh + 0.06, size[2] / 2], color: PALETTE.wallPale, ink: 0.04 }));
  }

  // cornice and plinth, so the wall has a top and a bottom
  g.add(box({ size: [size[0] + 0.3, 0.22, size[2] + 0.28], pos: [0, size[1] - 0.05, 0], color: PALETTE.wallPale, ink: 0.045 }));
  g.add(box({ size: [size[0] + 0.2, 0.4, size[2] + 0.2], pos: [0, 0.14, 0], color: PALETTE.stone, ink: 0.045 }));

  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.set(rot[0], rot[1], rot[2]);
  return g;
}

/** Ground is never a flat strip: a low-displaced plate with wear on it. */
export function ground({ w = 60, d = 60, pos = [0, 0, 0], color = PALETTE.mud, seed = 5, rough = 0.16, segments = 40, map = null }) {
  const geo = new THREE.PlaneGeometry(w, d, segments, segments);
  const r = rng(seed);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const edge = Math.min(1, Math.min(Math.abs(x) / (w / 2), Math.abs(y) / (d / 2)) * 4);
    p.setZ(i, (r() - 0.5) * rough * 2 * Math.max(0.15, edge));
  }
  geo.computeVertexNormals();
  const m = mesh(geo, toon(color, { map: map || worn(color, seed + 1) }), { receive: true, cast: false });
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos[0], pos[1], pos[2]);
  return m;
}

/** Water surface with a painted ripple map that scrolls with the frame. */
export function water({ w = 80, d = 80, pos = [0, 0, 0], color = PALETTE.water, deep = PALETTE.waterDeep, seed = 9 }) {
  const g = new THREE.Group();
  const tex = waterTexture(color, seed);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(w / 12, d / 12);
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d, 1, 1),
    new THREE.MeshToonMaterial({ color, map: tex, gradientMap: bandMap() })
  );
  surface.rotation.x = -Math.PI / 2;
  surface.receiveShadow = true;
  g.add(surface);
  g.userData.texture = tex;
  // an under-lit lip at the waterline keeps it from reading as a flat strip
  g.add(box({ size: [w, 0.5, d], pos: [0, -0.28, 0], color: deep, ink: 0 }));
  g.position.set(pos[0], pos[1], pos[2]);
  return g;
}

/** Sky dome: a gradient, never a flat band. */
export function sky({ radius = 260, top = 0x9fb4bb, bottom = CREAM }) {
  const geo = new THREE.SphereGeometry(radius, 24, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color(top) },
      uBottom: { value: new THREE.Color(bottom) },
    },
    vertexShader: /* glsl */ `
      varying float vY;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vY = normalize(wp.xyz).y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop; uniform vec3 uBottom; varying float vY;
      void main() {
        float t = clamp(vY * 1.6 + 0.25, 0.0, 1.0);
        vec3 c = mix(uBottom, uTop, pow(t, 0.8));
        gl_FragColor = vec4(c, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

/** Soft contact shadow blob under a character's feet. */
export function contactShadow({ r = 0.5, opacity = 0.34 } = {}) {
  const tex = paint(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(40,28,24,${opacity})`);
    g.addColorStop(0.6, `rgba(40,28,24,${opacity * 0.45})`);
    g.addColorStop(1, 'rgba(40,28,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  m.renderOrder = 1;
  return m;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
