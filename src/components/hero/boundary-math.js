// Points use -1 to 1 on both axes, so the same data fits every screen shape.
// Room for the title and the start button in the middle of the screen.
export const middle = { x: .56, y: .44 };

// No straight line can split any of these. The harder ones learn in larger steps.
export const shapes = {
  ring: { side: (x, y) => Math.hypot(x, y) - .82, rate: .08 },
  cross: { side: (x, y) => x * y * 3, rate: .03 },
  band: { side: (x, y) => Math.abs(y - .35 * x) - .5, rate: .07 },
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
