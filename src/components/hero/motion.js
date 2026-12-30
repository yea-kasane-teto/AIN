export const clamp = (value) => Math.max(0, Math.min(1, value));
// Slow at both ends, so every movement starts and stops gently.
export const ease = (value) => { const t = clamp(value); return t * t * t * (t * (t * 6 - 15) + 10); };
// The part of a movement between two moments, as its own 0 to 1.
export const part = (progress, from, to) => ease((progress - from) / (to - from));
// Items start one after another; each takes the given share of the whole movement.
export const stagger = (progress, index, count, share = .4) =>
  progress >= 1 ? 1 : ease((progress - (1 - share) * index / Math.max(1, count - 1)) / share);
export const mix = (from, to, amount) => from + (to - from) * amount;
export const number = (value, digits = 2) => value.toFixed(digits).replace('-', '−');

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

// Writes an equation the way a hand would: each outline is drawn, then filled in.
// Tokens look like { text, sub, tint }.
export function writeEquation(context, tokens, { x, y, size, room, font, progress, visible = 1 }) {
  const fonts = (scale) => [`500 ${size * scale}px ${font}`, `500 ${size * scale * .62}px ${font}`];
  const measure = (scale) => tokens.reduce((sum, { text, sub }) => {
    const [main, small] = fonts(scale);
    context.font = main;
    const width = context.measureText(text).width;
    context.font = small;
    return sum + width + (sub ? context.measureText(sub).width + size * scale * .06 : 0);
  }, 0);
  const scale = Math.min(1, room / measure(1));
  const [main, small] = fonts(scale);
  const glyphs = tokens.flatMap(({ text, sub, tint }) => [
    ...[...text].map((letter) => ({ letter, tint, font: main, drop: 0 })),
    ...[...(sub ?? '')].map((letter) => ({ letter, tint, font: small, drop: size * scale * .24 })),
  ]);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  let left = x - measure(scale) / 2;
  glyphs.forEach(({ letter, tint, font: face, drop }, index) => {
    const written = stagger(progress, index, glyphs.length, .3);
    context.font = face;
    if (written > 0 && letter !== ' ') {
      context.fillStyle = context.strokeStyle = tint;
      if (written < 1) {
        const outline = size * 4;
        context.globalAlpha = visible * (1 - part(written, .7, 1));
        context.lineWidth = Math.max(.8, size * .045);
        context.setLineDash([outline * clamp(written * 1.6), outline]);
        context.strokeText(letter, left, y + drop);
        context.setLineDash([]);
      }
      context.globalAlpha = visible * part(written, .45, 1);
      context.fillText(letter, left, y + drop);
    }
    left += context.measureText(letter).width + (drop ? size * scale * .06 : 0);
  });
}
