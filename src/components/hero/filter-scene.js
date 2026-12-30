import { convolve, filters, relu, windowTerms } from '../../learning/models/cnn-math.js';
import { digitPicture, pictureSize } from './digits.js';
import { clamp, createStory, part, stagger } from './motion.js';
import { createTones } from './tones.js';

const detectors = [
  { name: '세로', line: '세로선', filter: filters.vertical },
  { name: '가로', line: '가로선', filter: filters.horizontal },
  { name: '대각선 ↘', line: '↘ 대각선', filter: filters.diagonal },
  { name: '대각선 ↙', line: '↙ 대각선', filter: [...filters.diagonal].reverse() },
];
const mapSize = pictureSize - 2;
const places = mapSize ** 2;
// Seconds spent on every step of the story.
const story = createStory({ picture: 1.6, scan: 13.2, found: 7.6, rest: 1.6 });

// How much each of the nine pixels matters to one cell of a map, from -1 to 1.
// Every filter holds the same weights in another order, so the products alone would make the lines
// of all filters equally vivid. What the filter found there decides how much its pixels matter.
export function pixelEffects(picture, filter, row, column, strongest) {
  const products = windowTerms(picture, filter, row, column).map(({ weight, pixel }) => weight * pixel);
  const response = Math.max(0, products.reduce((sum, product) => sum + product, 0)) / strongest;
  return products.map((product) => product / 2 * response);
}

// Four filters slide over one picture together and fill their own maps;
// at the end every filter shows where it found its feature.
export function createFilterScene(stage) {
  const { context, color, random } = stage;
  const { light, gold, aqua, blue, coral } = color;
  const positive = createTones(blue);
  const negative = createTones(coral);
  let label = -1, effects, pace, picture, maps, time, strongest;
  let cell = 0, mapCell = 0, input = [0, 0], corners = [];

  const at = (name) => story.at(name, time);

  function reset() {
    label = (label + 1 + Math.floor(random() * (label < 0 ? 10 : 9))) % 10;
    picture = digitPicture(label);
    maps = detectors.map(({ filter }) => relu(convolve(picture, filter)));
    strongest = Math.max(...maps.flat(2));
    effects = detectors.map(() => new Float32Array(9));
    pace = createPace();
    time = 0;
  }

  // The window hurries over empty places and lingers where any filter responds.
  // Holds the share of the time that has passed when each place is done.
  function createPace() {
    const responses = maps.map((map) => map.flat());
    let sum = 0;
    const ends = Array.from({ length: places }, (_, place) => {
      sum += 1 + 8 * Math.max(...responses.map((values) => values[place])) / strongest;
      return sum;
    });
    return ends.map((end) => end / sum);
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
  // How many places the window has finished, which is also how many cells of every map are filled.
  function passed() {
    const next = pace.findIndex((end) => end > at('scan'));
    return next < 0 ? places : next;
  }

  // While one filter shows what it found, the others step back.
  function finding() {
    if (!at('found') || at('found') >= 1) return { index: -1, amount: 0 };
    const turn = at('found') * detectors.length;
    const index = Math.min(detectors.length - 1, Math.floor(turn));
    return { index, amount: part(turn - index, 0, .22) * (1 - part(turn - index, .82, 1)) };
  }

  function drawCells(values, size, [left, top], tint, alpha) {
    context.fillStyle = tint;
    values.forEach((line, row) => line.forEach((value, column) => {
      const strength = alpha(value, row, column);
      if (strength <= 0) return;
      context.globalAlpha = strength;
      context.fillRect(left + column * size + size * .06, top + row * size + size * .06, size * .88, size * .88);
    }));
  }

  function drawFilter({ name, filter }, [left, top], shown) {
    const { unit, portrait, font } = stage;
    const size = filterCell();
    const y = top - size * 3 - 9 * unit;
    context.fillStyle = gold;
    filter.forEach((line, row) => line.forEach((weight, column) => {
      context.globalAlpha = (weight > 0 ? 1 : .22) * shown;
      context.fillRect(left + column * size, y + row * size, size * .86, size * .86);
    }));
    context.globalAlpha = .85 * shown;
    context.fillStyle = light;
    context.font = `500 ${Math.max(12, 15 * unit)}px ${font}`;
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    // Narrow maps have no room for the direction arrow next to its filter picture.
    context.fillText(portrait ? name.split(' ')[0] : name, left + size * 3 + 7 * unit, y + size * 1.5);
  }

  // The nine pixels all filters look at now; lines run from them to one cell of every map.
  function currentWindow() {
    if (story.beat(time) !== 'scan') return null;
    const count = Math.min(places - 1, passed());
    return {
      row: Math.floor(count / mapSize), column: count % mapSize,
      shown: part(at('scan'), 0, .03) * (1 - part(at('scan'), .97, 1)),
    };
  }

  // Every filter has its own effects, eased so that the colors swell and fade while it moves.
  function colorLinks(seconds) {
    const window = currentWindow();
    if (!window) return;
    detectors.forEach(({ filter }, index) => {
      pixelEffects(picture, filter, window.row, window.column, strongest).forEach((effect, place) => {
        effects[index][place] += (effect - effects[index][place]) * Math.min(1, seconds * 14);
      });
    });
  }

  // The lines go around the title: above or below it, or past its sides on narrow screens.
  function drawLinks({ row, column, shown }) {
    const { width, height, portrait, unit } = stage;
    corners.forEach(([left, top], index) => {
      const target = [left + (column + .5) * mapCell, top + (row + .5) * mapCell];
      const way = portrait ? width * [.02, .07, .93, .98][index] : height * [.2, .05, .76, .83][index];
      effects[index].forEach((effect, place) => {
        // Lift middle values a little, so that a pixel with half the effect still shows its color.
        const amount = Math.min(1, Math.abs(effect)) ** .7;
        const start = [input[0] + (column + place % 3 + .5) * cell, input[1] + (row + Math.floor(place / 3) + .5) * cell];
        const lane = way + (place - 4) * (portrait ? width * .007 : height * .006);
        context.globalAlpha = (.26 + .72 * amount) * shown;
        context.strokeStyle = (effect > 0 ? positive : negative)(amount);
        context.lineWidth = (.9 + 1.5 * amount) * unit;
        context.beginPath();
        context.moveTo(...start);
        if (portrait) context.bezierCurveTo(lane, height * .3, lane, height * .62, ...target);
        else context.bezierCurveTo(width * .34, lane, index % 2 ? target[0] : width * .62, lane, ...target);
        context.stroke();
      });
    });
  }

  function drawPicture(found) {
    const appearing = clamp(at('picture') / .85);
    drawCells(picture, cell, input, light, (value, row, column) =>
      (.1 + .9 * value * (1 - found.amount * .72)) * stagger(appearing, row + column, pictureSize * 2 - 1, .35));
    if (!found.amount) return;
    // A response belongs to the middle of the nine cells the filter looked at.
    drawCells(maps[found.index], cell, [input[0] + cell, input[1] + cell], aqua, (value) => value / strongest * found.amount);
  }

  function drawMaps(found) {
    const shown = part(at('picture'), .3, .9);
    const count = passed();
    maps.forEach((map, index) => {
      const presence = shown * (index === found.index ? 1 : 1 - found.amount * .7);
      drawCells(map, mapCell, corners[index], aqua, (value, row, column) =>
        (.1 + .9 * value / strongest * Number(row * mapSize + column < count)) * presence);
      drawFilter(detectors[index], corners[index], presence);
    });
  }

  function draw() {
    const { unit } = stage;
    const window = currentWindow();
    const found = finding();
    drawPicture(found);
    drawMaps(found);
    if (!window) return;
    drawLinks(window);
    context.globalAlpha = window.shown;
    context.strokeStyle = gold;
    context.lineWidth = 2.4 * unit;
    context.strokeRect(input[0] + window.column * cell, input[1] + window.row * cell, cell * 3, cell * 3);
    corners.forEach(([left, top]) => {
      context.strokeRect(left + window.column * mapCell, top + window.row * mapCell, mapCell, mapCell);
    });
  }

  function status() {
    const beat = story.beat(time);
    if (beat === 'found') {
      const { index } = finding();
      const { line } = detectors[Math.max(0, index)];
      const response = Math.max(...maps[Math.max(0, index)].flat()) / strongest;
      return response < .35 ? `${line}은 거의 없어요` : `${line}을 찾은 곳이에요`;
    }
    if (beat === 'scan') return at('scan') < .5 ? '진한 선일수록 영향이 커요' : '필터마다 중요한 칸이 달라요';
    return beat === 'picture' ? `숫자 ${label} 그림이에요` : '필터마다 다른 특징을 찾아요';
  }

  return {
    title: '이미지의 특징을 찾는 CNN',
    status,
    reset,
    resize,
    // Returns true when the story is finished and the scene may change.
    advance(seconds) {
      time += seconds;
      colorLinks(seconds);
      return time >= story.end;
    },
    draw,
  };
}
