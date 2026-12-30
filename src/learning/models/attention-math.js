// Features and vectors are chosen by hand: a real model learns them from data.
export const features = ['사람', '물건', '장소', '행동'];
export const words = [
  ['민지는', [2, 0, 0, 0]],
  ['사과를', [0, 2, 0, 0]],
  ['식탁에', [0, 1, 2, 0]],
  ['두었다', [0, 0, 0, 2]],
];
export const queries = {
  who: ['누가', [2, 0, 0, 0]],
  what: ['무엇을', [0, 2, 0, 0]],
  where: ['어디에', [0, 0, 2, 0]],
};

export const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);

export function softmax(scores) {
  const top = Math.max(...scores);
  const powers = scores.map((score) => Math.exp(score - top));
  const total = powers.reduce((sum, value) => sum + value, 0);
  return powers.map((value) => value / total);
}

export function attend(query, keys, values, scale = Math.sqrt(query.length)) {
  const scores = keys.map((key) => dot(query, key) / scale);
  const weights = softmax(scores);
  const result = values[0].map((_, column) => dot(weights, values.map((value) => value[column])));
  return { scores, weights, result };
}

// One word has the given score and the others 0. Distance never enters the score.
export const sentenceWeights = (length, position, score) =>
  softmax(Array.from({ length }, (_, index) => index === position - 1 ? score : 0));
