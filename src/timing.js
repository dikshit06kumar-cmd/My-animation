import times from '../sentence_times.json';

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const SENTENCES = times.sentences;

/**
 * Shot boundaries in seconds, taken from the real sentence ends.
 * One shot holds one location; where a shot carries two sentences both
 * times are kept, so the camera can reach its second subject on the
 * second sentence rather than on the cut.
 */
export const CUTS = [0, ...SENTENCES.map((s) => s.end)];

export const TOTAL_SECONDS = CUTS[CUTS.length - 1];
export const TOTAL_FRAMES = Math.round(TOTAL_SECONDS * FPS);

/** Sentences grouped per shot (most shots hold one, some hold two). */
export const SHOTS = SENTENCES.reduce((acc, s) => {
  const at = acc.findIndex((x) => x.shot === s.shot);
  if (at === -1) acc.push({ shot: s.shot, sentences: [s] });
  else acc[at].sentences.push(s);
  acc.sort((a, b) => a.shot - b.shot);
  return acc;
}, []);

/** Absolute beat time of sentence n (1-based), in seconds. */
export function sentenceTime(n) {
  const s = SENTENCES.find((x) => x.i === n);
  return s ? s.start : 0;
}

/** Absolute beat time of the end of sentence n, in seconds. */
export function sentenceEnd(n) {
  const s = SENTENCES.find((x) => x.i === n);
  return s ? s.end : TOTAL_SECONDS;
}

/** Which shot is on screen at time t (seconds). */
export function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    const start = CUTS[i];
    if (t >= start) return { index: i, shot: SHOTS[i].shot, start, end: CUTS[i + 1] };
  }
  return { index: 0, shot: SHOTS[0].shot, start: 0, end: CUTS[1] };
}

/** 0..1 through the shot on screen at t. */
export function shotProgress(t) {
  const { start, end } = shotAt(t);
  const span = Math.max(0.0001, end - start);
  return Math.min(1, Math.max(0, (t - start) / span));
}

/** Cream dip opacity at time t, 0.4 s wide and centred on every cut. */
export function dipAt(t) {
  const half = 0.2;
  let best = 0;
  for (let i = 1; i < CUTS.length; i++) {
    const d = Math.abs(t - CUTS[i]);
    if (d < half) best = Math.max(best, 1 - d / half);
  }
  return best;
}
