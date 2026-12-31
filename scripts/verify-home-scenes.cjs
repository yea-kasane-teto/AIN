const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser module without adding a package.json to the site.
// Imports between modules are replaced by data URLs as well.
const source = (file) => 'data:text/javascript,' + encodeURIComponent(read(file).replace(/from '(\.[^']+)'/g,
  (_, target) => `from '${source(path.posix.join(path.posix.dirname(file), target)).replaceAll("'", '%27')}'`));
const load = (file) => import(source(file));

(async () => {
  const math = await load('src/components/hero/network-math.js');
  const digits = await load('src/components/hero/digits.js');
  const boundary = await load('src/components/hero/boundary-math.js');
  const motion = await load('src/components/hero/motion.js');
  const { convolve, filters, relu } = await load('src/learning/models/cnn-math.js');
  const { accuracy, backward, createNetwork, createRandom, emptyLike, forward, loss, train } = math;

  // The error that travels back must match a numerical derivative.
  const random = createRandom(3);
  const nextDigit = () => digits.sampleDigit(random);
  const weights = createNetwork([digits.columns * digits.rows, 12, 12, 10], random);
  train(weights, nextDigit, 50);
  const precise = weights.map((matrix) => Float64Array.from(matrix));
  const example = nextDigit();
  const gradients = precise.map((matrix) => new Float64Array(matrix.length));
  backward(precise, example, gradients);
  precise.forEach((matrix, layer) => {
    for (let index = 0; index < matrix.length; index += 7) {
      const value = matrix[index];
      matrix[index] = value + .01;
      const above = loss(precise, example);
      matrix[index] = value - .01;
      const below = loss(precise, example);
      matrix[index] = value;
      assert.ok(Math.abs((above - below) / .02 - gradients[layer][index]) < 1e-3, `gradient ${layer}/${index}`);
    }
  });
  assert.ok(emptyLike(weights).every((matrix, layer) => matrix.length === weights[layer].length && !matrix.some(Boolean)));
  const total = forward(weights, example.input).at(-1).reduce((sum, value) => sum + value, 0);
  assert.ok(Math.abs(total - 1) < 1e-5, 'probabilities add up to one');

  const buffers = [];
  for (const point of [example.input, nextDigit().input]) {
    assert.deepEqual(forward(weights, point, buffers), forward(weights, point), 'reused layers match fresh inference');
  }

  // A line is as vivid as the change its pixel makes: remove the pixel and compare the sums.
  const values = math.signals(precise, example.input);
  const influences = math.influence(precise, values);
  const width = digits.columns * digits.rows + 1;
  const sums = (input) => [...math.signals([precise[0]], input).at(-1)];
  const changes = Array.from({ length: width - 1 }, (_, pixel) => {
    const without = Float64Array.from(example.input);
    without[pixel] = 0;
    const [full, less] = [sums(Float64Array.from(example.input)), sums(without)];
    return full.map((sum, target) => Math.abs(sum - less[target]));
  });
  const largest = Math.max(...changes.flat());
  changes.forEach((change, pixel) => change.forEach((value, target) => {
    assert.ok(Math.abs(influences[0][target * width + pixel] - value / largest) < 1e-5, `influence ${pixel}/${target}`);
  }));
  influences.forEach((levels) => assert.ok(Math.abs(Math.max(...levels) - 1) < 1e-9, 'one line per layer is fully vivid'));

  const { createTones } = await load('src/components/hero/tones.js');
  for (const hex of ['#61a2ff', '#ff775f']) {
    const tone = createTones(hex);
    const read = (amount) => tone(amount).match(/[\d.]+/g).map(Number);
    const steps = Array.from({ length: 17 }, (_, index) => read(index / 16));
    assert.equal(steps[0][1], 0, 'no influence is gray');
    assert.ok(steps.every(([hue, , light]) => hue === steps[0][0] && light === steps[0][2]), 'only the saturation changes');
    assert.ok(steps.every(([, saturation], index) => !index || saturation > steps[index - 1][1]), 'saturation grows with influence');
    // Turn the most vivid tone back into the token color.
    const [hue, saturation, light] = steps[16].map((value, index) => index ? value / 100 : value);
    const channel = (n) => { const k = (n + hue / 30) % 12; return light - saturation * Math.min(light, 1 - light) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    [0, 8, 4].forEach((n, index) => {
      assert.ok(Math.abs(channel(n) * 255 - parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16)) < 2, `${hex} at full saturation`);
    });
  }

  // Both networks start near guessing and really improve, whatever the seed.
  for (const seed of [1, 77, 4242, 900001]) {
    const draw = createRandom(seed);
    const digit = () => digits.sampleDigit(draw);
    const examples = Array.from({ length: 200 }, digit);
    const reader = createNetwork([digits.columns * digits.rows, 12, 12, 10], draw);
    const before = accuracy(reader, examples);
    train(reader, digit, 900);
    assert.ok(before < .35, `untrained digits: ${before}`);
    assert.ok(accuracy(reader, examples) > .85, `trained digits: ${accuracy(reader, examples)}`);

    for (const [name, { side, rate }] of Object.entries(boundary.shapes)) {
      const points = boundary.samplePoints(name, draw);
      assert.ok(points.every(({ x, y, label }) => label === Number(side(x, y) > 0)), `${name} labels`);
      assert.ok(points.every(({ x, y }) => Math.abs(x) >= boundary.middle.x || Math.abs(y) >= boundary.middle.y),
        `${name} keeps the title clear`);
      const smaller = points.filter(({ label }) => label).length / points.length;
      assert.ok(smaller > .2 && smaller < .8, `${name} has both groups: ${smaller}`);
      const splitter = createNetwork([2, 10, 10, 2], draw);
      train(splitter, () => points[Math.floor(draw() * points.length)], 900, rate, 16);
      const learned = accuracy(splitter, points);
      assert.ok(learned > .9, `${name} boundary: ${learned}`);
    }
  }

  const story = motion.createStory({ first: 2, second: 1 });
  assert.deepEqual([story.end, story.at('first', 1), story.at('second', 1), story.at('second', 9)], [3, .5, 0, 1], 'story timing');
  assert.deepEqual([story.beat(0), story.beat(2), story.beat(9)], ['first', 'second', 'second'], 'story order');
  assert.deepEqual([0, 9].map((index) => motion.stagger(1, index, 10)), [1, 1], 'staggered items all finish');
  assert.equal(motion.stagger(1, 39, 40, .2), 1, 'the last of many items finishes');
  assert.deepEqual([0, 9].map((index) => motion.stagger(0, index, 10)), [0, 0], 'staggered items all wait');

  const strongest = (label, filter) => Math.max(...relu(convolve(digits.digitPicture(label), filter)).flat());
  for (let label = 0; label < 10; label += 1) {
    const picture = digits.digitPicture(label);
    assert.equal(picture.length, digits.pictureSize);
    assert.ok(picture.flat().every((value) => value >= 0 && value <= 1), `picture ${label} stays in range`);
    assert.ok(Object.values(filters).some((filter) => strongest(label, filter) > 1), `picture ${label} has features`);
  }
  assert.ok(strongest(1, filters.vertical) > strongest(1, filters.diagonal), 'the digit 1 is mostly vertical');

  // The lines of each filter follow what that filter found, not only how bright the pixels are.
  const { pixelEffects } = await load('src/components/hero/filter-scene.js');
  const directions = [filters.vertical, filters.horizontal, filters.diagonal, [...filters.diagonal].reverse()];
  const correlation = (a, b) => {
    const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
    const [centerA, centerB] = [mean(a), mean(b)];
    const together = (x, y) => x.reduce((sum, value, index) => sum + value * y[index], 0);
    const [offA, offB] = [a.map((value) => value - centerA), b.map((value) => value - centerB)];
    return together(offA, offB) / Math.sqrt(together(offA, offA) * together(offB, offB));
  };
  for (let label = 0; label < 10; label += 1) {
    const picture = digits.digitPicture(label);
    const maps = directions.map((filter) => relu(convolve(picture, filter)));
    const top = Math.max(...maps.flat(2));
    const vivid = maps.map((map, index) => map.flatMap((line, row) => line.map((value, column) => {
      const effects = pixelEffects(picture, directions[index], row, column, top);
      const sum = effects.reduce((total, effect) => total + effect, 0);
      assert.ok(Math.abs(sum - value * value / top / 2) < 1e-9, `effects ${label}/${index} add up to the squared response`);
      assert.ok(effects.every((effect) => Math.abs(effect) <= 1 && (value > 0 || !effect)), 'no response leaves every line gray');
      return effects.reduce((total, effect) => total + Math.abs(effect), 0);
    })));
    vivid.forEach((one, index) => vivid.slice(0, index).forEach((other, before) => {
      assert.ok(correlation(one, other) < .6, `filters ${before} and ${index} do not light up together on ${label}`);
    }));
  }

  // Play every scene with a silent canvas: the steps come in order and the story ends.
  const silent = new Proxy({}, { get: (_, name) => name === 'measureText' ? () => ({ width: 10 })
    : name === 'createImageData' ? (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }) : () => {}, set: () => true });
  globalThis.document = { createElement: () => ({ getContext: () => silent }) };
  const color = Object.fromEntries(['light', 'night', 'blue', 'aqua', 'mint', 'gold', 'coral'].map((name) => [name, '#123456']));
  for (const [file, maker, steps] of [
    ['digit-scene', 'createDigitScene', 1], ['boundary-scene', 'createBoundaryScene', 4], ['filter-scene', 'createFilterScene', 7],
  ]) {
    const { [maker]: create } = await load(`src/components/hero/${file}.js`);
    const scene = create({ context: silent, color, clearTitle() {}, font: 'sans-serif', random: createRandom(12), width: 800, height: 600, unit: 1, portrait: false });
    scene.reset();
    scene.resize();
    const seen = new Set();
    let seconds = 0;
    for (let ended = false; !ended; seconds += 1 / 15) {
      assert.ok(seconds < 45, `${file} ends`);
      ended = scene.advance(1 / 15);
      scene.draw();
      assert.ok(scene.status() && !/undefined|NaN/.test(scene.status()), `${file} status: ${scene.status()}`);
      seen.add(scene.status().replace(/[\d,]+/g, '#'));
    }
    if (file === 'digit-scene') assert.match(scene.status(), /^900번 학습/, 'every learning step is taken');
    if (file === 'boundary-scene') assert.match(scene.status(), /^새로운 점 40개 중/, 'every new point is counted');
    assert.ok(Math.abs(seconds - 24) < .6, `${file} lasts ${seconds}`);
    assert.ok(seen.size >= steps, `${file} shows its steps: ${[...seen].join(' / ')}`);
  }

  const site = read('index.html');
  assert.ok(site.includes('class="home-hero"') && site.includes('data-home-action'), 'first screen works before JS');
  for (const hook of ['data-scene-title', 'data-scene-status', 'motion-toggle', 'hero-scene']) {
    assert.ok(site.includes(hook), `${hook} is on the home page`);
  }
  console.log('PASS: gradients, pixel influence, line colors, digit network, boundary networks, title space, story timing, digit pictures, filter responses, separate filter lines, three stories, home hooks');
})().catch((error) => { console.error(error); process.exit(1); });
