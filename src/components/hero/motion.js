export const clamp = (value) => Math.max(0, Math.min(1, value));
// Slow at both ends, so every movement starts and stops gently.
export const ease = (value) => { const t = clamp(value); return t * t * t * (t * (t * 6 - 15) + 10); };
// The part of a movement between two moments, as its own 0 to 1.
export const part = (progress, from, to) => ease((progress - from) / (to - from));
// Items start one after another; each takes the given share of the whole movement.
export const stagger = (progress, index, count, share = .4) =>
  progress >= 1 ? 1 : ease((progress - (1 - share) * index / Math.max(1, count - 1)) / share);
export const mix = (from, to, amount) => from + (to - from) * amount;

// Beats play in order. at(name) tells how far a beat is: 0 before it, 1 after it.
export function createStory(beats) {
  let end = 0;
  const spans = Object.fromEntries(Object.entries(beats).map(([name, seconds]) => {
    const span = { start: end, end: end + seconds };
    end = span.end;
    return [name, span];
  }));
  return {
    spans,
    end,
    at: (name, time) => clamp((time - spans[name].start) / (spans[name].end - spans[name].start)),
    beat: (time) => Object.keys(spans).find((name) => time < spans[name].end) ?? Object.keys(spans).at(-1),
  };
}
