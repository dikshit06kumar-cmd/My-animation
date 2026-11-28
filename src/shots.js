import { world1, world2, world3, world4, world5, world6 } from './worldsA.js';
import { world7, world8, world9, world10, world11 } from './worldsB.js';
import { sentenceTime, sentenceEnd } from './timing.js';

/* ------------------------------------------------------------------ *
 * The shot table: where each location lives in the one scene, how the
 * light behaves in it, and the camera path with its beat times.
 *
 * Camera keys are in shot-local metres; the engine adds SLOT * index.
 * `beat` is where along the shot the camera should arrive at that key,
 * taken from the word position of the thing being named. warpU eases
 * between keys with zero speed at the ends.
 * ------------------------------------------------------------------ */

export const SLOT = 300;
export const FOV = 80; // vertical, 9:16

export const DEFS = [
  {
    shot: 1,
    origin: [0, 0, 0],
    build: () => world1(),
    sky: { top: 0x1b2127, bottom: 0x3c4249 },
    fog: { color: 0x252b31, near: 8, far: 130 },
    light: { dir: [-0.55, 1.0, 0.5], color: 0xa8b8c6, intensity: 0.5, hemiSky: 0x2c3641, hemiGround: 0x1a1714, hemi: 0.22, shadow: 40 },
    cam: [
      { beat: 0.0, pos: [6.0, 2.6, 6.0], look: [-1.0, 4.8, -5.5] },
      { beat: 0.57, pos: [4.4, 3.4, 8.6], look: [-1.0, 4.4, -5.0] },
      { beat: 1.0, pos: [3.2, 4.4, 10.6], look: [0.0, 3.0, 0.5] },
    ],
  },
  {
    shot: 2,
    origin: [SLOT, 0, 0],
    build: () => world2(),
    sky: { top: 0xa9c0c6, bottom: 0xf1e7cf },
    fog: { color: 0xd9d3c0, near: 22, far: 190 },
    light: { dir: [-0.7, 0.9, 0.55], color: 0xfff0d0, intensity: 2.6, hemiSky: 0xcfe0e6, hemiGround: 0x8b8a63, hemi: 0.9, shadow: 45 },
    cam: [
      { beat: 0.0, pos: [-4.0, 2.6, 20.0], look: [-2.0, 2.2, 2.0] },
      { beat: 1.0, pos: [-3.2, 2.4, 19.0], look: [-1.0, 2.0, 1.0] },
    ],
  },
  {
    shot: 3,
    origin: [SLOT * 2, 0, 0],
    build: () => world3(),
    sky: { top: 0x8a7f6e, bottom: 0x8a7f6e },
    fog: { color: 0x8a7f6e, near: 12, far: 70 },
    light: { dir: [-0.5, 1.0, 0.6], color: 0xffe9c4, intensity: 1.8, hemiSky: 0xe8dcc0, hemiGround: 0x6b5a40, hemi: 0.8, shadow: 24 },
    cam: [
      { beat: 0.0, pos: [2.4, 5.4, 5.8], look: [-0.3, 1.1, -1.3] },
      { beat: 0.55, pos: [1.7, 4.4, 4.8], look: [-0.4, 1.12, -1.5] },
      { beat: 1.0, pos: [1.0, 3.5, 4.0], look: [-0.6, 1.15, -1.7] },
    ],
  },
  {
    shot: 4,
    origin: [SLOT * 3, 0, 0],
    build: () => world4(),
    sky: { top: 0xb6c7c9, bottom: 0xf2e6cd },
    fog: { color: 0xd6cfba, near: 18, far: 160 },
    light: { dir: [-0.65, 0.95, 0.5], color: 0xfff1d6, intensity: 2.5, hemiSky: 0xd6e3e6, hemiGround: 0x8a8271, hemi: 0.85, shadow: 40 },
    cam: [
      { beat: 0.0, pos: [-4.6, 2.0, 9.0], look: [-4.2, 0.9, 4.2] },
      { beat: 0.55, pos: [-2.6, 1.9, 8.0], look: [-1.0, 1.0, 3.0] },
      { beat: 1.0, pos: [-0.6, 1.85, 7.2], look: [1.2, 1.1, 1.5] },
    ],
  },
  {
    shot: 5,
    origin: [SLOT * 4, 0, 0],
    build: () => world5(),
    sky: { top: 0xa9a99a, bottom: 0xa9a99a },
    fog: { color: 0xa9a99a, near: 14, far: 80 },
    light: { dir: [-0.45, 1.0, 0.55], color: 0xfff2d2, intensity: 2.2, hemiSky: 0xdde3e0, hemiGround: 0x7a7466, hemi: 0.85, shadow: 26 },
    cam: [
      { beat: 0.0, pos: [2.6, 3.8, 8.6], look: [0.2, 2.6, -1.2] },
      { beat: 0.6, pos: [1.6, 2.7, 6.4], look: [-0.4, 1.7, -0.6] },
      { beat: 1.0, pos: [0.6, 2.0, 5.4], look: [-2.4, 1.3, 0.2] },
    ],
  },
  {
    shot: 6,
    origin: [SLOT * 5, 0, 0],
    build: () => world6(),
    sky: { top: 0x7d8b91, bottom: 0xb9c3bf },
    fog: { color: 0x8f9a9c, near: 35, far: 260 },
    light: { dir: [-0.6, 1.0, 0.45], color: 0xe8e4d6, intensity: 2.1, hemiSky: 0xa8b4b6, hemiGround: 0x4a5254, hemi: 0.7, shadow: 60 },
    cam: [
      { beat: 0.0, pos: [-6.0, 6.5, 14.0], look: [0.0, 9.0, -6.0] },
      { beat: 0.55, pos: [-3.0, 11.5, 10.0], look: [2.0, 13.0, -6.0] },
      { beat: 1.0, pos: [-0.5, 16.0, 6.5], look: [3.5, 18.0, -6.0] },
    ],
  },
  {
    shot: 7,
    origin: [SLOT * 6, 0, 0],
    build: () => world7(),
    sky: { top: 0x9fb6bd, bottom: 0xf1dfc1 },
    fog: { color: 0xc9d3cd, near: 45, far: 330 },
    light: { dir: [-0.6, 0.75, 0.5], color: 0xffe3b0, intensity: 2.8, hemiSky: 0xc7d6d8, hemiGround: 0x5c5346, hemi: 0.7, shadow: 70 },
    cam: [
      { beat: 0.0, pos: [-8.0, 7.5, 26.0], look: [55.0, 13.0, -1.0] },
      { beat: 0.55, pos: [-5.0, 7.9, 21.0], look: [62.0, 12.4, -1.0] },
      { beat: 1.0, pos: [-2.0, 8.2, 16.0], look: [70.0, 12.0, -1.0] },
    ],
  },
  {
    shot: 8,
    origin: [SLOT * 7, 0, 0],
    build: () => world8(),
    sky: { top: 0xa8bec4, bottom: 0xf3e2c4 },
    fog: { color: 0xccd6d0, near: 45, far: 300 },
    light: { dir: [0.6, 0.85, 0.45], color: 0xfff0cc, intensity: 2.6, hemiSky: 0xc9d8da, hemiGround: 0x5e5548, hemi: 0.72, shadow: 70 },
    cam: [
      { beat: 0.0, pos: [4.0, 6.0, 38.0], look: [14.0, 4.0, 0.0] },
      { beat: 0.6, pos: [10.0, 5.4, 34.0], look: [15.0, 3.6, 0.0] },
      { beat: 1.0, pos: [17.0, 4.8, 30.0], look: [16.0, 3.4, 0.0] },
    ],
  },
  {
    shot: 9,
    origin: [SLOT * 8, 0, 0],
    build: () => world9({ start: sentenceTime(9), end: sentenceTime(10) }),
    sky: { top: 0x4a565c, bottom: 0x8d979a },
    fog: { color: 0x6b787c, near: 16, far: 170 },
    light: { dir: [-0.7, 0.85, 0.4], color: 0xc8d4d6, intensity: 1.5, hemiSky: 0x859396, hemiGround: 0x33403f, hemi: 0.8, shadow: 60 },
    cam: [
      { beat: 0.0, pos: [-10.0, 8.5, 30.0], look: [4.0, 9.0, 0.0] },
      { beat: 0.6, pos: [-8.4, 8.0, 28.6], look: [5.0, 8.4, 0.0] },
      { beat: 1.0, pos: [-7.6, 7.8, 28.0], look: [6.0, 8.0, 0.0] },
    ],
  },
  {
    shot: 10,
    origin: [SLOT * 9, 0, 0],
    build: () => world10(),
    sky: { top: 0xb2c4c8, bottom: 0xf1e3c8 },
    fog: { color: 0xbfc9c2, near: 35, far: 250 },
    light: { dir: [-0.5, 1.0, 0.5], color: 0xffe9c0, intensity: 2.4, hemiSky: 0xd2dedd, hemiGround: 0x574f42, hemi: 0.7, shadow: 55 },
    cam: [
      { beat: 0.0, pos: [7.6, 22.4, 12.0], look: [0.5, 21.4, 3.0] },
      { beat: 0.5, pos: [6.8, 22.3, 11.3], look: [1.0, 21.5, 3.2] },
      { beat: 1.0, pos: [6.0, 22.2, 10.6], look: [1.6, 21.6, 3.4] },
    ],
  },
  {
    shot: 11,
    origin: [SLOT * 10, 0, 0],
    build: () => world11({ start: sentenceTime(11), end: sentenceEnd(11) }),
    sky: { top: 0x5d6472, bottom: 0xf0b98a },
    fog: { color: 0x8b7a72, near: 60, far: 360 },
    light: { dir: [-0.8, 0.55, 0.3], color: 0xffb978, intensity: 2.0, hemiSky: 0x6a6f86, hemiGround: 0x3a3128, hemi: 0.55, shadow: 80 },
    cam: [
      { beat: 0.0, pos: [-26.0, 12.0, 44.0], look: [6.0, 10.0, 4.0] },
      { beat: 0.55, pos: [-18.0, 11.5, 40.0], look: [8.0, 9.5, 6.0] },
      { beat: 1.0, pos: [-10.0, 11.0, 36.0], look: [10.0, 9.0, 8.0] },
    ],
  },
];

/* `sentenceEnd` is needed for the last shot's closing beat. */
export const TOTAL_SLOT_WIDTH = SLOT * DEFS.length;
