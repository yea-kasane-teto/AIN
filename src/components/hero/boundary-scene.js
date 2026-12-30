import { samplePoints, shapes, toInput } from './boundary-math.js';
import { accuracy, createNetwork, forward, guess, train } from './network-math.js';

const appearing = 1.2;
const totalSteps = 900;
const holding = 3;
const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// Two groups of points; the colored areas show what the network answers everywhere.
export function createBoundaryScene(stage) {
  const { context, color, random } = stage;
  const turn = Math.PI * 2;
  const field = document.createElement('canvas');
  const paint = field.getContext('2d');
  const tints = [channels(color.aqua), channels(color.coral)];
  let shape, points, weights, steps, time, held, image, across = 2, down = 2;
  let answers = new Float32Array(4);

  const pickPoint = () => points[Math.floor(random() * points.length)];
  // -1 to 1 covers the points; the field reaches past them to the screen edges.
  const toX = (x) => stage.width * (.5 + x * .455);
  const toY = (y) => stage.height * (.48 + y * .4);

  function reset() {
    const names = Object.keys(shapes);
    shape = names[Math.floor(random() * names.length)];
    points = samplePoints(shape, random);
    weights = createNetwork([2, 10, 10, 2], random);
    steps = 0;
    time = 0;
    held = 0;
    measure();
  }

  // Read the network on a coarse grid; smooth scaling hides the steps.
  function measure() {
    for (let row = 0; row < down; row += 1) {
      for (let column = 0; column < across; column += 1) {
        const x = (column / (across - 1) - .5) / .455;
        const y = (row / (down - 1) - .48) / .4;
        answers[row * across + column] = forward(weights, toInput(x, y)).at(-1)[1];
      }
    }
  }

  function resize() {
    const size = Math.max(stage.width, stage.height) / 60;
    across = Math.max(2, Math.ceil(stage.width / size) + 1);
    down = Math.max(2, Math.ceil(stage.height / size) + 1);
    field.width = across;
    field.height = down;
    image = paint.createImageData(across, down);
    answers = new Float32Array(across * down);
    if (weights) measure();
  }

  function drawField(strength) {
    answers.forEach((answer, index) => {
      const tint = tints[Number(answer > .5)];
      image.data.set(tint, index * 4);
      image.data[index * 4 + 3] = 255 * strength * (.06 + Math.abs(answer - .5) * .34);
    });
    paint.putImageData(image, 0, 0);
    context.globalAlpha = 1;
    context.imageSmoothingEnabled = true;
    // Grid values belong to cell centers, so stretch half a cell past every edge.
    const stepX = stage.width / (across - 1);
    const stepY = stage.height / (down - 1);
    context.drawImage(field, -stepX / 2, -stepY / 2, stage.width + stepX, stage.height + stepY);
  }

  // Join the places where the answer is exactly half and half.
  function drawBoundary(strength) {
    const stepX = stage.width / (across - 1);
    const stepY = stage.height / (down - 1);
    context.beginPath();
    for (let row = 0; row < down - 1; row += 1) {
      for (let column = 0; column < across - 1; column += 1) {
        const at = (y, x) => answers[(row + y) * across + column + x] - .5;
        const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
        const crossings = [];
        corners.forEach(([y, x], index) => {
          const [nextY, nextX] = corners[(index + 1) % 4];
          const from = at(y, x);
          const to = at(nextY, nextX);
          if (from > 0 === to > 0) return;
          const place = from / (from - to);
          crossings.push([(column + x + (nextX - x) * place) * stepX, (row + y + (nextY - y) * place) * stepY]);
        });
        for (let index = 0; index + 1 < crossings.length; index += 2) {
          context.moveTo(...crossings[index]);
          context.lineTo(...crossings[index + 1]);
        }
      }
    }
    context.globalAlpha = .9 * strength;
    context.strokeStyle = color.light;
    context.lineWidth = 2.2 * stage.unit;
    context.lineCap = 'round';
    context.stroke();
  }

  function drawPoints() {
    const radius = 5.2 * stage.unit;
    points.forEach((point, index) => {
      const shown = Math.max(0, Math.min(1, time / appearing * 2 - index / points.length));
      if (!shown) return;
      const x = toX(point.x);
      const y = toY(point.y);
      context.beginPath();
      if (point.label) context.rect(x - radius * .88, y - radius * .88, radius * 1.76, radius * 1.76);
      else context.arc(x, y, radius, 0, turn);
      context.globalAlpha = shown;
      context.fillStyle = point.label ? color.coral : color.aqua;
      context.fill();
      context.strokeStyle = color.night;
      context.lineWidth = 1.2 * stage.unit;
      context.stroke();
      if (time < appearing || guess(weights, point.input) === point.label) return;
      context.beginPath();
      context.arc(x, y, radius + 4 * stage.unit, 0, turn);
      context.strokeStyle = color.gold;
      context.lineWidth = 1.8 * stage.unit;
      context.stroke();
    });
  }

  function learn(count) {
    train(weights, pickPoint, count, shapes[shape].rate, 16);
    steps += count;
    measure();
  }

  return {
    // The boundary creeps, so half the usual frames look the same and cost less.
    frameRate: 15,
    title: '두 종류의 점을 나누는 신경망',
    status: () => `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.floor(accuracy(weights, points) * 100)}%`,
    reset,
    resize,
    still() {
      reset();
      learn(totalSteps);
      time = appearing;
    },
    advance(seconds) {
      time += seconds;
      if (time > appearing && steps < totalSteps) learn(4);
      else if (steps >= totalSteps) held += seconds;
      if (held < holding) return false;
      reset();
      return true;
    },
    draw() {
      const strength = Math.max(0, Math.min(1, time - appearing + .6));
      drawField(strength);
      drawBoundary(strength);
      stage.clearTitle();
      drawPoints();
    },
  };
}
