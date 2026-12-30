import { columns, rows, sampleDigit } from './digits.js';
import { accuracy, backward, createNetwork, emptyLike, forward, train } from './network-math.js';

const layers = [columns * rows, 12, 12, 10];
// Seconds spent on: showing the digit, three forward steps, the answer, three backward steps.
const timeline = [.35, .45, .45, .45, .65, .3, .3, .3];
const starts = timeline.map((_, index) => timeline.slice(0, index).reduce((sum, value) => sum + value, 0));
const cycle = starts.at(-1) + timeline.at(-1);
const stepsPerCycle = 80;
const clamp = (value) => Math.max(0, Math.min(1, value));

// A digit travels through the network, then the error travels back and changes the connections.
export function createDigitScene(stage) {
  const { context, color, random } = stage;
  const turn = Math.PI * 2;
  const nextDigit = () => sampleDigit(random);
  const examples = Array.from({ length: 200 }, nextDigit);
  let weights, shown, example, values, corrections, score, steps, pending, time;
  let positions = [], cell = 0;

  function reset() {
    weights = createNetwork(layers, random);
    shown = weights.map((matrix) => matrix.slice());
    steps = 0;
    score = accuracy(weights, examples);
    next();
  }

  function next() {
    example = nextDigit();
    values = forward(weights, example.input);
    // How much this digit asks each connection to change, relative to its layer.
    const gradients = emptyLike(weights);
    backward(weights, example, gradients);
    corrections = gradients.map((gradient) => {
      const largest = Math.max(1e-9, ...gradient.map(Math.abs));
      return gradient.map((value) => Math.abs(value) / largest);
    });
    pending = stepsPerCycle;
    time = 0;
  }

  function resize() {
    const { width, height, portrait } = stage;
    // The title sits between the two hidden layers, so nothing dense crosses it.
    const stages = portrait ? [.115, .275, .72, .82] : [.12, .29, .71, .885];
    const spread = portrait ? [0, .84, .84, .86] : [0, .8, .8, .74];
    cell = portrait ? Math.min(height * .0145, width * .036) : Math.min(height * .046, width * .021);
    positions = layers.map((size, layer) => Array.from({ length: size }, (_, index) => {
      if (!layer) {
        const x = (index % columns - (columns - 1) / 2) * cell;
        const y = (Math.floor(index / columns) - (rows - 1) / 2) * cell;
        return portrait ? [width / 2 + x, height * stages[0] + y] : [width * stages[0] + x, height * .48 + y];
      }
      const offset = (index / (size - 1) - .5) * spread[layer];
      return portrait ? [width * (.5 + offset), height * stages[layer]] : [width * stages[layer], height * (.48 + offset)];
    }));
  }

  const phase = (index) => clamp((time - starts[index]) / timeline[index]);

  function drawEdges(layer) {
    const { unit } = stage;
    const matrix = shown[layer];
    const sources = positions[layer];
    const size = sources.length + 1;
    const sending = phase(layer + 1);
    const returning = phase(7 - layer);
    // Partly follow the largest weight so that an untrained network is visible too.
    const strongest = ((layer ? 1.5 : .8) + matrix.reduce((top, weight) => Math.max(top, Math.abs(weight)), 0)) / 2;
    positions[layer + 1].forEach(([toX, toY], target) => {
      sources.forEach(([fromX, fromY], source) => {
        const weight = matrix[target * size + source];
        const strength = Math.min(1, Math.abs(weight) / strongest);
        if (strength < (layer ? .06 : .16)) return;
        const signal = Math.min(1, Math.abs(weight * values[layer][source]) / strongest);
        const lit = sending > 0 ? signal * sending : 0;
        context.globalAlpha = Math.min(.95, strength * (layer ? .5 : .32) + lit * .45);
        context.strokeStyle = weight > 0 ? color.blue : color.coral;
        context.lineWidth = (.4 + strength * 1.7) * unit;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(toX, toY);
        context.stroke();

        const forwards = sending > 0 && sending < 1 && signal > .16;
        const backwards = returning > 0 && returning < 1 && corrections[layer][target * size + source] > .3;
        if (!forwards && !backwards) return;
        const place = forwards ? sending : 1 - returning;
        context.globalAlpha = .9;
        context.fillStyle = forwards ? color.light : color.gold;
        context.beginPath();
        context.arc(fromX + (toX - fromX) * place, fromY + (toY - fromY) * place, (1 + strength * 1.7) * unit, 0, turn);
        context.fill();
      });
    });
  }

  function drawNodes() {
    const { unit, portrait, font } = stage;
    const appear = phase(0);
    positions[0].forEach(([x, y], index) => {
      context.globalAlpha = .75;
      context.fillStyle = color.night;
      context.fillRect(x - cell / 2, y - cell / 2, cell, cell);
      context.globalAlpha = .13 + .87 * example.input[index] * appear;
      context.fillStyle = color.light;
      context.fillRect(x - cell * .43, y - cell * .43, cell * .86, cell * .86);
    });
    for (let layer = 1; layer < layers.length; layer += 1) {
      const reached = clamp((phase(layer) - .8) * 5);
      const output = layer === layers.length - 1;
      const chosen = values[layer].indexOf(Math.max(...values[layer]));
      positions[layer].forEach(([x, y], index) => {
        const value = values[layer][index];
        const radius = (output ? 10.5 : 8.5) * unit;
        context.globalAlpha = 1;
        context.fillStyle = color.night;
        context.beginPath();
        context.arc(x, y, radius, 0, turn);
        context.fill();
        context.globalAlpha = Math.abs(value) * reached;
        context.fillStyle = output ? color.light : value > 0 ? color.aqua : color.coral;
        context.fill();
        context.globalAlpha = .75;
        context.strokeStyle = color.light;
        context.lineWidth = 1.2 * unit;
        context.stroke();
        if (!output) return;

        const answer = index === example.label;
        const marked = reached && (answer || index === chosen);
        context.globalAlpha = marked ? 1 : .5;
        context.fillStyle = !marked ? color.light : answer ? color.mint : color.coral;
        context.font = `${answer && reached ? 700 : 500} ${Math.max(13, 19 * unit)}px ${font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const gap = radius + Math.max(13, 17 * unit);
        context.fillText(index, portrait ? x : x + gap, portrait ? y + gap : y + 1);
        if (!marked) return;
        context.globalAlpha = reached;
        context.strokeStyle = answer ? color.mint : color.coral;
        context.lineWidth = 2.5 * unit;
        context.beginPath();
        context.arc(x, y, radius + 4 * unit, 0, turn);
        context.stroke();
      });
    }
  }

  return {
    title: '숫자 읽기를 배우는 신경망',
    status: () => `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.round(score * 100)}%`,
    reset,
    resize,
    // A still picture of a trained network explains more than an untrained one.
    still() {
      reset();
      train(weights, nextDigit, 600);
      shown = weights.map((matrix) => matrix.slice());
      steps = 600;
      score = accuracy(weights, examples);
      next();
      time = starts[4] + .3;
    },
    // Returns true when a digit is finished and the scene may change.
    advance(seconds) {
      time += seconds;
      // Learn while the correction travels back, a few steps per frame.
      if (time > starts[5] && pending) {
        const count = Math.min(5, pending);
        train(weights, nextDigit, count);
        pending -= count;
        steps += count;
        if (!pending) score = accuracy(weights, examples);
      }
      shown.forEach((matrix, layer) => matrix.forEach((weight, index) => {
        matrix[index] += (weights[layer][index] - weight) * Math.min(1, seconds * 5);
      }));
      if (time < cycle || pending) return false;
      next();
      return true;
    },
    draw() {
      for (let layer = 0; layer < weights.length; layer += 1) drawEdges(layer);
      stage.clearTitle();
      drawNodes();
    },
  };
}
