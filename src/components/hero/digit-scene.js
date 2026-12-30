import { columns, rows, sampleDigit } from './digits.js';
import { clamp, part } from './motion.js';
import { accuracy, backward, createNetwork, emptyLike, forward, influence, train } from './network-math.js';
import { createTones } from './tones.js';

const layers = [columns * rows, 12, 12, 10];
// The scene is one lesson per digit, and the network takes its learning steps while the error travels back.
const lessonSeconds = 1.6;
const lessons = 15;
const stepsPerLesson = 60;
const turn = Math.PI * 2;

// A digit travels through the network, then the error travels back and changes the connections.
export function createDigitScene(stage) {
  const { context, color, random } = stage;
  const nextDigit = () => sampleDigit(random);
  const examples = Array.from({ length: 200 }, nextDigit);
  const positive = createTones(color.blue);
  const negative = createTones(color.coral);
  let weights, shown, example, values, influences, corrections, vivid, lit, score, steps, finished, time;
  let positions = [], cell = 0;

  // How far the current lesson is, and when the signal or the error reaches each layer.
  const progress = () => clamp(time / lessonSeconds);
  const sending = (layer) => clamp((progress() - .04 - layer * .13) / .15);
  const returning = (layer) => clamp((progress() - .55 - (2 - layer) * .14) / .16);
  const leaving = () => 1 - part(progress(), .92, 1);

  function reset() {
    weights = createNetwork(layers, random);
    shown = weights.map((matrix) => matrix.slice());
    vivid = emptyLike(weights);
    lit = new Float32Array(layers[0]);
    steps = 0;
    finished = 0;
    time = 0;
    score = accuracy(weights, examples);
    read();
  }

  function read() {
    example = nextDigit();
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

  function learn() {
    const due = Math.floor((finished + clamp((progress() - .55) / .4)) * stepsPerLesson);
    const count = Math.min(6, due - steps);
    if (count <= 0) return;
    train(weights, nextDigit, count);
    steps += count;
    if (steps % stepsPerLesson === 0) score = accuracy(weights, examples);
  }

  // Lines turn from gray to full color the more their pixel or neuron matters right now,
  // and fade back when it does not. The change is eased, so colors swell instead of blinking.
  function colorEdges(seconds) {
    const speed = Math.min(1, seconds * 9);
    vivid.forEach((levels, layer) => {
      const source = returning(layer) ? corrections[layer] : sending(layer) ? influences[layer] : null;
      levels.forEach((level, index) => { levels[index] += ((source ? source[index] : 0) - level) * speed; });
    });
    lit.forEach((level, index) => { lit[index] += (example.input[index] - level) * Math.min(1, seconds * 14); });
    shown.forEach((matrix, layer) => matrix.forEach((weight, index) => {
      matrix[index] += (weights[layer][index] - weight) * Math.min(1, seconds * 5);
    }));
  }

  function drawEdges(layer) {
    const { unit } = stage;
    const matrix = shown[layer];
    const sources = positions[layer];
    const size = sources.length + 1;
    const forth = sending(layer);
    const back = returning(layer);
    // Partly follow the largest weight so that an untrained network is visible too.
    const strongest = ((layer ? 1.5 : .8) + matrix.reduce((top, weight) => Math.max(top, Math.abs(weight)), 0)) / 2;
    positions[layer + 1].forEach(([toX, toY], target) => {
      sources.forEach(([fromX, fromY], source) => {
        const weight = matrix[target * size + source];
        const strength = Math.min(1, Math.abs(weight) / strongest);
        if (strength < (layer ? .11 : .16)) return;
        const amount = Math.sqrt(vivid[layer][target * size + source]);
        context.globalAlpha = Math.min(.95, strength * (layer ? .42 : .3) + amount * .5);
        context.strokeStyle = (weight > 0 ? positive : negative)(amount);
        context.lineWidth = (.4 + strength * 1.7) * unit;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(toX, toY);
        context.stroke();

        const forwards = forth > 0 && forth < 1 && Math.abs(weight * values[layer][source]) / strongest > .16;
        const backwards = back > 0 && back < 1 && corrections[layer][target * size + source] > .3;
        if (!forwards && !backwards) return;
        const place = forwards ? forth : 1 - back;
        context.globalAlpha = .9;
        context.fillStyle = forwards ? color.light : color.gold;
        context.beginPath();
        context.arc(fromX + (toX - fromX) * place, fromY + (toY - fromY) * place, (1 + strength * 1.7) * unit, 0, turn);
        context.fill();
      });
    });
  }

  function drawPixels() {
    positions[0].forEach(([x, y], index) => {
      context.globalAlpha = .75;
      context.fillStyle = color.night;
      context.fillRect(x - cell / 2, y - cell / 2, cell, cell);
      context.globalAlpha = .13 + .87 * lit[index];
      context.fillStyle = color.light;
      context.beginPath();
      context.arc(x, y, cell * .41, 0, turn);
      context.fill();
    });
  }

  function drawNodes() {
    const { unit, portrait, font } = stage;
    const checked = part(progress(), .45, .53);
    for (let layer = 1; layer < layers.length; layer += 1) {
      const reached = clamp((sending(layer - 1) - .8) * 5) * leaving();
      const output = layer === layers.length - 1;
      const guess = values[layer].indexOf(Math.max(...values[layer]));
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

        const right = index === example.label;
        const marked = checked && (right || index === guess);
        context.globalAlpha = marked ? .5 + .5 * leaving() : .5;
        context.fillStyle = !marked ? color.light : right ? color.mint : color.coral;
        context.font = `${marked && right ? 700 : 500} ${Math.max(13, 19 * unit)}px ${font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const gap = radius + Math.max(13, 17 * unit);
        context.fillText(index, portrait ? x : x + gap, portrait ? y + gap : y + 1);
        if (!marked) return;
        context.globalAlpha = leaving();
        context.strokeStyle = right ? color.mint : color.coral;
        context.lineWidth = 2.5 * unit;
        context.beginPath();
        context.arc(x, y, radius + 4 * unit, -turn / 4, turn * checked - turn / 4);
        context.stroke();
      });
    }
  }

  return {
    title: '숫자 읽기를 배우는 신경망',
    status: () => `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.round(score * 100)}%`,
    reset,
    resize,
    // Returns true after the last lesson, when the scene may change.
    advance(seconds) {
      time += seconds;
      learn();
      colorEdges(seconds);
      // A slow device finishes the steps of a lesson before the next digit comes.
      if (time < lessonSeconds || steps < (finished + 1) * stepsPerLesson) return false;
      finished += 1;
      if (finished === lessons) return true;
      time %= lessonSeconds;
      read();
      return false;
    },
    draw() {
      for (let layer = 0; layer < weights.length; layer += 1) drawEdges(layer);
      stage.clearTitle();
      drawPixels();
      drawNodes();
    },
  };
}
