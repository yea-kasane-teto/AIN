import { columns, penPaths, rows, sampleDigit, writingOrder } from './digits.js';
import { clamp, createStory, ease, mix, number, part, stagger, writeEquation } from './motion.js';
import { accuracy, backward, createNetwork, emptyLike, forward, influence, train } from './network-math.js';
import { createTones } from './tones.js';

const layers = [columns * rows, 12, 12, 10];
// Seconds spent on every step of the story.
const story = createStory({
  write: 2.6, neurons: 1, connect: 2.4, focus: 6.4, answer: 3, learn: 8, compare: 4.2, rewrite: 1.8, result: 3.4,
});
const loop = .5;
const stepsPerSecond = 90;
const lessonSteps = 720;
// Weights this large get the full color, before and after learning alike.
const fullWeight = .7;
const turn = Math.PI * 2;

// A digit is written, its pixels become neurons, and one neuron is worked out by hand
// before the whole network learns.
export function createDigitScene(stage) {
  const { context, color, random } = stage;
  const nextDigit = () => sampleDigit(random);
  const examples = Array.from({ length: 200 }, nextDigit);
  const positive = createTones(color.blue);
  const negative = createTones(color.coral);
  let weights, shown, before, chosen, example, order, values, influences, corrections, vivid, score, steps, time, loops;
  let positions = [], middle = [0, 0], cell = 0;

  const at = (name) => story.at(name, time);

  function read(next) {
    example = next;
    order = writingOrder(example);
    values = forward(weights, example.input);
    influences = influence(weights, values);
    // How much this digit asks each connection to change, relative to its layer.
    const gradients = emptyLike(weights);
    backward(weights, example, gradients);
    corrections = gradients.map((gradient) => {
      const largest = Math.max(1e-9, ...gradient.map(Math.abs));
      return gradient.map((value) => Math.abs(value) / largest);
    });
  }

  const answer = () => values.at(-1).indexOf(Math.max(...values.at(-1)));

  function reset() {
    weights = createNetwork(layers, random);
    shown = weights.map((matrix) => matrix.slice());
    before = weights[0].slice();
    vivid = emptyLike(weights);
    steps = 0;
    loops = 0;
    time = 0;
    score = accuracy(weights, examples);
    read(nextDigit());
    // Work out the neuron that reacts most, so its color is easy to see.
    const reactions = [...values[1]].map(Math.abs);
    chosen = reactions.indexOf(Math.max(...reactions));
  }

  const pixelPlace = (index, [x, y], size) => [
    x + (index % columns - (columns - 1) / 2) * size,
    y + (Math.floor(index / columns) - (rows - 1) / 2) * size,
  ];

  function resize() {
    const { width, height, portrait } = stage;
    // The title sits between the two hidden layers, so nothing dense crosses it.
    const stages = portrait ? [.115, .275, .72, .82] : [.12, .29, .71, .885];
    const spread = portrait ? [0, .84, .84, .86] : [0, .8, .8, .74];
    cell = portrait ? Math.min(height * .0145, width * .036) : Math.min(height * .046, width * .021);
    middle = portrait ? [width / 2, height * stages[0]] : [width * stages[0], height * .48];
    positions = layers.map((size, layer) => Array.from({ length: size }, (_, index) => {
      if (!layer) return pixelPlace(index, middle, cell);
      const offset = (index / (size - 1) - .5) * spread[layer];
      return portrait ? [width * (.5 + offset), height * stages[layer]] : [width * stages[layer], height * (.48 + offset)];
    }));
  }

  // Everything the picture needs at this moment of the story.
  function view() {
    const beat = story.beat(time);
    const focus = at('focus');
    const compare = at('compare');
    const inside = (progress) => part(progress, 0, .1) * (1 - part(progress, .92, 1));
    const lesson = beat === 'learn' ? (time - story.spans.learn.start) % loop / loop : 0;
    const reading = beat === 'answer' || beat === 'result' ? at(beat) : 0;
    const close = Math.max(inside(focus), inside(compare));
    const size = cell * (1 + .3 * close);
    return {
      beat,
      focus: close,
      // Move the camera closer to the pixels while one neuron is worked out.
      size,
      pixels: positions[0].map((_, index) =>
        pixelPlace(index, [middle[0], middle[1] + (stage.portrait ? stage.height * .018 * close : 0)], size)),
      // One layer after another: first towards the answer, then back.
      sending: [0, 1, 2].map((layer) => beat === 'learn' ? clamp((lesson - layer * .14) / .16)
        : clamp((reading - layer * .18) / .18)),
      returning: [0, 1, 2].map((layer) => clamp((lesson - .55 - (2 - layer) * .14) / .16)),
      marked: beat === 'learn' ? Number(lesson > .44) : part(reading, .54, .62),
      pattern: part(focus, .08, .2) * (1 - part(focus, .92, 1)) + part(compare, .04, .16) * (1 - part(compare, .92, 1)),
      learned: part(compare, .34, .66),
      product: part(focus, .26, .36),
    };
  }

  // Lines turn from gray to full color the more their pixel or neuron matters right now,
  // and fade back when it does not. The change is eased, so colors swell instead of blinking.
  function colorEdges(seconds) {
    const beat = story.beat(time);
    const reading = beat === 'answer' || beat === 'result' ? at(beat) : 0;
    const lesson = beat === 'learn' ? (time - story.spans.learn.start) % loop / loop : 0;
    const speed = Math.min(1, seconds * 9);
    vivid.forEach((levels, layer) => {
      const source = beat === 'learn' ? (lesson < .55 ? influences : corrections)[layer]
        : reading > layer * .18 ? influences[layer] : null;
      levels.forEach((level, index) => { levels[index] += ((source ? source[index] : 0) - level) * speed; });
    });
  }

  function drawEdges(layer, now) {
    const { unit } = stage;
    const matrix = shown[layer];
    const sources = layer ? positions[layer] : now.pixels;
    const targets = positions[layer + 1];
    const size = sources.length + 1;
    const connecting = clamp((at('connect') - .08 - layer * .3) / .32);
    if (!connecting) return;
    const sending = now.sending[layer];
    const returning = now.returning[layer];
    // Partly follow the largest weight so that an untrained network is visible too.
    const strongest = ((layer ? 1.5 : .8) + matrix.reduce((top, weight) => Math.max(top, Math.abs(weight)), 0)) / 2;
    targets.forEach(([toX, toY], target) => {
      const grown = stagger(connecting, target, targets.length, .5);
      const special = !layer && target === chosen;
      const presence = special ? 1 : 1 - now.focus * .95;
      if (!grown) return;
      sources.forEach(([fromX, fromY], source) => {
        const weight = matrix[target * size + source];
        const strength = Math.min(1, Math.abs(weight) / strongest);
        if (strength < (layer ? .11 : .16) || presence * strength < .06) return;
        const signal = Math.min(1, Math.abs(weight * values[layer][source]) / strongest);
        // The lines of the chosen neuron follow the colors on their pixels.
        const amount = Math.sqrt(Math.max(vivid[layer][target * size + source], special ? pixelAmount(source, now) * now.focus : 0));
        context.globalAlpha = Math.min(.95, strength * (layer ? .42 : .3) + amount * .5 + (special ? now.focus * .12 : 0)) * presence;
        context.strokeStyle = (weight > 0 ? positive : negative)(amount);
        context.lineWidth = (.4 + strength * 1.7) * unit;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(mix(fromX, toX, grown), mix(fromY, toY, grown));
        context.stroke();

        // While one neuron is worked out, its inputs flow in a little after each other.
        const flowing = special && now.beat === 'focus' ? stagger(part(at('focus'), .4, .7), source, sources.length, .5) : 0;
        const forwards = (sending > 0 && sending < 1 || flowing > 0 && flowing < 1) && signal > .16;
        const backwards = returning > 0 && returning < 1 && corrections[layer][target * size + source] > .3;
        if (!forwards && !backwards) return;
        const place = backwards ? 1 - returning : flowing || sending;
        context.globalAlpha = .9;
        context.fillStyle = forwards ? color.light : color.gold;
        context.beginPath();
        context.arc(mix(fromX, toX, place), mix(fromY, toY, place), (1 + strength * 1.7) * unit, 0, turn);
        context.fill();
      });
    });
  }

  function brightness(index, now) {
    const value = example.input[index];
    if (now.beat !== 'write' && now.beat !== 'rewrite') return value;
    const pen = part(at(now.beat), .16, .86);
    if (order[index] === null) return value * part(at(now.beat), 0, .3);
    return value * ease((pen - order[index]) / .05 + .5);
  }

  // How strongly a pixel acts on the chosen neuron: its weight, later times its brightness.
  function pixelAmount(index, now) {
    const place = chosen * (columns * rows + 1) + index;
    const weight = mix(before[place], weights[0][place], now.learned);
    return Math.min(1, Math.abs(weight) / fullWeight) * mix(1, brightness(index, now), now.product * Number(now.beat === 'focus'));
  }

  function drawPixels(now) {
    const round = part(at('neurons'), .1, .9);
    const row = chosen * (columns * rows + 1);
    const side = now.size * mix(.86, .82, round);
    now.pixels.forEach(([x, y], index) => {
      const appear = stagger(clamp(at('write') / .22), index % columns + Math.floor(index / columns), columns + rows - 1);
      if (!appear) return;
      const half = side / 2 * appear;
      const fill = (tint, alpha) => {
        context.globalAlpha = alpha;
        context.fillStyle = tint;
        context.beginPath();
        // Squares turn into circles when the pixels become neurons.
        if (context.roundRect) context.roundRect(x - half, y - half, half * 2, half * 2, half * round);
        else context.rect(x - half, y - half, half * 2, half * 2);
        context.fill();
      };
      context.globalAlpha = .75 * appear;
      context.fillStyle = color.night;
      context.fillRect(x - now.size / 2, y - now.size / 2, now.size, now.size);
      const pixel = brightness(index, now);
      fill(color.light, .13 + .87 * pixel * (1 - now.pattern));
      if (!now.pattern) return;
      const weight = mix(before[row + index], weights[0][row + index], now.learned);
      fill(weight > 0 ? color.blue : color.coral, pixelAmount(index, now) * now.pattern);
    });
  }

  // The pen line runs ahead of the pixels, then fades once they have caught it.
  function drawPen(now) {
    if (now.beat !== 'write' && now.beat !== 'rewrite') return;
    const progress = at(now.beat);
    const pen = part(progress, .16, .86);
    const [startX, startY] = positions[0][0];
    const place = ({ x, y }) => [startX + (x + example.left) * cell, startY + (y + example.top) * cell];
    context.globalAlpha = 1 - part(progress, .86, 1);
    context.strokeStyle = context.fillStyle = color.gold;
    context.lineWidth = cell * .16;
    context.lineCap = context.lineJoin = 'round';
    let tip;
    context.beginPath();
    penPaths[example.label].forEach((path) => path.forEach((point, index) => {
      if (point.at > pen || !pen) return;
      tip = place(point);
      if (index) context.lineTo(...tip);
      else context.moveTo(...tip);
    }));
    context.stroke();
    if (!tip || pen >= 1) return;
    context.beginPath();
    context.arc(...tip, cell * .24, 0, turn);
    context.fill();
  }

  function drawNodes(now) {
    const { unit, portrait, font } = stage;
    for (let layer = 1; layer < layers.length; layer += 1) {
      const appearing = clamp((at('connect') - (layer - 1) * .3) / .22);
      const output = layer === layers.length - 1;
      const guess = answer();
      positions[layer].forEach(([x, y], index) => {
        const appear = stagger(appearing, index, layers[layer]);
        if (!appear) return;
        const special = layer === 1 && index === chosen;
        // Other neurons step back; later layers leave room for what is written there.
        const presence = special ? 1 : 1 - now.focus * (portrait && layer > 1 ? 1 : .85);
        const worked = special && now.beat === 'focus' ? part(at('focus'), .66, .76) : 0;
        const reached = Math.max(clamp((now.sending[layer - 1] - .8) * 5), worked);
        const value = values[layer][index];
        const radius = (output ? 10.5 : 8.5) * unit * appear;
        context.globalAlpha = 1;
        context.fillStyle = color.night;
        context.beginPath();
        context.arc(x, y, radius, 0, turn);
        context.fill();
        context.globalAlpha = Math.abs(value) * reached * presence;
        context.fillStyle = output ? color.light : value > 0 ? color.aqua : color.coral;
        context.fill();
        context.globalAlpha = .75 * presence;
        context.strokeStyle = color.light;
        context.lineWidth = 1.2 * unit;
        context.stroke();
        if (special && now.focus) {
          context.globalAlpha = 1;
          context.strokeStyle = color.gold;
          context.lineWidth = 2.5 * unit;
          context.beginPath();
          context.arc(x, y, radius + 5 * unit, -turn / 4, turn * now.focus - turn / 4);
          context.stroke();
        }
        if (!output) return;

        const right = index === example.label;
        const marked = now.marked && (right || index === guess);
        context.globalAlpha = (marked ? 1 : .5) * presence * appear;
        context.fillStyle = !marked ? color.light : right ? color.mint : color.coral;
        context.font = `${marked && right ? 700 : 500} ${Math.max(13, 19 * unit)}px ${font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const gap = radius + Math.max(13, 17 * unit);
        context.fillText(index, portrait ? x : x + gap, portrait ? y + gap : y + 1);
        if (!marked) return;
        context.globalAlpha = 1;
        context.strokeStyle = right ? color.mint : color.coral;
        context.lineWidth = 2.5 * unit;
        context.beginPath();
        context.arc(x, y, radius + 4 * unit, -turn / 4, turn * now.marked - turn / 4);
        context.stroke();
      });
    }
  }

  // Keep the weights from before learning next to the learned ones.
  function drawComparison(now) {
    if (now.beat !== 'compare') return;
    const { width, height, unit, portrait, font } = stage;
    const visible = part(at('compare'), .1, .22) * (1 - part(at('compare'), .84, .92));
    const size = portrait ? Math.min(height * .0105, 9) : height * .0165;
    const y = height * (portrait ? .765 : .795);
    const apart = size * (columns / 2 + 4);
    const row = chosen * (columns * rows + 1);
    [['학습 전', before, visible, -1], ['학습 후', weights[0], visible * now.learned, 1]].forEach(([label, matrix, alpha, side]) => {
      const x = width / 2 + side * apart;
      for (let index = 0; index < columns * rows; index += 1) {
        const [left, top] = pixelPlace(index, [x, y], size);
        const weight = matrix[row + index];
        const dot = (tint, amount) => {
          context.globalAlpha = amount * alpha;
          context.fillStyle = tint;
          context.beginPath();
          context.arc(left, top, size * .42, 0, turn);
          context.fill();
        };
        dot(color.light, .12);
        dot(weight > 0 ? color.blue : color.coral, Math.min(1, Math.abs(weight) / fullWeight));
      }
      context.globalAlpha = alpha;
      context.fillStyle = color.light;
      context.font = `500 ${Math.max(12, 15 * unit)}px ${font}`;
      context.textAlign = 'center';
      context.textBaseline = 'alphabetic';
      context.fillText(label, x, y - size * (rows / 2) - 8 * unit);
    });
    context.globalAlpha = .8 * visible;
    context.strokeStyle = color.light;
    context.lineWidth = 1.6 * unit;
    context.beginPath();
    const reach = size * 1.6 * now.learned;
    context.moveTo(width / 2 - size * 1.6, y);
    context.lineTo(width / 2 - size * 1.6 + reach * 2, y);
    if (now.learned > .9) {
      context.moveTo(width / 2 + size * .8, y - size * .8);
      context.lineTo(width / 2 + size * 1.6, y);
      context.lineTo(width / 2 + size * .8, y + size * .8);
    }
    context.stroke();
  }

  // The real numbers of the chosen neuron, below the start button.
  function drawEquation(now) {
    if (now.beat !== 'focus') return;
    const { width, height, unit, portrait, font } = stage;
    const progress = at('focus');
    const activation = values[1][chosen];
    const size = Math.max(15, 25 * unit);
    // Leave before the other neurons come back to the same place.
    const visible = 1 - part(progress, .86, .92);
    const place = { x: width / 2, size, font, visible, room: width * (portrait ? .88 : .38) };
    const y = height * (portrait ? .765 : .775);
    const plain = (text) => ({ text, tint: color.light });
    const term = (sub) => [{ text: 'w', sub, tint: color.blue }, { text: 'x', sub, tint: color.light }];
    writeEquation(context, [
      { text: 'z', tint: color.gold }, plain(' = '), ...term('1'), plain(' + '), ...term('2'), plain(' + ⋯ + '),
      ...term(String(columns * rows)), plain(' + '), { text: 'b', tint: color.mint }, plain(` = ${number(Math.atanh(activation))}`),
    ], { ...place, y, progress: clamp((progress - .36) / .28) });
    writeEquation(context, [
      { text: 'a', tint: color.gold }, plain(' = tanh('), { text: 'z', tint: color.gold }, plain(`) = ${number(activation)}`),
    ], { ...place, y: y + size * 1.7, progress: clamp((progress - .6) / .14) });
  }

  function status() {
    const beat = story.beat(time);
    if (beat === 'focus') return at('focus') < .3 ? '뉴런 하나를 골라 볼게요' : '값에 가중치를 곱해 더해요';
    if (beat === 'learn') return `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.round(score * 100)}%`;
    if (beat === 'compare') return at('compare') < .5 ? '학습 전 이 뉴런의 가중치' : '학습 후 이 뉴런의 가중치';
    if (beat === 'answer' || beat === 'result') {
      return at(beat) < .54 ? '진한 선일수록 영향이 커요' : `정답 ${example.label} · 신경망의 답 ${answer()}`;
    }
    return { write: '숫자를 작은 칸으로 나눠요', neurons: '칸 하나가 뉴런 하나예요', connect: '뉴런을 선으로 이어요',
      rewrite: '새로운 숫자를 읽어 볼게요' }[beat];
  }

  function learn(seconds) {
    const { start, end } = story.spans.learn;
    if (time < start || steps >= lessonSteps) return;
    const wanted = Math.min(lessonSteps, Math.floor((time - start) * stepsPerSecond) + 1);
    const count = Math.min(6, wanted - steps);
    if (count > 0) {
      train(weights, nextDigit, count);
      steps += count;
    }
    // A slow device finishes learning before the story moves on.
    if (time >= end && steps < lessonSteps) time = end - seconds;
    const current = Math.floor((time - start) / loop) + 1;
    if (current === loops || time >= end) return;
    loops = current;
    score = accuracy(weights, examples);
    read(nextDigit());
  }

  return {
    title: '숫자 읽기를 배우는 신경망',
    status,
    reset,
    resize,
    // Returns true when the story is finished and the scene may change.
    advance(seconds) {
      const beat = story.beat(time);
      time += seconds;
      learn(seconds);
      if (beat !== 'rewrite' && story.beat(time) === 'rewrite') read(nextDigit());
      shown.forEach((matrix, layer) => matrix.forEach((weight, index) => {
        matrix[index] += (weights[layer][index] - weight) * Math.min(1, seconds * 5);
      }));
      colorEdges(seconds);
      return time >= story.end;
    },
    draw() {
      const now = view();
      for (let layer = 0; layer < weights.length; layer += 1) drawEdges(layer, now);
      stage.clearTitle();
      drawPixels(now);
      drawPen(now);
      drawNodes(now);
      drawEquation(now);
      drawComparison(now);
    },
  };
}
