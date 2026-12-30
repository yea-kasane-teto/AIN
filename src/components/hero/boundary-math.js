// Points use -1 to 1 on both axes, so the same data fits every screen shape.
// Room for the title and the start button in the middle of the screen.
export const middle = { x: .56, y: .44 };

// The wave takes longer to learn, so it moves in larger steps.
export const shapes = {
  ring: { side: (x, y) => Math.hypot(x, y) - .82, rate: .08 },
  wave: { side: (x, y) => y - .55 * Math.sin(x * 3.4), rate: .12 },
};

// The network reads the position at twice the scale, which speeds up learning.
export const toInput = (x, y) => Float32Array.of(x * 2, y * 2);

export function samplePoints(shape, random, count = 190) {
  const points = [];
  while (points.length < count) {
    const x = random() * 2 - 1;
    const y = random() * 2 - 1;
    const side = shapes[shape].side(x, y);
    if (Math.abs(side) < .07 || (Math.abs(x) < middle.x && Math.abs(y) < middle.y)) continue;
    points.push({ x, y, label: Number(side > 0), input: toInput(x, y) });
  }
  return points;
}
