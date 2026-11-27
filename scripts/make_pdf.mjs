#!/usr/bin/env node
/**
 * The voice-over script as a PDF: "Chapter N - Title (start time)" and
 * one paragraph per chapter, timed from sentence_times.json so the PDF
 * and the picture never disagree.
 *
 * No dependency on a PDF library: the file is assembled by hand, which
 * is why the xref offsets are computed here rather than guessed.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const times = JSON.parse(readFileSync(join(ROOT, 'sentence_times.json'), 'utf8'));
const S = times.sentences;

const tc = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const CHAPTERS = [
  { title: 'Zeeland, 1953', from: 1, to: 3 },
  { title: 'A dam that opens', from: 4, to: 6 },
  { title: 'Behind a door', from: 7, to: 11 },
];

const ascii = (s) =>
  s
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E]/g, '');

const esc = (s) => ascii(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

const wrap = (text, width) => {
  const words = ascii(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line.length) line = w;
    else if ((line + ' ' + w).length <= width) line += ' ' + w;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line.length) lines.push(line);
  return lines;
};

const pages = [];
let current = [];
let y = 772;

const WIDTH = 72; // 11pt Courier across an A4 text column

function line(text, { size = 11, bold = false, leading = 16, gap = 0 } = {}) {
  y -= gap;
  if (y < 74) {
    pages.push(current);
    current = [];
    y = 772;
  }
  const font = bold ? 'F2' : 'F1';
  current.push(`BT /${font} ${size} Tf 1 0 0 1 60 ${y.toFixed(1)} Tm (${esc(text)}) Tj ET`);
  y -= leading;
}

function para(text, opts = {}) {
  for (const l of wrap(text, opts.width || WIDTH)) line(l, opts);
}

line('The Sea Got a Door', { size: 20, bold: true, leading: 26 });
line('Voice-over script', { size: 12, leading: 18, gap: 4 });
line(
  `11 shots, ${S.reduce((a, s) => a + (s.words || 0), 0)} words, ${timecodeTotal()} of speech. ${
    times.source === 'voiceover' ? 'Timed to the recorded voice-over.' : 'Estimated timing: no recording was available.'
  }`,
  { size: 9, leading: 14, gap: 6 }
);

function timecodeTotal() {
  return tc(times.total);
}

for (const ch of CHAPTERS) {
  const first = S.find((s) => s.i === ch.from);
  const body = S.filter((s) => s.i >= ch.from && s.i <= ch.to)
    .map((s) => s.text)
    .join(' ');
  line(`Chapter ${CHAPTERS.indexOf(ch) + 1} - ${ch.title} (${tc(first.start)})`, { size: 14, bold: true, leading: 20, gap: 16 });
  para(body, { size: 11, leading: 16 });
  line(`ends ${tc(S.find((s) => s.i === ch.to).end)}`, { size: 9, leading: 12, gap: 2 });
}
pages.push(current);

/* ---- assemble the PDF by hand ------------------------------------ */

const nPages = pages.length;
const pageObj = (i) => 5 + i;
const contentObj = (i) => 5 + nPages + i;

const bodies = new Map();
bodies.set(1, '<< /Type /Catalog /Pages 2 0 R >>');
bodies.set(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(' ')}] /Count ${nPages} >>`);
bodies.set(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
bodies.set(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');

pages.forEach((ops, i) => {
  bodies.set(
    pageObj(i),
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObj(i)} 0 R >>`
  );
  const stream = ops.join('\n');
  bodies.set(contentObj(i), `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
});

const maxObj = 4 + nPages * 2;
let out = '%PDF-1.4\n';
const offsets = new Array(maxObj + 1).fill(0);
for (let n = 1; n <= maxObj; n++) {
  const body = bodies.get(n);
  if (body == null) continue;
  offsets[n] = Buffer.byteLength(out, 'latin1');
  out += `${n} 0 obj\n${body}\nendobj\n`;
}
const xrefAt = Buffer.byteLength(out, 'latin1');
out += `xref\n0 ${maxObj + 1}\n`;
out += '0000000000 65535 f \n';
for (let n = 1; n <= maxObj; n++) {
  out += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`;
}
out += `trailer\n<< /Size ${maxObj + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;

mkdirSync(ROOT, { recursive: true });
writeFileSync(join(ROOT, 'voiceover.pdf'), Buffer.from(out, 'latin1'));
console.log(`voiceover.pdf written: ${nPages} page(s), ${Array.from(Buffer.from(out, 'latin1')).length} bytes`);
