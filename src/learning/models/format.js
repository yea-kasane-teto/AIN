export const signed = (value) => String(value).replace('-', '−');

// Blue is positive and red is negative; the number is always shown as well.
export function tone(value, limit, range = 47) {
  if (!value) return '';
  const strength = Math.round(18 + range * Math.min(1, Math.abs(value) / limit));
  return `--tone: ${value > 0 ? 'var(--accent)' : 'var(--plot-target)'}; --strength: ${strength}%`;
}
