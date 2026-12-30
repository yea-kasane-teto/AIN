const glyphs = [
  '01110 10001 10011 10101 11001 10001 01110', '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00010 00100 01000 11111', '11111 00010 00100 00010 00001 10001 01110',
  '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110',
  '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100',
].map((glyph) => glyph.split(' '));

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
  return { label, input };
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
