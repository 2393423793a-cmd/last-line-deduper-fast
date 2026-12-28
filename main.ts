// Last-Line Deduper: keep each distinct line once, at its last occurrence,
// in the order of those last occurrences. Byte-exact; LF is the only line end.
//
// Walk the buffer backwards line by line: the first time a line is met from
// the end is its last occurrence, so kept lines are compacted in place into
// the suffix of the same buffer and the answer is that suffix. One
// open-addressing table holds every distinct line seen so far. A slot is
// [key-or-position, length, hash, key2-or-hash2]: lines up to 8 bytes are
// stored as their exact packed bytes, lines of 9-64 bytes by two independent
// 32-bit hashes over every byte, and longer lines by hash plus a full byte
// compare against their compacted copy (which later writes never touch).
// The table doubles at 70% load. This compact shape was chosen by measuring
// fresh-process CPU time, which is how each test case is run.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in'));
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

let sz = 1024;
while (sz < n / 8 && sz < 524288) sz <<= 1;
let t = new Int32Array(sz * 4), mask = sz - 1, shift = 32 - Math.log2(sz), cnt = 0, lim = (sz * 0.7) | 0;
let end = n - 1, w = n;
while (end >= 0) {
  let i = end, h = 0x811c9dc5, h2 = 0x9e3779b9;
  while (i > 0) {
    const b = buf[i - 1];
    if (b === 10) break;
    i--;
    h = Math.imul(h ^ b, 0x01000193);
    h2 = Math.imul(h2 ^ b, 0x85ebca6b);
  }
  const start = i, len = end - i;
  let lo = 0, hi = 0;
  if (len <= 8) {
    for (let j = 0; j < len; j++) {
      if (j < 4) lo |= buf[start + j] << (j * 8);
      else hi |= buf[start + j] << ((j - 4) * 8);
    }
    if (len === 0) lo = 1;
  }
  let keep = false, slot = -1;
  let idx = Math.imul(h ^ len, 2654435761) >>> shift;
  while (true) {
    const base = idx << 2;
    if (t[base + 1] === 0 && t[base] === 0) {
      if (cnt >= lim) {
        const nt = new Int32Array(t.length * 2), nm = (nt.length >> 2) - 1, ns = shift - 1;
        for (let j = 0; j < t.length; j += 4) {
          if (t[j + 1] || t[j]) {
            let x = Math.imul(t[j + 2] ^ t[j + 1], 2654435761) >>> ns;
            while (nt[(x << 2) + 1] || nt[x << 2]) x = (x + 1) & nm;
            nt[x << 2] = t[j];
            nt[(x << 2) + 1] = t[j + 1];
            nt[(x << 2) + 2] = t[j + 2];
            nt[(x << 2) + 3] = t[j + 3];
          }
        }
        t = nt; mask = nm; shift = ns; lim = ((nt.length >> 2) * 0.7) | 0;
        idx = Math.imul(h ^ len, 2654435761) >>> shift;
        continue;
      }
      t[base] = len <= 8 ? lo : 0;
      t[base + 1] = len;
      t[base + 2] = h;
      t[base + 3] = len <= 8 ? hi : h2;
      keep = true; slot = base; cnt++;
      break;
    }
    if (t[base + 1] === len && t[base + 2] === h &&
        (len <= 8 ? (t[base] === lo && t[base + 3] === hi)
                  : len <= 64 ? t[base + 3] === h2
                  : buf.compare(buf, t[base] - 1, t[base] - 1 + len, start, start + len) === 0)) break;
    idx = (idx + 1) & mask;
  }
  if (keep) {
    w -= len + 1;
    if (len > 8) t[slot] = w + 1;
    if (w !== start) {
      // Copy backwards: the destination is at or after the source.
      if (len <= 8) { for (let j = len; j >= 0; j--) buf[w + j] = buf[start + j]; }
      else buf.copy(buf, w, start, end + 1);
    }
  }
  end = start - 1;
}
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', buf.subarray(w));
