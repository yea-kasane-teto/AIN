// A small network that really learns the digits 0-9 in the browser.
export const columns = 7;
export const rows = 9;
export const layers = [columns * rows, 12, 12, 10];

const glyphs = [
  '01110 10001 10011 10101 11001 10001 01110', '00100 01100 00100 00100 00100 00100 01110',
  '01110 10001 00001 00010 00100 01000 11111', '11111 00010 00100 00010 00001 10001 01110',
  '00010 00110 01010 10010 11111 00010 00010', '11111 10000 11110 00001 00001 10001 01110',
  '00110 01000 10000 11110 10001 10001 01110', '11111 00001 00010 00100 01000 01000 01000',
  '01110 10001 10001 01110 10001 10001 01110', '01110 10001 10001 01111 00001 00010 01100',
].map((glyph) => glyph.split(' '));

export function createRandom(seed) {
  let state = seed % 2147483646 + 1;
  return () => (state = state * 16807 % 2147483647) / 2147483647;
}

// Shift every digit by up to one cell and vary its brightness, so no two are alike.
export function drawDigit(label, random) {
  const left = Math.floor(random() * 3);
  const top = Math.floor(random() * 3);
  return Float32Array.from({ length: columns * rows }, (_, index) => {
    const x = index % columns - left;
    const y = Math.floor(index / columns) - top;
    return glyphs[label][y]?.[x] === '1' ? .7 + random() * .3 : random() ** 3 * .35;
  });
}

export const sample = (random) => {
  const label = Math.floor(random() * 10);
  return { label, pixels: drawDigit(label, random) };
};

// weights[layer] holds one row per target neuron; the last value in a row is its bias.
export const createNetwork = (random) => layers.slice(1).map((size, index) => {
  const width = layers[index] + 1;
  const scale = Math.sqrt(6 / (layers[index] + size));
  return Float32Array.from({ length: size * width }, (_, position) =>
    position % width === width - 1 ? 0 : (random() * 2 - 1) * scale);
});

export function forward(weights, pixels) {
  const values = [pixels];
  weights.forEach((matrix, layer) => {
    const input = values[layer];
    const width = input.length + 1;
    const output = new Float32Array(layers[layer + 1]);
    for (let target = 0; target < output.length; target += 1) {
      let sum = matrix[target * width + input.length];
      for (let source = 0; source < input.length; source += 1) sum += matrix[target * width + source] * input[source];
      output[target] = sum;
    }
    if (layer < weights.length - 1) {
      output.forEach((sum, index) => { output[index] = Math.tanh(sum); });
    } else {
      const top = Math.max(...output);
      output.forEach((sum, index) => { output[index] = Math.exp(sum - top); });
      const total = output.reduce((sum, value) => sum + value, 0);
      output.forEach((value, index) => { output[index] = value / total; });
    }
    values.push(output);
  });
  return values;
}

export const loss = (weights, { pixels, label }) => -Math.log(Math.max(1e-9, forward(weights, pixels).at(-1)[label]));

// Adds the cross-entropy gradient of one example to gradients.
export function backward(weights, { pixels, label }, gradients) {
  const values = forward(weights, pixels);
  let errors = values.at(-1).map((value, index) => value - Number(index === label));
  for (let layer = weights.length - 1; layer >= 0; layer -= 1) {
    const input = values[layer];
    const width = input.length + 1;
    const previous = new Float32Array(input.length);
    errors.forEach((error, target) => {
      for (let source = 0; source < input.length; source += 1) {
        previous[source] += weights[layer][target * width + source] * error;
        gradients[layer][target * width + source] += error * input[source];
      }
      gradients[layer][target * width + input.length] += error;
    });
    errors = previous.map((error, index) => error * (1 - input[index] ** 2));
  }
}

export function train(weights, random, steps, rate = .12, batch = 10) {
  for (let step = 0; step < steps; step += 1) {
    const gradients = weights.map((matrix) => new Float32Array(matrix.length));
    for (let count = 0; count < batch; count += 1) backward(weights, sample(random), gradients);
    weights.forEach((matrix, layer) => {
      matrix.forEach((_, index) => { matrix[index] -= rate / batch * gradients[layer][index]; });
    });
  }
}

export const accuracy = (weights, examples) => examples.filter(({ pixels, label }) => {
  const output = forward(weights, pixels).at(-1);
  return output.indexOf(Math.max(...output)) === label;
}).length / examples.length;
