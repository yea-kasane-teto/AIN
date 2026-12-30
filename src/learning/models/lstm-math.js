export const rnnFactor = .8;
export const memory = { previous: .8, candidate: -.6 };

// Gates are between 0 and 1. The output gate reads tanh of the new memory.
export function lstmStep({ previous, candidate }, { forget, input, output }) {
  const kept = forget * previous;
  const added = input * candidate;
  const next = kept + added;
  return { kept, added, next, hidden: output * Math.tanh(next) };
}

// Share of the first memory left at each step when nothing new is added.
export const remaining = (factor, length) =>
  Array.from({ length }, (_, step) => factor ** step);
