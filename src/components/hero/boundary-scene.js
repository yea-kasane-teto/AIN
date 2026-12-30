import { bendSpace, bestLine, lineAccuracy, lineSide, middle, samplePoints, shapes, toInput } from './boundary-math.js';
import { clamp, createStory, mix, part, stagger, writeEquation } from './motion.js';
import { createNetwork, forward, guess, train } from './network-math.js';

// Seconds spent on every step of the story.
const story = createStory({
  points: 2.2, line: 4.8, neurons: 2.6, learn: 9, bend: 6.6, back: 2.6, test: 4.2,
});
const lessonSteps = 720;
const stepsPerSecond = 90;
const newPoints = 40;
const gridLines = 11;
const gridParts = 40;
const channels = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

// One straight line fails to split two groups of points. A network learns a bent boundary,
// then shows that it bends the space until a straight line is enough.
export function createBoundaryScene(stage) {
  const { context, color, random } = stage;
  const turn = Math.PI * 2;
  const field = document.createElement('canvas');
  const paint = field.getContext('2d');
  const tints = [channels(color.aqua), channels(color.coral)];
  let points, fresh, line, rate, weights, steps, time, score;
  let bent, image, across = 2, down = 2;
  let answers = new Float32Array(4), boundary = [];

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
    line = bestLine(points);
    points.forEach((point) => { point.missed = Number(lineSide(line, point) > 0) !== point.label; });
    weights = createNetwork([2, 10, 10, 2], random);
    steps = 0;
    time = 0;
    bent = null;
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
    const place = (row, column) => [(column / (across - 1) - .5) / .455, (row / (down - 1) - .48) / .4];
    for (let row = 0; row < down - 1; row += 1) {
      for (let column = 0; column < across - 1; column += 1) {
        const value = (y, x) => answers[(row + y) * across + column + x] - .5;
        const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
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

  // Where the trained network moves the grid, the boundary, and every point.
  function bend() {
    const move = bendSpace(weights, points);
    const both = (place) => ({ from: place, to: move(...place) });
    const count = Array.from({ length: gridLines }, (_, index) => index / (gridLines - 1) * 2 - 1);
    const along = Array.from({ length: gridParts + 1 }, (_, index) => index / gridParts * 2 - 1);
    bent = {
      grid: count.flatMap((fixed) => [
        along.map((moving) => both([fixed, moving])),
        along.map((moving) => both([moving, fixed])),
      ]),
      boundary: boundary.map((piece) => piece.map(both)),
      points: points.map(({ x, y }) => both([x, y])),
    };
  }

  function resize() {
    const size = Math.max(stage.width, stage.height) / 60;
    across = Math.max(2, Math.ceil(stage.width / size) + 1);
    down = Math.max(2, Math.ceil(stage.height / size) + 1);
    field.width = across;
    field.height = down;
    image = paint.createImageData(across, down);
    answers = new Float32Array(across * down);
    if (!weights) return;
    measure();
    if (bent) bend();
  }

  // How far the space is bent: 0 is the picture we started with, 1 is what the network sees.
  const bending = () => part(at('bend'), .14, .5) * (1 - part(at('back'), .08, .8));
  const between = ({ from, to }, amount) => [toX(mix(from[0], to[0], amount)), toY(mix(from[1], to[1], amount))];

  function drawField(strength) {
    if (strength <= 0) return;
    context.globalAlpha = strength;
    context.imageSmoothingEnabled = true;
    // Grid values belong to cell centers, so stretch half a cell past every edge.
    const stepX = stage.width / (across - 1);
    const stepY = stage.height / (down - 1);
    context.drawImage(field, -stepX / 2, -stepY / 2, stage.width + stepX, stage.height + stepY);
  }

  function drawBoundary(strength, amount) {
    if (strength <= 0) return;
    context.beginPath();
    const pieces = amount && bent ? bent.boundary.map((piece) => piece.map((place) => between(place, amount)))
      : boundary.map((piece) => piece.map(([x, y]) => [toX(x), toY(y)]));
    pieces.forEach(([from, to]) => {
      context.moveTo(...from);
      context.lineTo(...to);
    });
    context.globalAlpha = .9 * strength;
    context.strokeStyle = color.light;
    context.lineWidth = 2.2 * stage.unit;
    context.lineCap = 'round';
    context.stroke();
  }

  // A straight line with a tint on each side; grown runs from its middle to both ends.
  function drawLine({ angle, offset }, { grown = 1, alpha = 1, tint = 0, width = 2.2, stroke = color.light }) {
    if (!grown) return;
    const [normalX, normalY] = [Math.cos(angle), Math.sin(angle)];
    const place = (along, away = 0) => [
      toX(normalX * (offset + away) - normalY * along), toY(normalY * (offset + away) + normalX * along),
    ];
    const far = 4;
    if (tint) {
      [[1, color.coral], [-1, color.aqua]].forEach(([side, fill]) => {
        context.globalAlpha = .15 * tint;
        context.fillStyle = fill;
        context.beginPath();
        [place(-far), place(far), place(far, far * side), place(-far, far * side)].forEach((corner) => context.lineTo(...corner));
        context.fill();
      });
    }
    context.globalAlpha = alpha;
    context.strokeStyle = stroke;
    context.lineWidth = width * stage.unit;
    context.beginPath();
    context.moveTo(...place(-far * .5 * grown));
    context.lineTo(...place(far * .5 * grown));
    context.stroke();
  }

  // The line turns while it looks for the best place, then stays there.
  function currentLine() {
    const turning = part(at('line'), .08, .62);
    return { angle: line.angle - (1 - turning) * Math.PI * .9, offset: line.offset * turning };
  }

  // Every neuron of the first layer answers zero along one straight line.
  function drawNeurons() {
    const drawn = at('neurons');
    const alpha = 1 - part(at('bend'), 0, .12);
    if (!drawn || !alpha) return;
    const quiet = mix(.75, .2, part(at('learn'), 0, .12)) * alpha;
    for (let index = 0; index < 10; index += 1) {
      const [x, y, bias] = weights[0].subarray(index * 3, index * 3 + 3);
      const size = Math.hypot(x, y) * 2;
      drawLine({ angle: Math.atan2(y, x), offset: -bias / size },
        { grown: stagger(clamp(drawn / .8), index, 10, .35), alpha: quiet, width: 1.4, stroke: color.gold });
    }
  }

  function drawGrid(amount) {
    const shown = part(at('bend'), 0, .12) * (1 - part(at('back'), .8, 1));
    if (!shown || !bent) return;
    context.strokeStyle = color.blue;
    context.lineWidth = 1.1 * stage.unit;
    context.globalAlpha = .42 * shown;
    context.beginPath();
    bent.grid.forEach((places) => places.forEach((place, index) => {
      if (index) context.lineTo(...between(place, amount));
      else context.moveTo(...between(place, amount));
    }));
    context.stroke();
  }

  // In the bent space the boundary is one straight line where both scores are equal.
  function drawStraight() {
    const { width, height, unit, portrait, font } = stage;
    const shown = part(at('bend'), .5, .62) * (1 - part(at('back'), 0, .1));
    if (!shown) return;
    const size = Math.max(15, 24 * unit);
    const y = height * (portrait ? .775 : .785);
    drawLine({ angle: 0, offset: 0 }, { alpha: 0, tint: shown });
    stage.clearTitle();
    // The line skips the title and ends at its own name.
    context.globalAlpha = .9 * shown;
    context.strokeStyle = color.light;
    context.lineWidth = 2.2 * unit;
    context.beginPath();
    context.moveTo(width / 2, 0);
    context.lineTo(width / 2, toY(-middle.y));
    context.moveTo(width / 2, toY(middle.y));
    context.lineTo(width / 2, Math.max(toY(middle.y), y - size * 1.4));
    context.stroke();
    context.globalAlpha = .8 * shown;
    context.fillStyle = color.night;
    context.fillRect(width / 2 - size * 5.8, y - size * 1.35, size * 11.6, size * 2);
    writeEquation(context, [
      { text: '동그라미 점수', tint: color.aqua }, { text: ' = ', tint: color.light }, { text: '네모 점수', tint: color.coral },
    ], { x: width / 2, y, size, font, room: width * .88, visible: shown, progress: clamp((at('bend') - .54) / .24) });
  }

  // Points passing behind the title or the equation fade, so the words stay readable.
  function visibility(x, y, amount) {
    if (!amount) return 1;
    const outside = Math.max(Math.abs(x) / middle.x, Math.abs(y) / middle.y);
    const written = Math.max(Math.abs(x) / .5, Math.abs(y - .75) / .12);
    return mix(1, .1 + .9 * Math.min(part(outside, .86, 1), part(written, .86, 1)), Math.min(1, amount * 4));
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

  function drawPoints(amount) {
    const appearing = clamp(at('points') / .85);
    const missed = part(at('line'), .66, .8) * (1 - part(at('neurons'), 0, .2));
    const learning = part(at('learn'), 0, .06);
    // Old points step back when new ones arrive.
    const old = 1 - .82 * part(at('test'), 0, .14);
    points.forEach((point, index) => {
      const shown = stagger(appearing, index, points.length, .2);
      if (!shown) return;
      const place = amount && bent ? bent.points[index] : { from: [point.x, point.y], to: [point.x, point.y] };
      const [x, y] = [0, 1].map((axis) => mix(place.from[axis], place.to[axis], amount));
      drawPoint([toX(x), toY(y)], point, {
        shown, alpha: old * visibility(x, y, amount),
        ring: Math.max(missed * Number(point.missed), learning * Number(point.wrong)),
      });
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
    if (beat === 'line') {
      return `${at('line') < .62 ? '직선으로 나누면' : '가장 좋은 직선도'} ${Math.floor(lineAccuracy(currentLine(), points) * 100)}% 정답`;
    }
    if (beat === 'learn') return `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.floor(score * 100)}%`;
    if (beat === 'bend') return at('bend') < .5 ? '신경망이 공간을 구부려요' : '이제 직선으로 나뉘어요';
    if (beat === 'test') {
      const seen = fresh.filter((_, index) => arrival(index) >= 1);
      return `새로운 점 ${seen.length}개 중 ${seen.filter(({ wrong }) => !wrong).length}개 정답`;
    }
    return { points: '두 종류의 점이 있어요', neurons: '뉴런마다 선을 하나씩 그어요', back: '되돌리면 휘어진 경계예요' }[beat];
  }

  function finishLesson() {
    fresh.forEach((point) => { point.wrong = guess(weights, point.input) !== point.label; });
    bend();
  }

  function learn(seconds) {
    const { start, end } = story.spans.learn;
    if (time < start || bent) return;
    const wanted = Math.min(lessonSteps, Math.floor((time - start) * stepsPerSecond) + 1);
    const count = Math.min(8, wanted - steps);
    if (count > 0) {
      train(weights, pickPoint, count, rate, 16);
      steps += count;
      measure();
    }
    if (time < end) return;
    // A slow device finishes learning before the story moves on.
    if (steps < lessonSteps) time = end - seconds;
    else finishLesson();
  }

  return {
    title: '두 종류의 점을 나누는 신경망',
    // The boundary creeps while it learns, so half the usual frames look the same and cost less.
    get frameRate() { return story.beat(time) === 'learn' ? 15 : 30; },
    status,
    reset,
    resize,
    // A still picture of the learned boundary explains more than an untrained one.
    still() {
      reset();
      train(weights, pickPoint, lessonSteps, rate, 16);
      steps = lessonSteps;
      measure();
      finishLesson();
      time = story.end - .1;
    },
    // Returns true when the story is finished and the scene may change.
    advance(seconds) {
      time += seconds;
      learn(seconds);
      return time >= story.end;
    },
    draw() {
      const amount = bending();
      const learned = part(at('learn'), 0, .1);
      const flat = 1 - part(at('bend'), .06, .2) + part(at('back'), .7, 1);
      const trying = 1 - part(at('neurons'), 0, .3);
      drawField(learned * flat);
      if (at('line')) {
        const grown = part(at('line'), 0, .1);
        drawLine(currentLine(), { grown, alpha: .9 * trying, tint: grown * trying });
      }
      drawNeurons();
      drawGrid(amount);
      // The bent pieces hand over to one straight line, then come back.
      drawBoundary(learned * (1 - part(at('bend'), .52, .62) * (1 - part(at('back'), 0, .08))), amount);
      stage.clearTitle();
      drawStraight();
      drawPoints(amount);
    },
  };
}
