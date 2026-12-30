import {
  accuracy, backward, columns, createNetwork, createRandom, forward, layers, rows, sample, train,
} from './digit-network.js';

// Seconds spent on: showing the digit, three forward steps, the answer, three backward steps.
const timeline = [.35, .45, .45, .45, .65, .3, .3, .3];
const starts = timeline.map((_, index) => timeline.slice(0, index).reduce((sum, value) => sum + value, 0));
const cycle = starts.at(-1) + timeline.at(-1);
const stepsPerCycle = 60;
const clamp = (value) => Math.max(0, Math.min(1, value));

export function mountNeuralScene(hero) {
  const canvas = hero.querySelector('canvas');
  const context = canvas.getContext('2d');
  const toggle = hero.querySelector('.motion-toggle');
  const progress = hero.querySelector('[data-scene-progress]');
  if (!context) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const styles = getComputedStyle(hero);
  const color = Object.fromEntries(['blue', 'aqua', 'mint', 'gold', 'coral']
    .map((name) => [name, styles.getPropertyValue('--orbit-' + name).trim()]));
  color.light = styles.getPropertyValue('--light').trim();
  color.night = styles.getPropertyValue('--night').trim();
  const font = getComputedStyle(document.body).fontFamily;
  const turn = Math.PI * 2;

  const random = createRandom(Math.floor(Math.random() * 1e9));
  const examples = Array.from({ length: 200 }, () => sample(random));
  let weights, shown, example, values, corrections, score, steps, pending;
  let width = 0, height = 0, positions = [], cell = 0, unit = 1, portrait = false;
  let paused = motion.matches, inView = false, frame = 0, time = 0, last = 0;

  function restart() {
    weights = createNetwork(random);
    shown = weights.map((matrix) => matrix.slice());
    steps = 0;
    measure();
    next();
  }

  function measure() {
    score = accuracy(weights, examples);
    progress.textContent = `${steps.toLocaleString('ko-KR')}번 학습 · 정답률 ${Math.round(score * 100)}%`;
  }

  function next() {
    example = sample(random);
    values = forward(weights, example.pixels);
    // How much this digit asks each connection to change, relative to its layer.
    const gradients = weights.map((matrix) => new Float32Array(matrix.length));
    backward(weights, example, gradients);
    corrections = gradients.map((gradient) => {
      const largest = Math.max(1e-9, ...gradient.map(Math.abs));
      return gradient.map((value) => Math.abs(value) / largest);
    });
    pending = stepsPerCycle;
    time = 0;
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    portrait = width < 760 || width < height * .95;
    unit = Math.max(.62, Math.min(1.25, portrait ? width / 560 : Math.min(width / 1440, height / 760)));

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
    draw();
  }

  const phase = (index) => clamp((time - starts[index]) / timeline[index]);

  function drawEdges(layer) {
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
        if (strength < .06) return;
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
    const appear = phase(0);
    positions[0].forEach(([x, y], index) => {
      context.globalAlpha = .75;
      context.fillStyle = color.night;
      context.fillRect(x - cell / 2, y - cell / 2, cell, cell);
      context.globalAlpha = .13 + .87 * example.pixels[index] * appear;
      context.fillStyle = color.light;
      context.fillRect(x - cell * .43, y - cell * .43, cell * .86, cell * .86);
    });
    for (let layer = 1; layer < layers.length; layer += 1) {
      const reached = clamp((phase(layer) - .8) * 5);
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

        const answer = index === example.label;
        context.globalAlpha = reached && (answer || index === guess) ? 1 : .5;
        context.fillStyle = reached && answer ? color.mint : reached && index === guess ? color.coral : color.light;
        context.font = `${answer && reached ? 700 : 500} ${Math.max(13, 19 * unit)}px ${font}`;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        const gap = radius + Math.max(13, 17 * unit);
        context.fillText(index, portrait ? x : x + gap, portrait ? y + gap : y + 1);
        if (reached && (answer || index === guess)) {
          context.globalAlpha = reached;
          context.strokeStyle = answer ? color.mint : color.coral;
          context.lineWidth = 2.5 * unit;
          context.beginPath();
          context.arc(x, y, radius + 4 * unit, 0, turn);
          context.stroke();
        }
      });
    }
  }

  // Dim the lines behind the title without hiding that they connect.
  function clearTitle() {
    const radiusX = portrait ? width * .62 : Math.min(width * .27, 470);
    const radiusY = portrait ? height * .23 : Math.min(height * .36, 290);
    context.save();
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'destination-out';
    context.translate(width / 2, height * (portrait ? .495 : .48));
    context.scale(radiusX, radiusY);
    const fade = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, 'rgb(0 0 0 / .93)');
    fade.addColorStop(.62, 'rgb(0 0 0 / .88)');
    fade.addColorStop(1, 'rgb(0 0 0 / 0)');
    context.fillStyle = fade;
    context.fillRect(-1, -1, 2, 2);
    context.restore();
  }

  function draw() {
    if (!width || !height || !values) return;
    context.clearRect(0, 0, width, height);
    for (let layer = 0; layer < weights.length; layer += 1) drawEdges(layer);
    clearTitle();
    drawNodes();
  }

  function advance(seconds) {
    time += seconds;
    // Learn while the correction travels back, a few steps per frame.
    if (time > starts[5] && pending) {
      const count = Math.min(4, pending);
      train(weights, random, count);
      pending -= count;
      steps += count;
      if (!pending) measure();
    }
    shown.forEach((matrix, layer) => matrix.forEach((weight, index) => {
      matrix[index] += (weights[layer][index] - weight) * Math.min(1, seconds * 5);
    }));
    if (time < cycle || pending) return;
    if (score >= .97) restart();
    else next();
  }

  function animate(now) {
    if (now - last >= 1000 / 30 - 1) {
      advance(Math.min(now - last, 60) / 1000);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    cancelAnimationFrame(frame);
    toggle.setAttribute('aria-label', paused ? '애니메이션 재생' : '애니메이션 일시정지');
    toggle.dataset.paused = paused;
    if (inView && !document.hidden && !paused) {
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  restart();
  if (paused) {
    // A still picture of a trained network explains more than an untrained one.
    train(weights, random, 600);
    shown = weights.map((matrix) => matrix.slice());
    steps = 600;
    measure();
    next();
    time = starts[4] + .3;
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  motion.addEventListener('change', () => { paused = motion.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(hero);
  new ResizeObserver(resize).observe(canvas);
  document.fonts?.ready.then(draw);
  sync();
}
