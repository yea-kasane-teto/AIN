// Small tanh networks with a softmax output that really learn in the browser.
export function createRandom(seed) {
  let state = seed % 2147483646 + 1;
  return () => (state = state * 16807 % 2147483647) / 2147483647;
}

// weights[layer] holds one row per target neuron; the last value in a row is its bias.
export const createNetwork = (sizes, random) => sizes.slice(1).map((size, index) => {
  const width = sizes[index] + 1;
  const scale = Math.sqrt(6 / (sizes[index] + size));
  return Float32Array.from({ length: size * width }, (_, position) =>
    position % width === width - 1 ? 0 : (random() * 2 - 1) * scale);
});

export const emptyLike = (weights) => weights.map((matrix) => new Float32Array(matrix.length));

// What every layer passes on; the last one holds plain scores.
// A grid can pass the same buffers for every point when it only needs the last answer.
export function signals(weights, input, values = []) {
  values[0] = input;
  weights.forEach((matrix, layer) => {
    const source = values[layer];
    const width = source.length + 1;
    const output = values[layer + 1] ??= new Float32Array(matrix.length / width);
    for (let target = 0; target < output.length; target += 1) {
      let sum = matrix[target * width + source.length];
      for (let index = 0; index < source.length; index += 1) sum += matrix[target * width + index] * source[index];
      output[target] = layer < weights.length - 1 ? Math.tanh(sum) : sum;
    }
  });
  return values;
}

// The same, with the scores turned into probabilities.
export function forward(weights, input, buffers) {
  const values = signals(weights, input, buffers);
  const output = values.at(-1);
  let top = output[0];
  for (let i = 1; i < output.length; i += 1) top = Math.max(top, output[i]);
  let total = 0;
  for (let index = 0; index < output.length; index += 1) total += output[index] = Math.exp(output[index] - top);
  for (let index = 0; index < output.length; index += 1) output[index] /= total;
  return values;
}

// How much every connection adds to its target for this input, next to the largest one of its layer.
export const influence = (weights, values) => weights.map((matrix, layer) => {
  const source = values[layer];
  const added = matrix.map((weight, index) => Math.abs(weight * (source[index % (source.length + 1)] ?? 0)));
  const largest = added.reduce((top, value) => Math.max(top, value), 1e-9);
  return added.map((value) => value / largest);
});

export const loss = (weights, { input, label }) => -Math.log(Math.max(1e-9, forward(weights, input).at(-1)[label]));

// Adds the cross-entropy gradient of one example to gradients.
export function backward(weights, { input, label }, gradients) {
  const values = forward(weights, input);
  let errors = values.at(-1).map((value, index) => value - Number(index === label));
  for (let layer = weights.length - 1; layer >= 0; layer -= 1) {
    const source = values[layer];
    const width = source.length + 1;
    const previous = new Float32Array(source.length);
    errors.forEach((error, target) => {
      for (let index = 0; index < source.length; index += 1) {
        previous[index] += weights[layer][target * width + index] * error;
        gradients[layer][target * width + index] += error * source[index];
      }
      gradients[layer][target * width + source.length] += error;
    });
    errors = previous.map((error, index) => error * (1 - source[index] ** 2));
  }
}

export function train(weights, nextExample, steps, rate = .12, batch = 10) {
  for (let step = 0; step < steps; step += 1) {
    const gradients = emptyLike(weights);
    for (let count = 0; count < batch; count += 1) backward(weights, nextExample(), gradients);
    weights.forEach((matrix, layer) => {
      matrix.forEach((_, index) => { matrix[index] -= rate / batch * gradients[layer][index]; });
    });
  }
}

export const guess = (weights, input) => {
  const output = forward(weights, input).at(-1);
  return output.indexOf(Math.max(...output));
};

export const accuracy = (weights, examples) =>
  examples.filter(({ input, label }) => guess(weights, input) === label).length / examples.length;
