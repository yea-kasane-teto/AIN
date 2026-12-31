import { iconMarkup } from './unitCard.js';

const icons = {
  base: 'book', math: 'sigma', ml: 'chart', dl: 'network', models: 'layers', advanced: 'bulb',
};

// The same diagrams identify subjects on the home page, roadmap and lessons.
function dot(x, y, radius, color) {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="var(--${color})"/>`;
}

function vectors() {
  return `
    <path d="M18 94H164M40 114V9" stroke="var(--field)" stroke-width="1.2"/>
    <path d="M132 94V24H40" fill="none" stroke="var(--field)" stroke-dasharray="4 5"/>
    <g fill="none" stroke-width="3" stroke-linejoin="round">
      <path d="M40 94L132 24M116 25L132 24L126 39" stroke="var(--teal)"/>
      <path d="M40 94L78 16M65 26L78 16L79 32" stroke="var(--plot-target)"/>
    </g>
    ${dot(40, 94, 4, 'ink')}`;
}

function regression() {
  const points = [[24,84],[31,100],[48,68],[54,94],[67,61],[76,81],[87,54],
    [96,47],[106,67],[113,28],[121,46],[134,30],[148,39],[155,14]];
  return `
    <path d="M16 100L164 16" stroke="var(--plot-target)" stroke-width="2.5"/>
    ${points.map(([x, y]) => dot(x, y, 4, 'accent')).join('')}`;
}

function network() {
  const layers = [[30,60,90], [15,45,75,105], [30,60,90], [60]];
  const colors = ['teal','accent','violet','plot-target'];
  const x = i => 21 + i * 46;
  const lines = layers.slice(1).flatMap((layer, i) => layer.flatMap(y =>
    layers[i].map(prev => `M${x(i)} ${prev}L${x(i + 1)} ${y}`)));
  return `
    <path d="${lines.join('')}" stroke="var(--field)" stroke-opacity=".52" fill="none"/>
    ${layers.map((layer, i) => layer.map(y => dot(x(i), y, 7, colors[i])).join('')).join('')}`;
}

function featureMap() {
  const cells = (left, top, count, color) => Array.from({ length: count * count }, (_, i) => {
    const row = Math.floor(i / count);
    const column = i % count;
    return `<rect x="${left + column * 16}" y="${top + row * 16}" width="14" height="14" fill="var(--${color(row, column)})"/>`;
  }).join('');
  return `
    ${cells(12, 21, 5, (row, column) => column === 2 ? 'accent' : 'border')}
    <path d="M59 20L118 35M59 68L118 52" stroke="var(--field)" stroke-dasharray="4 5"/>
    <rect x="11" y="20" width="48" height="48" stroke="var(--plot-target)" stroke-width="2.5"/>
    ${cells(119, 36, 3, (row, column) => column === 1 ? 'teal' : 'border')}
    <rect x="118" y="35" width="16" height="17" stroke="var(--plot-target)" stroke-width="2.5"/>`;
}

function outlier() {
  const points = [[62,44],[84,40],[46,60],[68,62],[92,58],[108,52],[54,80],[78,80],[100,76],[72,98],[94,94]];
  return `
    <ellipse cx="76" cy="69" rx="54" ry="45" fill="var(--teal)" fill-opacity=".14" stroke="var(--teal)" stroke-width="1.6" stroke-dasharray="5 5"/>
    ${points.map(([x, y]) => dot(x, y, 4.5, 'teal')).join('')}
    <path d="M157 11l9 9-9 9-9-9z" fill="var(--plot-target)"/>`;
}

const diagrams = {
  base: `<circle cx="90" cy="60" r="53" fill="var(--orbit-aqua)" fill-opacity=".38"/>
    <circle cx="90" cy="75" r="38" fill="var(--teal)" fill-opacity=".67"/>
    ${dot(90, 91, 22, 'ink')}`,
  math: vectors(),
  ml: regression(),
  dl: network(),
  models: featureMap(),
  advanced: outlier(),
};

export function conceptDiagram() {
  return `<svg viewBox="0 0 200 120" role="img" aria-label="인공지능의 한 분야인 머신러닝과 그 안에 속하는 딥러닝">
    <g transform="translate(-30 0)">${diagrams.base}</g>
    <g text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">
      <text x="60" y="26">AI</text>
      <text x="60" y="57">ML</text>
      <text x="60" y="95" fill="var(--light)">DL</text>
    </g>
    <path d="M79 22H136 M79 53H136 M79 91H136" stroke="var(--field)" stroke-width=".6"/>
    <g font-size="11" font-weight="600" fill="var(--ink)">
      <text x="142" y="26">인공지능</text>
      <text x="142" y="57">머신러닝</text>
      <text x="142" y="95">딥러닝</text>
    </g>
  </svg>`;
}

export function areaIcon(area) {
  if (diagrams[area.id]) {
    return `<svg class="subject-diagram" viewBox="0 0 180 120" aria-hidden="true" focusable="false">${diagrams[area.id]}</svg>`;
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${iconMarkup[icons[area.id]]}</svg>`;
}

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
