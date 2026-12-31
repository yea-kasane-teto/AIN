import { attend, softmax } from './attention-math.js';

// Two features describe the word and two describe its place. All values are chosen by hand.
export const phrases = {
  redApple: ['빨간', '사과와', '노란', '배'],
  yellowApple: ['노란', '사과와', '빨간', '배'],
};
const color = [2, 0, 0, 0];
const object = [0, 2, 0, 0];
const none = [0, 0, 0, 0];
const wordVectors = { 빨간: color, 노란: color, 사과와: object, 배: object };
// Each place turns 90 degrees, so neighbours are easy to tell apart.
const placeVectors = [[0, 0, 2, 0], [0, 0, 0, 2], [0, 0, -2, 0], [0, 0, 0, -2]];
const add = (a, b) => a.map((value, index) => value + b[index]);

// The noun looks for a color word right before it.
export function findColor(phrase, noun, withPlaces) {
  const focus = phrase.indexOf(noun);
  const vectors = phrase.map((word) => wordVectors[word]);
  const places = placeVectors.map((place) => withPlaces ? place : none);
  const query = add(color, places[focus - 1]);
  const colors = phrase.map((word) => [Number(word === '빨간'), Number(word === '노란')]);
  const { scores, weights, result: [red, yellow] } =
    attend(query, vectors.map((vector, index) => add(vector, places[index])), colors);
  return { focus, vectors, places, query, scores, weights, red, yellow };
}

export const words = ['나는', '아침에', '빵을', '먹었다'];
export const wordScores = [
  [1, 0, 0, 2],
  [0, 1, 0, 2],
  [0, 0, 1, 2],
  [1, 1, 2, 0],
];

// Hidden words get minus infinity before Softmax, so the rest still adds up to 1.
export const wordWeights = (masked) => wordScores.map((row, current) =>
  softmax(row.map((score, index) => masked && index > current ? -Infinity : score)));
