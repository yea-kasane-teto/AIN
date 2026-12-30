// Scores are chosen by hand: a real model learns a vector for every word.
export const sentences = {
  better: [['처음엔', 0], ['지루했는데', -1], ['갈수록', 0], ['재밌었어', 1]],
  worse: [['처음엔', 0], ['재밌었는데', 1], ['갈수록', 0], ['지루했어', -1]],
};

// Input weight 1 and bias 0 keep the worked example short.
export const nextState = (input, previous, recurrent) => Math.tanh(input + recurrent * previous);

export function hiddenStates(inputs, recurrent) {
  let state = 0;
  return inputs.map((input) => (state = nextState(input, state, recurrent)));
}

// How strongly the first state still affects each state when tanh has slope 1.
export const influence = (recurrent, length) =>
  Array.from({ length }, (_, step) => recurrent ** step);
