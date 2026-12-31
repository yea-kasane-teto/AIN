import { samplePoints, shapes, toInput } from './boundary-math.js';
import { clamp, createStory, mix, part, stagger } from './motion.js';
import { createNetwork, forward, guess, train } from './network-math.js';

// Seconds spent on every step of the story.
const story = createStory({ lines: 4.2, learn: 14, test: 5.8 });
const lessonSteps = 900;
const stepsPerSecond = 68;
const newPoints = 40;
const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// Every neuron draws one straight line. The network learns to join them into a bent boundary
// between two groups of points, then answers for points it has never seen.
export function createBoundaryScene(stage) {
  const { context, color, random } = stage;
  const turn = Math.PI * 2;
  const field = document.createElement('canvas');
  const paint = field.getContext('2d');
  const tints = [channels(color.aqua), channels(color.coral)];
  let points, fresh, rate, weights, steps, time, score, checked;
  let image, across = 2, down = 2;
  let answers = new Float32Array(4), boundary = [];
  const gridBuffers = [];
  let grid = [];

  const at = (name) => story.at(name, time);
  const pickPoint = () => points[Math.floor(random() * points.length)];
  // -1 to 1 covers the points; the field reaches past them to the screen edges.
  const toX = (x) => stage.width * (.5 + x * .455);
  const toY = (y) => stage.height * (.48 + y * .4);

  function reset() {
    const names = Object.keys(shapes);
    const shape = names[Math.floor(random() * names.length)];
    rate = shapes[shape].rate;
    points = samplePoints(shape, random);
    fresh = samplePoints(shape, random, newPoints);
    weights = createNetwork([2, 10, 10, 2], random);
    steps = 0;
    time = 0;
    checked = false;
  }

  // Read the network on a coarse grid; smooth scaling hides the steps.
  function measure() {
    for (let i = 0; i < grid.length; i += 1) {
      answers[i] = forward(weights, grid[i], gridBuffers).at(-1)[1];
    }
    if (image) {
      answers.forEach((answer, index) => {
        image.data.set(tints[Number(answer > .5)], index * 4);
        image.data[index * 4 + 3] = 255 * (.06 + Math.abs(answer - .5) * .34);
      });
      paint.putImageData(image, 0, 0);
    }
    points.forEach((point) => { point.wrong = guess(weights, point.input) !== point.label; });
    score = points.filter(({ wrong }) => !wrong).length / points.length;
    findBoundary();
  }

  // Short pieces that join the places where the answer is exactly half and half.
  function findBoundary() {
    boundary = [];
    const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
    const place = (row, column) => [(column / (across - 1) - .5) / .455, (row / (down - 1) - .48) / .4];
    for (let row = 0; row < down - 1; row += 1) {
      for (let column = 0; column < across - 1; column += 1) {
        const value = (y, x) => answers[(row + y) * across + column + x] - .5;
        // Most cells lie entirely on one side of the boundary.
        const above = value(0, 0) > 0;
        if ((value(0, 1) > 0) === above && (value(1, 0) > 0) === above &&
            (value(1, 1) > 0) === above) continue;
        const crossings = [];
        corners.forEach(([y, x], index) => {
          const [nextY, nextX] = corners[(index + 1) % 4];
          const from = value(y, x);
          const to = value(nextY, nextX);
          if (from > 0 === to > 0) return;
          const share = from / (from - to);
          crossings.push(place(row + mix(y, nextY, share), column + mix(x, nextX, share)));
        });
        for (let index = 0; index + 1 < crossings.length; index += 2) boundary.push([crossings[index], crossings[index + 1]]);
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
    grid = Array.from({ length: answers.length }, (_, i) => toInput(
      ((i % across) / (across - 1) - .5) / .455,
      (Math.floor(i / across) / (down - 1) - .48) / .4,
    ));
    if (weights) measure();
  }

  function drawField(strength) {
    if (strength <= 0) return;
    context.globalAlpha = strength;
    context.imageSmoothingEnabled = true;
    // Grid values belong to cell centers, so stretch half a cell past every edge.
    const stepX = stage.width / (across - 1);
    const stepY = stage.height / (down - 1);
    context.drawImage(field, -stepX / 2, -stepY / 2, stage.width + stepX, stage.height + stepY);
  }

  function drawBoundary(strength) {
    if (strength <= 0) return;
    context.beginPath();
    boundary.forEach(([from, to]) => {
      context.moveTo(toX(from[0]), toY(from[1]));
      context.lineTo(toX(to[0]), toY(to[1]));
    });
    context.globalAlpha = .9 * strength;
    context.strokeStyle = color.light;
    context.lineWidth = 2.2 * stage.unit;
    context.lineCap = 'round';
    context.stroke();
  }

  // Every neuron of the first layer answers zero along one straight line, which moves as it learns.
  function drawNeurons() {
    const drawn = clamp((at('lines') - .38) / .56);
    const alpha = mix(.75, .4, part(at('learn'), 0, .12)) * (1 - part(at('test'), 0, .14));
    if (!drawn || !alpha) return;
    context.strokeStyle = color.gold;
    context.lineWidth = 1.4 * stage.unit;
    context.globalAlpha = alpha;
    for (let index = 0; index < 10; index += 1) {
      const [x, y, bias] = weights[0].subarray(index * 3, index * 3 + 3);
      const size = Math.hypot(x, y);
      const [normalX, normalY, offset] = [x / size, y / size, -bias / size / 2];
      // The line grows from its middle to both ends, past the edges of the screen.
      const reach = 2 * stagger(drawn, index, 10, .35);
      context.beginPath();
      [-reach, reach].forEach((along) =>
        context.lineTo(toX(normalX * offset - normalY * along), toY(normalY * offset + normalX * along)));
      context.stroke();
    }
  }

  function drawPoint([x, y], { label }, { shown = 1, alpha = 1, ring = 0, scale = 1 }) {
    const { unit } = stage;
    const radius = 5.2 * unit * shown * scale;
    context.beginPath();
    if (label) context.rect(x - radius * .88, y - radius * .88, radius * 1.76, radius * 1.76);
    else context.arc(x, y, radius, 0, turn);
    context.globalAlpha = alpha * Math.min(1, shown);
    context.fillStyle = label ? color.coral : color.aqua;
    context.fill();
    context.strokeStyle = color.night;
    context.lineWidth = 1.2 * unit;
    context.stroke();
    if (!ring) return;
    context.beginPath();
    context.arc(x, y, radius + 4 * unit, 0, turn);
    context.globalAlpha = alpha * ring;
    context.strokeStyle = color.gold;
    context.lineWidth = 1.8 * unit;
    context.stroke();
  }

  const arrival = (index) => stagger(clamp((at('test') - .1) / .56), index, newPoints, .2);

  function drawPoints() {
    const appearing = clamp(at('lines') / .4);
    const learning = part(at('learn'), 0, .06);
    // Old points step back when new ones arrive.
    const old = 1 - .82 * part(at('test'), 0, .14);
    points.forEach((point, index) => {
      const shown = stagger(appearing, index, points.length, .2);
      if (shown) drawPoint([toX(point.x), toY(point.y)], point, { shown, alpha: old, ring: learning * Number(point.wrong) });
    });
    if (!at('test')) return;
    fresh.forEach((point, index) => {
      const shown = arrival(index);
      if (!shown) return;
      const landed = clamp(shown * 4 - 3);
      drawPoint([toX(point.x), toY(point.y) - (1 - shown) * 34 * stage.unit], point,
        { shown, scale: 1.35, ring: landed * Number(point.wrong) });
    });
  }

  function status() {
    const beat = story.beat(time);
    if (beat === 'lines') return at('lines') < .38 ? '두 종류의 점이 있어요' : '뉴런마다 선을 하나씩 그어요';
    if (beat === 'learn') return `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.floor(score * 100)}%`;
    const seen = fresh.filter((_, index) => arrival(index) >= 1);
    return `새로운 점 ${seen.length}개 중 ${seen.filter(({ wrong }) => !wrong).length}개 정답`;
  }

  function learn(seconds) {
    const { start, end } = story.spans.learn;
    if (time < start || checked) return;
    const wanted = Math.min(lessonSteps, Math.floor((time - start) * stepsPerSecond) + 1);
    const count = Math.min(8, wanted - steps);
    if (count > 0) {
      train(weights, pickPoint, count, rate, 16);
      steps += count;
      measure();
    }
    if (time < end) return;
    // A slow device finishes learning before the story moves on.
    if (steps < lessonSteps) {
      time = end - seconds;
      return;
    }
    fresh.forEach((point) => { point.wrong = guess(weights, point.input) !== point.label; });
    checked = true;
  }

  return {
    title: '두 종류의 점을 나누는 신경망',
    // The boundary creeps while it learns, so half the usual frames look the same and cost less.
    get frameRate() { return story.beat(time) === 'learn' ? 15 : 30; },
    status,
    reset,
    resize,
    // Returns true when the story is finished and the scene may change.
    advance(seconds) {
      time += seconds;
      learn(seconds);
      return time >= story.end;
    },
    draw() {
      const learned = part(at('learn'), 0, .1);
      drawField(learned);
      drawNeurons();
      drawBoundary(learned);
      stage.clearTitle();
      drawPoints();
    },
  };
}
