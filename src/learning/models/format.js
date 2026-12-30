export const signed = (value) => String(value).replace('-', '−');
export const fixed = (value) => signed((Math.abs(value) < .005 ? 0 : value).toFixed(2));
export const percent = (value) => value > 0 && value < 1e-6 ? '0.0001% 미만' :
  Number((value * 100).toPrecision(3)).toLocaleString('ko-KR', { maximumFractionDigits: 6 }) + '%';

// Blue is positive and red is negative; the number is always shown as well.
export function tone(value, limit, range = 47) {
  if (!value) return '';
  const strength = Math.round(18 + range * Math.min(1, Math.abs(value) / limit));
  return `--tone: ${value > 0 ? 'var(--accent)' : 'var(--plot-target)'}; --strength: ${strength}%`;
}
