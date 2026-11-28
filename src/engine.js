import * as THREE from 'three';
import { DEFS, FOV } from './shots.js';
import { CUTS } from './timing.js';
import { sky } from './kit.js';

export const W = 1080;
export const H = 1920;

/**
 * Monotone cubic time warp: gives the position along the camera path for
 * a beat-normalised time, with zero speed at the first and last key.
 * T = beat times per path key.
 */
export function warpU(T, t) {
  const n = T.length;
  if (n === 1) return 0;
  if (t <= T[0]) return 0;
  if (t >= T[n - 1]) return 1;
  const sec = [];
  for (let i = 0; i < n - 1; i++) sec.push(1 / (n - 1) / (T[i + 1] - T[i]));
  const m = [0];
  for (let i = 1; i < n - 1; i++) m.push((2 * sec[i - 1] * sec[i]) / (sec[i - 1] + sec[i]));
  m.push(0);
  let i = 0;
  while (t > T[i + 1]) i++;
  const h = T[i + 1] - T[i];
  const x = (t - T[i]) / h;
  const x2 = x * x;
  const x3 = x2 * x;
  return (
    (2 * x3 - 3 * x2 + 1) * (i / (n - 1)) +
    (x3 - 2 * x2 + x) * h * m[i] +
    (-2 * x3 + 3 * x2) * ((i + 1) / (n - 1)) +
    (x3 - x2) * h * m[i + 1]
  );
}

const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const quadVS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const quadFS = /* glsl */ `
  precision highp float;
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform float uFocus;
  uniform float uNear;
  uniform float uFar;
  uniform float uMaxBlur;
  varying vec2 vUv;

  // exact inverse of three's packDepthToRGBA (packing.glsl.js)
  float unpackRGBAToDepth(vec4 v) {
    return dot(v, vec4(1.0 / 256.0, 1.0 / 65536.0, 1.0 / 16777216.0, 1.0)) * (255.0 / 256.0);
  }
  // A raw ShaderMaterial gets no automatic output conversion, and the colour
  // buffer reaches this shader already decoded, so the sRGB encode is ours.
  vec3 encodeSRGB(vec3 c) {
    c = clamp(c, 0.0, 1.0);
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }
  float linearize(float d) {
    float ndc = d * 2.0 - 1.0;
    return (2.0 * uNear * uFar) / (uFar + uNear - ndc * (uFar - uNear));
  }

  void main() {
    vec3 base = texture2D(tColor, vUv).rgb;
    float d = linearize(unpackRGBAToDepth(texture2D(tDepth, vUv)));
    float coc = clamp(abs(d - uFocus) / max(0.5, uFocus) * 1.25, 0.0, 1.0);
    float rad = coc * uMaxBlur;

    vec3 acc = base;
    float wsum = 1.0;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7853981;
      float k = 0.55 + 0.45 * mod(float(i), 2.0);
      vec2 off = vec2(cos(a), sin(a)) * rad * k;
      off.x *= 1.78; // keep the disc round in pixels at 9:16
      acc += texture2D(tColor, vUv + off).rgb;
      wsum += 1.0;
    }
    vec3 col = mix(base, acc / wsum, 0.62);

    vec2 p = vUv - 0.5;
    float vig = 1.0 - dot(p, p) * 0.85;
    col *= mix(1.0, vig, 0.5);

    gl_FragColor = vec4(encodeSRGB(col), 1.0);
  }`;

export function shotIndexAt(t) {
  let idx = 0;
  for (let i = 1; i < CUTS.length; i++) if (t >= CUTS[i]) idx = i;
  return Math.min(idx, DEFS.length - 1);
}

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 20, 200);

  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.15, 520);

  const dome = sky({ radius: 300 });
  dome.material.depthWrite = false;
  scene.add(dome);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0008;
  keyLight.shadow.normalBias = 0.05;
  scene.add(keyLight);
  scene.add(keyLight.target);

  // every location lives in the one scene, in its own slot
  const worlds = DEFS.map((def, i) => {
    const w = def.build();
    w.group.position.set(def.origin[0], def.origin[1], def.origin[2]);
    scene.add(w.group);
    return w;
  });

  const colorRT = new THREE.WebGLRenderTarget(W, H, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    samples: 4,
  });
  colorRT.texture.colorSpace = THREE.SRGBColorSpace;

  // Depth must not be filtered: blending the four channels of a packed depth
  // is not the same as blending the depth.
  const depthRT = new THREE.WebGLRenderTarget(W / 2, H / 2, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
  });

  // RGBA packing stores a true 0..1 window depth. The default packing writes
  // 1 - z into eight bits, which both inverts the lookup and quantises a 520 m
  // scene to a few steps, so every pixel came back as "at the near plane" and
  // the whole frame took the maximum circle of confusion.
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: colorRT.texture },
      tDepth: { value: depthRT.texture },
      uFocus: { value: 10 },
      uNear: { value: 0.15 },
      uFar: { value: 520 },
      uMaxBlur: { value: 0.0055 },
    },
    vertexShader: quadVS,
    fragmentShader: quadFS,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat);
  quad.frustumCulled = false;
  postScene.add(quad);

  let lastShot = -1;

  function renderAt(t) {
    const idx = shotIndexAt(t);
    const def = DEFS[idx];
    const start = CUTS[idx];
    const end = CUTS[idx + 1] ?? CUTS[CUTS.length - 1];
    const p = Math.min(1, Math.max(0, (t - start) / Math.max(0.0001, end - start)));

    // camera: evaluate the beat-timed path
    const beats = def.cam.map((k) => k.beat);
    const u = def.cam.length > 1 ? warpU(beats, p) : 0;
    const segs = def.cam.length - 1;
    const seg = Math.min(segs - 1, Math.floor(u * segs));
    const local = u * segs - seg;
    const a = def.cam[seg];
    const b = def.cam[seg + 1];
    const pos = lerp3(a.pos, b.pos, local);
    const look = lerp3(a.look, b.look, local);

    const ox = def.origin[0];
    camera.position.set(pos[0] + ox, pos[1], pos[2]);
    camera.lookAt(look[0] + ox, look[1], look[2]);
    camera.updateMatrixWorld();

    const focus = Math.max(0.6, Math.hypot(look[0] + ox - camera.position.x, look[1] - camera.position.y, look[2] - camera.position.z));
    postMat.uniforms.uFocus.value = focus;

    // sky and fog for this location
    dome.position.copy(camera.position);
    dome.material.uniforms.uTop.value.setHex(def.sky.top);
    dome.material.uniforms.uBottom.value.setHex(def.sky.bottom);
    dome.material.needsUpdate = false;
    scene.fog.color.setHex(def.fog.color);
    scene.fog.near = def.fog.near;
    scene.fog.far = def.fog.far;
    renderer.setClearColor(new THREE.Color(def.fog.color), 1);

    // light: warm key from the upper left of this location
    const L = def.light;
    const d = new THREE.Vector3(L.dir[0], L.dir[1], L.dir[2]).normalize();
    keyLight.position.set(ox + d.x * 46, d.y * 46, d.z * 46);
    keyLight.target.position.set(ox, 0, 0);
    keyLight.target.updateMatrixWorld();
    keyLight.color.setHex(L.color);
    keyLight.intensity = L.intensity;
    keyLight.shadow.camera.left = -L.shadow;
    keyLight.shadow.camera.right = L.shadow;
    keyLight.shadow.camera.top = L.shadow;
    keyLight.shadow.camera.bottom = -L.shadow;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 220;
    keyLight.shadow.camera.updateProjectionMatrix();
    hemi.color.setHex(L.hemiSky);
    hemi.groundColor.setHex(L.hemiGround);
    hemi.intensity = L.hemi;

    // only the shot on screen is animated
    if (lastShot !== idx) lastShot = idx;
    worlds[idx].tick(t);

    // depth pass at half resolution, then the lit pass, then the lens
    scene.overrideMaterial = depthMat;
    renderer.setRenderTarget(depthRT);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;

    renderer.setRenderTarget(colorRT);
    renderer.clear();
    renderer.render(scene, camera);

    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(postScene, postCam);
  }

  function dispose() {
    colorRT.dispose();
    depthRT.dispose();
    postMat.dispose();
    renderer.dispose();
  }

  return { renderAt, dispose, camera, scene, renderer };
}
