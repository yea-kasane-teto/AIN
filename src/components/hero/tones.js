const levels = 16;

// One color from gray to its full saturation, prepared once so that drawing stays cheap.
// The lightness never changes: only the saturation tells how strong something is.
export function createTones(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const top = Math.max(red, green, blue);
  const range = top - Math.min(red, green, blue);
  const lightness = top - range / 2;
  const saturation = range ? range / (1 - Math.abs(2 * lightness - 1)) : 0;
  const sector = !range ? 0 : top === red ? (green - blue) / range : top === green ? (blue - red) / range + 2 : (red - green) / range + 4;
  const colors = Array.from({ length: levels + 1 }, (_, level) =>
    `hsl(${Math.round((sector * 60 + 360) % 360)} ${(saturation * level / levels * 100).toFixed(1)}% ${(lightness * 100).toFixed(1)}%)`);
  return (amount) => colors[Math.round(Math.max(0, Math.min(1, amount)) * levels)];
}
