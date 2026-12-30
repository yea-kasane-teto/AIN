const glyphs = [
  '01110 10001 10011 10101 11001 10001 01110', '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00010 00100 01000 11111', '11111 00010 00100 00010 00001 10001 01110',
  '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110',
  '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100',
].map((glyph) => glyph.split(' '));

// How a pen would write each digit: strokes of [x, y] points through the same cells.
const strokes = [
  [[[3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0]], [[3, 2], [1, 4]]],
  [[[1, 1], [2, 0], [2, 6]], [[1, 6], [3, 6]]],
  [[[0, 1], [1, 0], [3, 0], [4, 1], [4, 2], [0, 6], [4, 6]]],
  [[[0, 0], [4, 0], [2, 2], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]],
  [[[3, 0], [0, 3], [0, 4], [4, 4]], [[3, 0], [3, 6]]],
  [[[4, 0], [0, 0], [0, 2], [3, 2], [4, 3], [4, 5], [3, 6], [1, 6], [0, 5]]],
  [[[3, 0], [2, 0], [0, 2], [0, 5], [1, 6], [3, 6], [4, 5], [4, 4], [3, 3], [0, 3]]],
  [[[0, 0], [4, 0], [4, 1], [1, 4], [1, 6]]],
  [[[3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3]],
    [[3, 3], [4, 2], [4, 1], [3, 0]]],
  [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [4, 3]], [[4, 1], [4, 4], [2, 6], [1, 6]]],
];

const between = ([fromX, fromY], [toX, toY], amount) => [fromX + (toX - fromX) * amount, fromY + (toY - fromY) * amount];
const distance = ([fromX, fromY], [toX, toY]) => Math.hypot(toX - fromX, toY - fromY);

// Follow a stroke in small steps and round its corners, as a hand would.
function smoothStroke(line) {
  const points = [line[0]];
  let from = line[0];
  const straight = (to) => {
    const parts = Math.ceil(distance(from, to) * 8);
    for (let part = 1; part <= parts; part += 1) points.push(between(from, to, part / parts));
    from = to;
  };
  line.slice(1, -1).forEach((corner, index) => {
    const before = distance(line[index], corner);
    const after = distance(corner, line[index + 2]);
    const start = between(corner, line[index], Math.min(.5, .55 / before));
    const end = between(corner, line[index + 2], Math.min(.5, .55 / after));
    straight(start);
    for (let part = 1; part <= 6; part += 1) {
      points.push(between(between(start, corner, part / 6), between(corner, end, part / 6), part / 6));
    }
    from = end;
  });
  straight(line.at(-1));
  return points;
}

// Points along every stroke, with the share of the whole path written so far.
export const penPaths = strokes.map((lines) => {
  const paths = lines.map(smoothStroke);
  const total = paths.reduce((sum, path) => sum + path.length, 0);
  let written = 0;
  return paths.map((path) => path.map(([x, y]) => ({ x, y, at: written++ / (total - 1) })));
});

export const columns = 7;
export const rows = 9;

// Shift every digit by up to one cell and vary its brightness, so no two are alike.
export function sampleDigit(random) {
  const label = Math.floor(random() * 10);
  const left = Math.floor(random() * 3);
  const top = Math.floor(random() * 3);
  const input = Float32Array.from({ length: columns * rows }, (_, index) => {
    const x = index % columns - left;
    const y = Math.floor(index / columns) - top;
    return glyphs[label][y]?.[x] === '1' ? .7 + random() * .3 : random() ** 3 * .35;
  });
  return { label, input, left, top };
}

// When the pen reaches each input cell, from 0 to 1; cells it never crosses stay null.
export function writingOrder({ label, left, top }) {
  const points = penPaths[label].flat();
  return Array.from({ length: columns * rows }, (_, index) => {
    const x = index % columns - left;
    const y = Math.floor(index / columns) - top;
    if (glyphs[label][y]?.[x] !== '1') return null;
    return points.reduce((best, point) => {
      const gap = distance([point.x, point.y], [x, y]);
      return gap < best.gap - 1e-9 ? { gap, at: point.at } : best;
    }, { gap: Infinity, at: 0 }).at;
  });
}

export const pictureSize = 16;

// A larger, smoother picture: every pixel blends the four nearest glyph cells.
export function digitPicture(label) {
  const cell = (y, x) => Number(glyphs[label][y]?.[x] === '1');
  return Array.from({ length: pictureSize }, (_, row) => Array.from({ length: pictureSize }, (_, column) => {
    const y = (row - 1) / 2 - .25;
    const x = (column - 3) / 2 - .25;
    const top = Math.floor(y);
    const left = Math.floor(x);
    const down = y - top;
    const right = x - left;
    const value = (cell(top, left) * (1 - right) + cell(top, left + 1) * right) * (1 - down)
      + (cell(top + 1, left) * (1 - right) + cell(top + 1, left + 1) * right) * down;
    return Math.min(1, Math.max(0, (value - .25) * 1.7));
  }));
}
