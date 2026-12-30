import { convolve, filters, inputSize, pictures, pool, poolSize, relu, windowTerms } from './cnn-math.js';

const $ = (id) => document.getElementById(id);
const signed = (value) => String(value).replace('-', '−');
const rowsAsText = (map) => map.map((row) => row.map(signed).join(' ')).join(' / ');

// Negative cells stay lighter so dark numbers remain readable on them.
function tone(value) {
  if (!value) return '';
  const strength = Math.round(18 + (value > 0 ? 82 : 47) * Math.min(1, Math.abs(value) / 6));
  return `--tone: ${value > 0 ? 'var(--accent)' : 'var(--plot-target)'}; --strength: ${strength}%`;
}

function drawMap(node, map, describe, className = () => '') {
  node.innerHTML = map.map((row, y) => row.map((value, x) => {
    const classes = ['cnn-cell', value >= 5 ? 'is-strong' : '', className(y, x)].filter(Boolean).join(' ');
    return `<span class="${classes}" data-row="${y}" data-column="${x}" style="${tone(value)}">${signed(value)}</span>`;
  }).join('')).join('');
  node.setAttribute('aria-label', describe + ' ' + rowsAsText(map));
}

function mountConvolution() {
  const pad = $('convInput');
  const picture = $('convPicture');
  const filterSelect = $('convFilter');
  const rowInput = $('convRow');
  const columnInput = $('convColumn');
  let image = pictures.vertical();

  pad.innerHTML = image.map((row, y) => row.map((_, x) =>
    `<button type="button" class="cnn-cell" data-row="${y}" data-column="${x}" aria-label="${y + 1}행 ${x + 1}열" tabindex="${y || x ? -1 : 0}"></button>`
  ).join('')).join('');
  const cells = [...pad.children];

  function draw() {
    const filter = filters[filterSelect.value];
    const row = Number(rowInput.value) - 1;
    const column = Number(columnInput.value) - 1;
    const map = convolve(image, filter);
    const painted = windowTerms(image, filter, row, column).filter(({ pixel }) => pixel);

    cells.forEach((cell, index) => {
      const y = Math.floor(index / inputSize);
      const x = index % inputSize;
      cell.setAttribute('aria-pressed', String(Boolean(image[y][x])));
      cell.classList.toggle('is-window', y >= row && y < row + filter.length && x >= column && x < column + filter.length);
    });
    drawMap($('convKernel'), filter, '필터 값.');
    drawMap($('convMap'), map, '특징 맵.', (y, x) => y === row && x === column ? 'is-selected' : '');

    $('convRowValue').textContent = `${row + 1}행`;
    $('convColumnValue').textContent = `${column + 1}열`;
    $('convCell').textContent = signed(map[row][column]);
    $('convMax').textContent = signed(Math.max(...map.flat()));
    $('convCount').textContent = `${map.flat().filter((value) => value > 0).length}칸`;
    $('convEquation').textContent = painted.length ?
      `칠한 칸과 겹친 필터 값: ${painted.map(({ weight }) => weight < 0 ? `(${signed(weight)})` : weight).join(' + ')} = ${signed(map[row][column])}` :
      '필터와 겹친 칸이 모두 비어 있어서 결과는 0이에요.';
  }

  pad.addEventListener('click', (event) => {
    const cell = event.target.closest('button');
    if (!cell) return;
    const { row, column } = cell.dataset;
    image[row][column] = 1 - image[row][column];
    picture.value = 'custom';
    focusCell(cell);
    draw();
  });

  // One tab stop for the pad; arrow keys move between its 64 cells.
  function focusCell(cell) {
    cells.forEach((item) => { item.tabIndex = item === cell ? 0 : -1; });
    cell.focus({ preventScroll: true });
  }
  pad.addEventListener('keydown', (event) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    const cell = event.target.closest('button');
    if (!step || !cell) return;
    event.preventDefault();
    const y = Number(cell.dataset.row) + step[0];
    const x = Number(cell.dataset.column) + step[1];
    if (y >= 0 && y < inputSize && x >= 0 && x < inputSize) focusCell(cells[y * inputSize + x]);
  });

  $('convMap').addEventListener('click', (event) => {
    const cell = event.target.closest('.cnn-cell');
    if (!cell) return;
    rowInput.value = Number(cell.dataset.row) + 1;
    columnInput.value = Number(cell.dataset.column) + 1;
    draw();
  });
  picture.addEventListener('change', () => {
    if (picture.value !== 'custom') image = pictures[picture.value]();
    draw();
  });
  filterSelect.addEventListener('change', draw);
  rowInput.addEventListener('input', draw);
  columnInput.addEventListener('input', draw);
  draw();
}

function mountPooling() {
  const type = $('poolType');
  const position = $('poolPosition');

  function draw() {
    const map = relu(convolve(pictures.vertical(Number(position.value) - 1), filters.vertical));
    const result = pool(map, type.value);
    const shaded = (y, x) => (Math.floor(y / poolSize) + Math.floor(x / poolSize)) % 2 ? 'is-shaded' : '';
    drawMap($('poolInput'), map, 'ReLU를 적용한 특징 맵.', (y, x) => [
      shaded(y, x), y % poolSize ? '' : 'starts-row', x % poolSize ? '' : 'starts-column',
    ].filter(Boolean).join(' '));
    drawMap($('poolOutput'), result, '풀링 결과.');
    $('poolPositionValue').textContent = `${position.value}열`;
    $('poolResult').textContent = rowsAsText(result);
    $('poolColumn').textContent = `${map[0].findIndex((value) => value > 0) + 1}열`;
    $('poolEquation').textContent = type.value === 'max' ?
      '2×2 구역마다 가장 큰 값 하나만 남겨요. (36개 → 9개)' :
      '2×2 구역마다 네 값의 평균을 구해요. (36개 → 9개)';
  }
  type.addEventListener('change', draw);
  position.addEventListener('input', draw);
  draw();
}

mountConvolution();
mountPooling();
