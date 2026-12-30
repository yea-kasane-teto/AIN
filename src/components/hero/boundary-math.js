import { signals } from './network-math.js';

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

// A line holds the places where x * cos(angle) + y * sin(angle) equals offset.
export const lineSide = ({ angle, offset }, { x, y }) => x * Math.cos(angle) + y * Math.sin(angle) - offset;
export const lineAccuracy = (line, points) =>
  points.filter((point) => Number(lineSide(line, point) > 0) === point.label).length / points.length;

// Try lines in every direction and keep the one that splits the points best.
export function bestLine(points) {
  let best = { score: 0 };
  for (let turn = 0; turn < 48; turn += 1) {
    for (let step = -14; step <= 14; step += 1) {
      const line = { angle: turn / 48 * Math.PI * 2, offset: step / 11 };
      const score = lineAccuracy(line, points);
      if (score > best.score) best = { ...line, score };
    }
  }
  return best;
}

// The network turns every place into two scores. Seen from the right side, places with equal
// scores form one upright line; the view only turns, stretches, and slants that plane.
export function bendSpace(weights, points) {
  const look = (x, y) => {
    const [first, second] = signals(weights, toInput(x, y)).at(-1);
    return [second - first, second + first];
  };
  const seen = points.map(({ x, y }) => look(x, y));
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const middleX = mean(seen.map(([x]) => x));
  const middleY = mean(seen.map(([, y]) => y));
  const slant = mean(seen.map(([x, y]) => (x - middleX) * (y - middleY)))
    / Math.max(1e-9, mean(seen.map(([x]) => (x - middleX) ** 2)));
  const heights = seen.map(([x, y]) => y - slant * x);
  const top = Math.min(...heights);
  const bottom = Math.max(...heights);
  const reach = Math.max(1e-9, ...seen.map(([x]) => Math.abs(x)));
  // Keep upper points up where possible, so that they travel less.
  const way = mean(points.map(({ y }, index) => y * (heights[index] - (top + bottom) / 2))) < 0 ? -1 : 1;
  return (x, y) => {
    const [across, along] = look(x, y);
    return [across / reach * .95, way * (along - slant * across - (top + bottom) / 2) / Math.max(1e-9, bottom - top) * 1.8];
  };
}
