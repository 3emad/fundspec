#!/usr/bin/env node
/**
 * Draws the FundSpec logo, a pixel tree bearing gold coins, on a 24x24 grid
 * and writes it as an SVG (favicon and header logo) and a PNG (for GitHub,
 * social cards and anywhere an SVG is not accepted).
 *
 *   node scripts/make-logo.mjs            write website/public/favicon.svg and logo.png
 *   node scripts/make-logo.mjs <dir> v1   write a named variant somewhere else
 *
 * No dependencies: the PNG is encoded here with node:zlib.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const N = 24;
const GREEN = '#1d6b47';
const DEEP = '#134a31';
const INK = '#17201b';
const GOLD = '#f2b632';
const GOLD_DEEP = '#b67d12';
const GOLD_LIGHT = '#ffe08a';
const BARK = '#6b4423';
const SPARK = '#fff2a8';

const blank = () => Array.from({ length: N }, () => Array(N).fill(null));
const rows = (grid, colour, spans) => {
  for (const [row, from, to] of spans) for (let col = from; col <= to; col += 1) grid[row][col] = colour;
};
/** A coin: a square of the given size with its corners cut when it is 4 or larger. */
const coin = (grid, row, col, size) => {
  for (let r = 0; r < size; r += 1)
    for (let c = 0; c < size; c += 1) {
      const corner = (r === 0 || r === size - 1) && (c === 0 || c === size - 1);
      if (!(size >= 4 && corner)) grid[row + r][col + c] = GOLD;
    }
};

const VARIANTS = {
  // First pass: a cut-paper silhouette. Jagged, asymmetric, coins scattered, one falling.
  v1() {
    const g = blank();
    rows(g, GREEN, [[1, 9, 13], [2, 6, 15], [3, 5, 17], [4, 3, 18], [5, 4, 20], [6, 2, 20], [7, 1, 21], [8, 2, 22], [9, 1, 21], [10, 3, 22], [11, 2, 20], [12, 4, 21], [13, 5, 18], [14, 8, 16]]);
    rows(g, INK, [[14, 11, 13], [15, 11, 13], [16, 11, 13], [17, 11, 13], [18, 11, 13], [19, 11, 13], [20, 10, 14], [21, 10, 14], [22, 9, 15]]);
    coin(g, 3, 8, 3); coin(g, 5, 14, 3); coin(g, 8, 4, 3); coin(g, 9, 17, 3); coin(g, 10, 10, 2); coin(g, 18, 17, 2);
    return g;
  },
  // Second pass: one symmetrical mass, two greens plus gold, three coins.
  // The 4x4 coins with cut corners read as crosses, not coins.
  v2() {
    const g = blank();
    const half = { 1: 4, 2: 6, 3: 8, 4: 9, 5: 10, 6: 10, 7: 11, 8: 11, 9: 11, 10: 11, 11: 10, 12: 10, 13: 9, 14: 7 };
    for (const [row, h] of Object.entries(half)) rows(g, GREEN, [[Number(row), 12 - h, 11 + h]]);
    rows(g, DEEP, [[15, 10, 13], [16, 10, 13], [17, 10, 13], [18, 10, 13], [19, 10, 13], [20, 10, 13], [21, 9, 14], [22, 7, 16]]);
    coin(g, 3, 10, 4); coin(g, 8, 4, 4); coin(g, 8, 16, 4);
    return g;
  },
  // Final: the art is 23 cells wide so that 5x5 coins, which are round on a
  // pixel grid, sit on the centre line. Each coin carries a slot so it reads
  // as a coin and not as fruit. The drawing is shifted half a cell when it is
  // written out, to centre it in the 24-cell frame.
  v3() {
    const g = blank();
    const half = { 1: 4, 2: 6, 3: 8, 4: 9, 5: 10, 6: 10, 7: 11, 8: 11, 9: 11, 10: 11, 11: 10, 12: 10, 13: 9, 14: 7 };
    for (const [row, h] of Object.entries(half)) rows(g, GREEN, [[Number(row), 12 - h, 12 + h]]);
    rows(g, DEEP, [[15, 10, 14], [16, 10, 14], [17, 10, 14], [18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 9, 15], [22, 7, 17]]);
    for (const [row, col] of [[2, 10], [8, 4], [8, 16]]) {
      coin(g, row, col, 5);
      rows(g, GOLD_DEEP, [[row + 1, col + 2, col + 2], [row + 2, col + 2, col + 2], [row + 3, col + 2, col + 2]]);
    }
    return g;
  },
  // Fourth pass. The third read as a lollipop with three buttons: an oval on a
  // post, and coin slots that looked like the letter I. Here the canopy has
  // three lobes and the trunk flares where it meets it, so the silhouette is a
  // tree on its own; the coins are lit from the top left instead of slotted; and the
  // trunk is bark brown so it does not vanish on a dark browser tab.
  v4() {
    const g = blank();
    rows(g, GREEN, [[1, 9, 15], [2, 7, 17], [3, 6, 18], [4, 5, 19], [5, 3, 21], [6, 2, 22], [7, 1, 23], [8, 1, 23], [9, 1, 23], [10, 1, 23], [11, 2, 22], [12, 2, 22]]);
    rows(g, DEEP, [[12, 2, 22], [13, 3, 8], [13, 16, 21], [14, 4, 7], [14, 17, 20]]);
    rows(g, GREEN, [[12, 3, 8], [12, 16, 21]]);
    rows(g, BARK, [[13, 9, 15], [14, 9, 15], [15, 10, 14], [16, 10, 14], [17, 10, 14], [18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 9, 15], [22, 7, 17]]);
    for (const [row, col] of [[2, 10], [6, 3], [6, 17]]) {
      coin(g, row, col, 5);
      rows(g, GOLD_LIGHT, [[row + 1, col + 1, col + 2], [row + 2, col + 1, col + 1]]);
      rows(g, GOLD_DEEP, [[row + 4, col + 1, col + 3], [row + 3, col + 4, col + 4], [row + 2, col + 4, col + 4]]);
    }
    return g;
  },
  // Fifth pass: a coin tree. The crown is no longer leaves carrying coins but
  // the coins themselves, stacked one, two, three, so the mark says "money
  // grows here" before it says "tree". Each coin has a dark rim so they stay
  // separate at small sizes. Six large coins turned out to be too few.
  v5() {
    const g = blank();
    rows(g, GREEN, [[4, 10, 14], [5, 8, 16], [6, 7, 17], [7, 6, 18], [8, 5, 19], [9, 4, 20], [10, 4, 20], [11, 3, 21], [12, 3, 21], [13, 3, 21], [14, 3, 21], [15, 4, 20], [16, 6, 18]]);
    rows(g, BARK, [[16, 10, 14], [17, 10, 14], [18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 9, 15], [22, 7, 17]]);
    const disc = [[2, 4], [1, 5], [0, 6], [0, 6], [0, 6], [1, 5], [2, 4]];
    for (const [row, col] of [[1, 9], [6, 5], [6, 13], [11, 1], [11, 9], [11, 17]]) {
      rimmedCoin(g, disc, row, col);
      rows(g, GOLD_LIGHT, [[row + 2, col + 2, col + 3], [row + 3, col + 2, col + 2]]);
    }
    return g;
  },
  // Sixth pass: more coin. Ten coins stacked one, two, three, four make the
  // whole crown, with two more fallen at the foot of the trunk. At this size a
  // rim turns each coin into a square block, so the coins are plain discs lit
  // from the top left, and the foliage between them keeps them apart.
  v6() {
    const g = blank();
    rows(g, GREEN, [[0, 11, 13], [1, 10, 14], [2, 9, 15], [3, 9, 15], [4, 8, 16], [5, 7, 17], [6, 6, 18], [7, 6, 18], [8, 5, 19], [9, 4, 20], [10, 3, 21], [11, 3, 21], [12, 2, 22], [13, 1, 23], [14, 1, 23], [15, 1, 23], [16, 1, 23], [17, 2, 22]]);
    rows(g, DEEP, [[17, 2, 22]]);
    rows(g, BARK, [[18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 10, 14], [22, 9, 15]]);
    const coins = [[1, 10], [5, 7], [5, 13], [9, 4], [9, 10], [9, 16], [13, 1], [13, 7], [13, 13], [13, 19], [18, 3], [18, 17]];
    for (const [row, col] of coins) {
      coin(g, row, col, 5);
      rows(g, GOLD_LIGHT, [[row + 1, col + 1, col + 2], [row + 2, col + 1, col + 1]]);
      rows(g, GOLD_DEEP, [[row + 4, col + 1, col + 3], [row + 3, col + 4, col + 4], [row + 2, col + 4, col + 4]]);
    }
    return g;
  },
  // Seventh pass. Twelve coins were clutter: at favicon size they merged into
  // a gold triangle. One idea is enough. This is the fourth pass's tree with a
  // single large coin at its heart and one sparkle on the coin's shoulder.
  v7() {
    const g = blank();
    rows(g, GREEN, [[1, 9, 15], [2, 7, 17], [3, 6, 18], [4, 5, 19], [5, 3, 21], [6, 2, 22], [7, 1, 23], [8, 1, 23], [9, 1, 23], [10, 1, 23], [11, 2, 22], [12, 2, 22]]);
    rows(g, DEEP, [[12, 2, 22], [13, 3, 8], [13, 16, 21], [14, 4, 7], [14, 17, 20]]);
    rows(g, GREEN, [[12, 3, 8], [12, 16, 21]]);
    rows(g, BARK, [[13, 9, 15], [14, 9, 15], [15, 10, 14], [16, 10, 14], [17, 10, 14], [18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 9, 15], [22, 7, 17]]);
    rimmedCoin(g, [[3, 5], [1, 7], [1, 7], [0, 8], [0, 8], [0, 8], [1, 7], [1, 7], [3, 5]], 3, 8);
    rows(g, GOLD_LIGHT, [[5, 10, 12], [6, 10, 10], [7, 10, 10]]);
    rows(g, SPARK, [[2, 17, 17], [3, 17, 17], [4, 15, 19], [5, 17, 17], [6, 17, 17]]);
    return g;
  },
  // Eighth pass: a triangular tree, like a fir, with a bigger coin. The crown
  // is one stepped triangle, and the coin is eleven cells across, nearly half
  // the width of the frame, so it is the first thing seen at any size.
  v8() {
    const g = blank();
    const half = [0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 9, 10, 11, 11];
    half.forEach((h, row) => rows(g, row === 17 ? DEEP : GREEN, [[row, 12 - h, 12 + h]]));
    rows(g, BARK, [[18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 10, 14], [22, 8, 16]]);
    rimmedCoin(g, [[4, 6], [2, 8], [1, 9], [1, 9], [0, 10], [0, 10], [0, 10], [1, 9], [1, 9], [2, 8], [4, 6]], 6, 7);
    rows(g, GOLD_LIGHT, [[8, 10, 12], [9, 9, 10], [10, 9, 9], [11, 9, 9]]);
    // The sparkle sits on the coin's shoulder and is pale gold, not white, so
    // the arms that reach past the tree still show on a light background.
    rows(g, SPARK, [[5, 16, 16], [6, 16, 16], [7, 14, 18], [8, 16, 16], [9, 16, 16]]);
    return g;
  },
  // Ninth pass. A gold ball hanging in the middle of a fir is a Christmas
  // ornament. Here the coin sits at the foot of the crown, in front of the
  // trunk, so it reads as what the tree stands on and grows from. The crown is
  // a little shorter and broader to make room, and the whole sparkle now fits
  // inside the tree.
  v9() {
    const g = blank();
    const half = [0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 11];
    half.forEach((h, row) => rows(g, row === 15 ? DEEP : GREEN, [[row, 12 - h, 12 + h]]));
    rows(g, BARK, [[16, 10, 14], [17, 10, 14], [18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 10, 14], [22, 8, 16]]);
    rimmedCoin(g, [[4, 6], [2, 8], [1, 9], [1, 9], [0, 10], [0, 10], [0, 10], [1, 9], [1, 9], [2, 8], [4, 6]], 10, 7);
    rows(g, GOLD_LIGHT, [[12, 10, 12], [13, 9, 10], [14, 9, 9], [15, 9, 9]]);
    rows(g, SPARK, [[9, 16, 16], [10, 16, 16], [11, 14, 18], [12, 16, 16], [13, 16, 16]]);
    return g;
  },
  // Tenth pass. The coin moves up and off the centre line, to the left, where
  // it breaks the edge of the crown. Symmetry was what made it an ornament or
  // a ball on a stand; off axis it is a coin caught in the tree. The tall
  // crown and full trunk of the eighth pass return, and the sparkle sits on
  // the coin's right shoulder, at the middle of the tree.
  v10() {
    const g = blank();
    const half = [0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 7, 8, 9, 9, 10, 11, 11];
    half.forEach((h, row) => rows(g, row === 17 ? DEEP : GREEN, [[row, 12 - h, 12 + h]]));
    rows(g, BARK, [[18, 10, 14], [19, 10, 14], [20, 10, 14], [21, 10, 14], [22, 8, 16]]);
    rimmedCoin(g, [[4, 6], [2, 8], [1, 9], [1, 9], [0, 10], [0, 10], [0, 10], [1, 9], [1, 9], [2, 8], [4, 6]], 5, 3);
    rows(g, GOLD_LIGHT, [[7, 6, 8], [8, 5, 6], [9, 5, 5], [10, 5, 5]]);
    rows(g, SPARK, [[4, 13, 13], [5, 13, 13], [6, 11, 15], [7, 13, 13], [8, 13, 13]]);
    return g;
  },
};

/** A round coin with a darker rim, drawn from a list of [first, last] columns per row. */
function rimmedCoin(grid, disc, row, col) {
  disc.forEach(([from, to], r) => {
    for (let c = from; c <= to; c += 1) {
      const [up, down] = [disc[r - 1], disc[r + 1]];
      const edge = c === from || c === to || !up || !down || c < up[0] || c > up[1] || c < down[0] || c > down[1];
      grid[row + r][col + c] = edge ? GOLD_DEEP : GOLD;
    }
  });
}

/** Variants drawn on cells 1 to 23 are shifted left by half a cell to centre them. */
const HALF_CELL_SHIFT = new Set(['v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10']);

function toSvg(grid, shift) {
  const paths = new Map();
  grid.forEach((row, y) => {
    let x = 0;
    while (x < N) {
      const colour = row[x];
      if (!colour) { x += 1; continue; }
      const start = x;
      while (x < N && row[x] === colour) x += 1;
      paths.set(colour, `${paths.get(colour) ?? ''}M${start} ${y}h${x - start}v1h-${x - start}z`);
    }
  });
  const body = [...paths].map(([colour, d]) => `<path fill="${colour}" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${shift ? 0.5 : 0} 0 ${N} ${N}" shape-rendering="crispEdges"><title>FundSpec</title>${body}</svg>\n`;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buffer) => {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, tail]);
};

/** An RGBA PNG: each grid cell is `scale` pixels, with a transparent margin. */
function toPng(grid, scale, margin, shift) {
  const size = N * scale + margin * 2;
  const dx = shift ? Math.floor(scale / 2) : 0;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const line = y * (size * 4 + 1);
    for (let x = 0; x < size; x += 1) {
      const colour = grid[Math.floor((y - margin) / scale)]?.[Math.floor((x - margin + dx) / scale)];
      if (!colour || x - margin + dx < 0 || y < margin) continue;
      const at = line + 1 + x * 4;
      raw[at] = parseInt(colour.slice(1, 3), 16);
      raw[at + 1] = parseInt(colour.slice(3, 5), 16);
      raw[at + 2] = parseInt(colour.slice(5, 7), 16);
      raw[at + 3] = 255;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const FINAL = 'v10';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [outDir, variant = FINAL] = process.argv.slice(2);
const grid = VARIANTS[variant]();
const shift = HALF_CELL_SHIFT.has(variant);
if (outDir) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${variant}.svg`), toSvg(grid, shift));
  writeFileSync(join(outDir, `${variant}.png`), toPng(grid, 20, 16, shift));
  writeFileSync(join(outDir, `${variant}-16.png`), toPng(grid, 1, 0, false));
} else {
  writeFileSync(join(root, 'website/public/favicon.svg'), toSvg(grid, shift));
  writeFileSync(join(root, 'website/public/logo.png'), toPng(grid, 20, 16, shift));
}
console.log(grid.map((row) => row.map((c) => ({ [GREEN]: '#', [DEEP]: '%', [INK]: '|', [GOLD]: 'o', [GOLD_DEEP]: 'i', [GOLD_LIGHT]: '*', [BARK]: '|', [SPARK]: '+' })[c] ?? '.').join('')).join('\n'));
