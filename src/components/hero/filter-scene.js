import { convolve, filters, relu } from '../../learning/models/cnn-math.js';
import { digitPicture, pictureSize } from './digits.js';

const detectors = [
  { name: '세로', filter: filters.vertical },
  { name: '가로', filter: filters.horizontal },
  { name: '대각선 ↘', filter: filters.diagonal },
  { name: '대각선 ↙', filter: [...filters.diagonal].reverse() },
];
const mapSize = pictureSize - 2;
const places = mapSize ** 2;
const appearing = .6;
const scanning = 7.2;
const holding = 2;

// Four filters read one picture together; each fills its own feature map.
export function createFilterScene(stage) {
  const { context, color, random } = stage;
  let label = -1, picture, maps, time, strongest;
  let cell = 0, mapCell = 0, input = [0, 0], corners = [];

  function reset() {
    label = (label + 1 + Math.floor(random() * (label < 0 ? 10 : 9))) % 10;
    picture = digitPicture(label);
    maps = detectors.map(({ filter }) => relu(convolve(picture, filter)));
    strongest = Math.max(...maps.flat(2));
    time = 0;
  }

  function resize() {
    const { width, height, portrait, unit } = stage;
    const heading = 34 * unit;
    if (portrait) {
      cell = Math.min(height * .0125, width * .034);
      input = [width / 2 - cell * pictureSize / 2, height * .165 - cell * pictureSize / 2];
      const gap = width * .03;
      mapCell = Math.min((width * .88 - gap * 3) / 4 / mapSize, height * .0095);
      const size = mapCell * mapSize;
      const left = (width - size * 4 - gap * 3) / 2;
      corners = detectors.map((_, index) => [left + index * (size + gap), height * .755]);
    } else {
      cell = Math.min(width * .0145, height * .036);
      input = [width * .17 - cell * pictureSize / 2, height * .48 - cell * pictureSize / 2];
      const gap = width * .018;
      mapCell = Math.min((width * .27 - gap) / 2 / mapSize, (height * .74 - heading * 2 - gap) / 2 / mapSize);
      const size = mapCell * mapSize;
      const left = width * .83 - size - gap / 2;
      const top = height * .48 - size - gap / 2;
      corners = detectors.map((_, index) => [
        left + index % 2 * (size + gap),
        top + Math.floor(index / 2) * (size + gap + heading) + heading / 2,
      ]);
    }
  }

  const filterCell = () => Math.max(4, 7 * stage.unit);
  const filled = () => Math.max(0, Math.min(places, Math.floor((time - appearing) / scanning * places)));

  function drawCells(values, size, [left, top], tint, visible) {
    values.forEach((line, row) => line.forEach((value, column) => {
      context.globalAlpha = .1 + .9 * value * visible(row, column);
      context.fillStyle = tint;
      context.fillRect(left + column * size + size * .06, top + row * size + size * .06, size * .88, size * .88);
    }));
  }

  function drawFilter({ name, filter }, [left, top]) {
    const { unit, portrait, font } = stage;
    const size = filterCell();
    const y = top - size * 3 - 9 * unit;
    filter.forEach((line, row) => line.forEach((weight, column) => {
      context.globalAlpha = weight > 0 ? 1 : .22;
      context.fillStyle = color.gold;
      context.fillRect(left + column * size, y + row * size, size * .86, size * .86);
    }));
    context.globalAlpha = .85;
    context.fillStyle = color.light;
    context.font = `500 ${Math.max(12, 15 * unit)}px ${font}`;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    // Narrow maps have no room for the direction arrow next to its filter picture.
    context.fillText(portrait ? name.split(' ')[0] : name, left + size * 3 + 7 * unit, y + size * 1.5);
  }

  function draw() {
    const { unit } = stage;
    const count = filled();
    const active = time >= appearing && count < places;
    const row = Math.floor(count / mapSize);
    const column = count % mapSize;
    const from = [input[0] + column * cell, input[1] + row * cell];

    if (active) {
      corners.forEach(([left, top]) => {
        const target = [left + column * mapCell, top + row * mapCell];
        context.strokeStyle = color.gold;
        context.lineWidth = 1.1 * unit;
        context.globalAlpha = .5;
        context.beginPath();
        [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([x, y]) => {
          context.moveTo(from[0] + x * cell * 3, from[1] + y * cell * 3);
          context.lineTo(target[0] + x * mapCell, target[1] + y * mapCell);
        });
        context.stroke();
      });
    }
    stage.clearTitle();

    // Cover the lines behind the pictures before drawing their cells.
    context.globalAlpha = .85;
    context.fillStyle = color.night;
    context.fillRect(...input, cell * pictureSize, cell * pictureSize);
    corners.forEach(([left, top]) => {
      const heading = filterCell() * 3 + 12 * unit;
      context.fillRect(left, top - heading, mapCell * mapSize, mapCell * mapSize + heading);
    });

    const appear = Math.min(1, time / appearing);
    drawCells(picture, cell, input, color.light, () => appear);
    maps.forEach((map, index) => {
      const values = map.map((line) => line.map((value) => value / strongest));
      drawCells(values, mapCell, corners[index], color.aqua, (y, x) => Number(y * mapSize + x < count));
      drawFilter(detectors[index], corners[index]);
    });
    if (!active) return;

    context.globalAlpha = 1;
    context.strokeStyle = color.gold;
    context.lineWidth = 2.4 * unit;
    context.strokeRect(...from, cell * 3, cell * 3);
    corners.forEach(([left, top]) => {
      context.strokeRect(left + column * mapCell, top + row * mapCell, mapCell, mapCell);
    });
  }

  return {
    title: '이미지의 특징을 찾는 CNN',
    status: () => `숫자 ${label} · 특징 맵 ${Math.floor(filled() / places * 100)}% 완성`,
    reset,
    resize,
    still() {
      reset();
      time = appearing + scanning * .62;
    },
    advance(seconds) {
      time += seconds;
      if (time < appearing + scanning + holding) return false;
      reset();
      return true;
    },
    draw,
  };
}
