import { iconMarkup } from './unitCard.js';

const icons = {
  base: 'book', math: 'sigma', ml: 'chart', dl: 'network', models: 'layers', advanced: 'bulb',
};

export const areaIcon = (area) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${iconMarkup[icons[area.id]]}</svg>`;

export function learningArtwork(area) {
  return `<div class="hero-art learning-art" aria-hidden="true">
    <span class="hero-orbit hero-orbit-one"></span>
    <span class="hero-orbit hero-orbit-two"></span>
    <div class="hero-visual-card">
      <span class="hero-category-icon">${areaIcon(area)}</span>
      <span class="hero-visual-name">${area.title}</span>
    </div>
  </div>`;
}
