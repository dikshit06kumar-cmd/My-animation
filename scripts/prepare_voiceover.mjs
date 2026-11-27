#!/usr/bin/env node
/**
 * Turns the recorded voice-over into (a) an audio file with the long
 * pauses clamped and (b) sentence times the video is cut to.
 *
 * Rule: any silence longer than 0.9 s is cut down to 0.3 s.
 *
 *   node scripts/prepare_voiceover.mjs [path/to/recording.m4a]
 *
 * Writes out/voiceover_trimmed.wav and rewrites sentence_times.json.
 * Needs ffmpeg on PATH (it is on GitHub Actions runners) or falls back
 * to `npx remotion ffmpeg`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = join(ROOT, 'out');

const LONG_PAUSE = 0.9;   // anything longer than this is a pause we cut
const KEEP = 0.3;         // how much of it we keep
const GAP_MIN = 0.16;     // shortest gap we treat as a sentence break
const NOISE_DB = -35;

function ffmpegBin() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return { cmd: 'ffmpeg', pre: [] };
  } catch {
    return { cmd: 'npx', pre: ['remotion', 'ffmpeg'] };
  }
}

function findVoiceover(explicit) {
  if (explicit) return explicit;
  const names = readdirSync(ROOT).filter((f) => /^voiceover.*\.(m4a|wav|mp3|aac|aiff|ogg|flac)$/i.test(f));
  if (!names.length) return null;
  return join(ROOT, names.sort()[0]);
}

function ff(args) {
  const { cmd, pre } = ffmpegBin();
  return execFileSync(cmd, [...pre, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

/** ffmpeg reports to stderr and exits 0, so collect both streams. */
function ffLog(args) {
  const { cmd, pre } = ffmpegBin();
  const res = spawnSync(cmd, [...pre, ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return `${res.stderr || ''}${res.stdout || ''}`;
}

function detectSilences(file, minDur, noise = NOISE_DB) {
  const log = ffLog(['-hide_banner', '-nostats', '-i', file, '-af', `silencedetect=noise=${noise}dB:d=${minDur}`, '-f', 'null', '-']);
  const starts = [...log.matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => parseFloat(m[1]));
  const ends = [...log.matchAll(/silence_end:\s*([\d.]+)/g)].map((m) => parseFloat(m[1]));
  const out = [];
  for (let i = 0; i < starts.length; i++) {
    const s = Math.max(0, starts[i]);
    const e = ends[i] ?? Infinity;
    out.push({ start: s, end: e });
  }
  return out;
}

function duration(file) {
  const log = ffLog(['-hide_banner', '-i', file]);
  const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(log);
  if (!m) return null;
  return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseFloat(m[3]);
}

function main() {
  const src = findVoiceover(process.argv[2]);
  if (!src || !existsSync(src)) {
    console.error('No voice-over found. Put voiceover.m4a (or .wav/.mp3) in the project root.');
    process.exit(1);
  }
  mkdirSync(OUT, { recursive: true });

  const total = duration(src);
  if (!total) {
    console.error('Could not read the duration of', src);
    process.exit(1);
  }
  console.log(`voice-over: ${src}  ${total.toFixed(2)} s`);

  const long = detectSilences(src, LONG_PAUSE).filter((s) => s.end > s.start && s.end - s.start >= LONG_PAUSE);
  const cuts = long.map((s) => ({ start: s.start, end: Math.min(s.end, total - 0.001) }));
  console.log(`pauses over ${LONG_PAUSE}s: ${cuts.length}`);

  // keep everything, but only KEEP seconds of each long pause
  const parts = [];
  let cursor = 0;
  for (const s of cuts) {
    if (s.start > cursor + 0.01) parts.push({ kind: 'audio', from: cursor, to: s.start });
    parts.push({ kind: 'silence', dur: Math.min(KEEP, s.end - s.start) });
    cursor = s.end;
  }
  if (cursor < total - 0.01) parts.push({ kind: 'audio', from: cursor, to: total });

  const filters = [];
  const labels = [];
  parts.forEach((p, i) => {
    if (p.kind === 'audio') {
      filters.push(`[0:a]atrim=start=${p.from.toFixed(3)}:end=${p.to.toFixed(3)},asetpts=N/SR/TB[a${i}]`);
      labels.push(`[a${i}]`);
    } else {
      filters.push(`anullsrc=r=48000:cl=mono,atrim=start=0:end=${p.dur.toFixed(3)},asetpts=N/SR/TB[s${i}]`);
      labels.push(`[s${i}]`);
    }
  });
  const graph = `${filters.join(';')};${labels.join('')}concat=n=${parts.length}:v=0:a=1[out]`;

  const trimmed = join(OUT, 'voiceover_trimmed.wav');
  ff(['-y', '-i', src, '-filter_complex', graph, '-map', '[out]', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le', trimmed]);
  const newTotal = duration(trimmed);
  console.log(`trimmed voice-over: ${newTotal ? newTotal.toFixed(2) : '?'} s -> ${trimmed}`);

  // sentence breaks: the longest remaining gaps, in order
  const gaps = detectSilences(trimmed, GAP_MIN).filter((g) => g.end > g.start);
  const prev = JSON.parse(readFileSync(join(ROOT, 'sentence_times.json'), 'utf8'));
  const n = prev.sentences.length;

  let spans;
  let source = 'voiceover';
  if (gaps.length >= n - 1) {
    const chosen = [...gaps]
      .sort((a, b) => b.end - b.start - (a.end - a.start))
      .slice(0, n - 1)
      .map((g) => (g.start + g.end) / 2)
      .sort((a, b) => a - b);
    const bounds = [0, ...chosen, newTotal ?? 0];
    spans = bounds.slice(0, -1).map((from, i) => ({ start: from, end: bounds[i + 1] }));
  } else {
    // not enough gaps to trust: share the time out by word count
    source = 'proportional';
    const words = prev.sentences.map((s) => s.words || s.text.split(/\s+/).length);
    const sum = words.reduce((a, b) => a + b, 0);
    let at = 0;
    spans = words.map((w) => {
      const dur = ((newTotal ?? 0) * w) / sum;
      const span = { start: at, end: at + dur };
      at += dur;
      return span;
    });
  }

  const sentences = prev.sentences.map((s, i) => ({
    ...s,
    start: Math.round(spans[i].start * 100) / 100,
    end: Math.round(spans[i].end * 100) / 100,
  }));

  const result = {
    source,
    file: 'out/voiceover_trimmed.wav',
    fps: prev.fps || 30,
    note:
      source === 'voiceover'
        ? `Cut to the recorded voice-over; pauses over ${LONG_PAUSE}s clamped to ${KEEP}s.`
        : `Cut to the recorded voice-over by word count: fewer than ${n - 1} sentence gaps were found.`,
    total: Math.round((newTotal ?? sentences[sentences.length - 1].end) * 100) / 100,
    sentences,
  };

  writeFileSync(join(ROOT, 'sentence_times.json'), `${JSON.stringify(result, null, 2)}\n`);
  const rate = sentences.reduce((a, s) => a + (s.words || 0), 0) / result.total;
  console.log(`sentences: ${sentences.length}, total ${result.total} s, ${rate.toFixed(2)} words/s (${source})`);
  if (result.total > 65) console.log('WARNING: longer than 65 s; one shot may need trimming.');
  if (result.total < 39) console.log('WARNING: shorter than 39 s; a beat may need an extra clause.');
}

main();
