// Top-10 word frequency, counted in one byte scan.
//
// Words are lowercase a-z runs separated by whitespace.
// Counting uses an open-addressing table keyed by a
// rolling hash, but every probe compares the actual
// bytes, so hash collisions can never merge two words
// and no string is allocated until the top ten is known.
// The table doubles past seventy percent load, so a
// text of nothing but distinct words cannot fill it.
import fs from 'node:fs';

// Grading puts exactly one case file in /input.
const inputName = fs.readdirSync('/input')[0];
const buf = fs.readFileSync('/input/' + inputName);
const n = buf.length;

let cap = 1024;
while (cap < n / 4) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap).fill(-1);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let distinct = 0;

function grow() {
  const oldStarts = starts;
  const oldLens = lens;
  const oldCounts = counts;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap).fill(-1);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  for (let i = 0; i < oldStarts.length; i++) {
    const st = oldStarts[i];
    if (st < 0) continue;
    const len = oldLens[i];
    let h = 2166136261;
    for (let j = 0; j < len; j++) h = Math.imul(h ^ buf[st + j], 16777619);
    let idx = h & mask;
    while (starts[idx] >= 0) idx = (idx + 1) & mask;
    starts[idx] = st;
    lens[idx] = len;
    counts[idx] = oldCounts[i];
  }
}

let s = -1;
let hash = 0;
for (let i = 0; i <= n; i++) {
  const c = i < n ? buf[i] : 32;
  if (c >= 97 && c <= 122) {
    if (s < 0) {
      s = i;
      hash = 2166136261;
    }
    hash = Math.imul(hash ^ c, 16777619);
  } else if (s >= 0) {
    const len = i - s;
    let idx = hash & mask;
    for (;;) {
      const st = starts[idx];
      if (st < 0) {
        starts[idx] = s;
        lens[idx] = len;
        counts[idx] = 1;
        distinct++;
        if (distinct * 10 > cap * 7) grow();
        break;
      }
      if (lens[idx] === len) {
        let eq = true;
        for (let j = 0; j < len; j++) {
          if (buf[st + j] !== buf[s + j]) {
            eq = false;
            break;
          }
        }
        if (eq) {
          counts[idx]++;
          break;
        }
      }
      idx = (idx + 1) & mask;
    }
    s = -1;
  }
}

// Keep only the ten best: count descending, then the
// word ascending, so an equal count can still displace
// the tenth place on lexicographic order.
const top = [];
for (let i = 0; i < cap; i++) {
  const st = starts[i];
  if (st < 0) continue;
  const c = counts[i];
  if (top.length === 10 && c < top[9][1]) continue;
  top.push([buf.toString('ascii', st, st + lens[i]), c]);
  top.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  if (top.length > 10) top.pop();
}

fs.mkdirSync('/output', { recursive: true });
const outName = inputName.replace(/\.in$/, '.out');
fs.writeFileSync(
  '/output/' + outName,
  top.map((e) => e[0] + ' ' + e[1]).join('\n') + (top.length ? '\n' : ''),
);
