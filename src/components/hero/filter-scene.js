import { convolve, filters, relu, windowTerms } from '../../learning/models/cnn-math.js';
import { digitPicture, pictureSize } from './digits.js';
import { clamp, createStory, mix, number, part, stagger, writeEquation } from './motion.js';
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
const story = createStory({
  picture: 1.8, look: 2.6, work: 6.2, place: 2.8, scan: 5.6, all: 8, found: 6, rest: 1.4,
});
const short = (value) => value ? number(value, Number.isInteger(value) ? 0 : 1) : '0';

// How much each of the nine pixels matters to one cell of a map, from -1 to 1.
// Every filter holds the same weights in another order, so the products alone would make the lines
// of all filters equally vivid. What the filter found there decides how much its pixels matter.
export function pixelEffects(picture, filter, row, column, strongest) {
  const products = windowTerms(picture, filter, row, column).map(({ weight, pixel }) => weight * pixel);
  const response = Math.max(0, products.reduce((sum, product) => sum + product, 0)) / strongest;
  return products.map((product) => product / 2 * response);
}

// One filter is worked out by hand on nine cells, then slides over the whole picture;
// at the end every filter shows where it found its feature.
export function createFilterScene(stage) {
  const { context, color, random } = stage;
  const { night, light, gold, aqua, blue, coral } = color;
  const positive = createTones(blue);
  const negative = createTones(coral);
  let label = -1, effects, paces, picture, maps, time, strongest, first, worked, terms, total;
  let cell = 0, mapCell = 0, input = [0, 0], corners = [], tile = 0, tiles = [], result = [0, 0];

  const at = (name) => story.at(name, time);

  function reset() {
    label = (label + 1 + Math.floor(random() * (label < 0 ? 10 : 9))) % 10;
    // One decimal is enough for the eye, and makes the written numbers add up exactly.
    picture = digitPicture(label).map((line) => line.map((value) => Math.round(value * 10) / 10));
    maps = detectors.map(({ filter }) => relu(convolve(picture, filter)));
    strongest = Math.max(...maps.flat(2));
    // Work out the strongest response, so there is something to see.
    first = maps.findIndex((map) => map.flat().includes(strongest));
    const place = maps[first].flat().indexOf(strongest);
    worked = { row: Math.floor(place / mapSize), column: place % mapSize };
    terms = windowTerms(picture, detectors[first].filter, worked.row, worked.column);
    total = terms.reduce((sum, { weight, pixel }) => sum + weight * pixel, 0);
    effects = detectors.map(() => new Float32Array(9));
    const others = maps.filter((_, index) => index !== first);
    paces = { scan: createPace([maps[first]]), all: createPace(others) };
    time = 0;
  }

  // The window hurries over empty places and lingers where a filter responds.
  // Holds the share of the time that has passed when each place is done.
  function createPace(scanned) {
    const responses = scanned.map((map) => map.flat());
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
    // Picture part, filter, and products stand in a row below the start button.
    tile = portrait ? Math.min(height * .034, width * .064) : Math.min(height * .04, width * .023);
    const step = tile * 4.1;
    const left = width / 2 - (step * 2 + tile * 3 + tile * 2.6) / 2;
    const top = height * (portrait ? .79 : .8) - tile * 1.5;
    tiles = [0, 1, 2].map((index) => [left + index * step, top]);
    result = [left + step * 2 + tile * 4.4, top + tile * 1.5];
  }

  const filterCell = () => Math.max(4, 7 * stage.unit);
  const placeOf = (count) => ({ row: Math.floor(count / mapSize), column: count % mapSize });
  // How many places the window has finished, which is also how many cells of a map are filled.
  function passed(beat) {
    const next = paces[beat].findIndex((end) => end > at(beat));
    return next < 0 ? places : next;
  }
  const mapShown = (index) => index === first ? part(at('place'), .1, .4) : part(at('all'), 0, .1);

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

  // The window on the picture: it slides to the worked place, stays, then scans.
  // Lines run from its nine pixels to the cell they fill in each of the target maps.
  function currentWindow() {
    const beat = story.beat(time);
    if (beat === 'look' || beat === 'work' || beat === 'place') {
      const sliding = part(at('look'), .06, .5);
      return {
        row: worked.row * sliding, column: worked.column * sliding, alpha: part(at('look'), 0, .08),
        targets: beat === 'place' ? [first] : [], linked: part(at('place'), .12, .34),
      };
    }
    if (beat !== 'scan' && beat !== 'all') return null;
    const count = Math.min(places - 1, passed(beat));
    const targets = detectors.map((_, index) => index).filter((index) => (beat === 'scan') === (index === first));
    return { ...placeOf(count), alpha: 1, targets, linked: 1 - part(at('all'), .94, 1) };
  }

  // Every filter has its own effects, eased so that the colors swell and fade while it moves.
  function colorLinks(seconds) {
    const window = currentWindow();
    window?.targets.forEach((index) => {
      pixelEffects(picture, detectors[index].filter, window.row, window.column, strongest).forEach((effect, place) => {
        effects[index][place] += (effect - effects[index][place]) * Math.min(1, seconds * 14);
      });
    });
  }

  // The lines go around the title: above or below it, or past its sides on narrow screens.
  function drawLinks({ row, column, targets, linked }) {
    const { width, height, portrait, unit } = stage;
    targets.forEach((index) => {
      const target = [corners[index][0] + (column + .5) * mapCell, corners[index][1] + (row + .5) * mapCell];
      const way = portrait ? width * [.02, .07, .93, .98][index] : height * [.2, .05, .76, .83][index];
      effects[index].forEach((effect, place) => {
        // Lift middle values a little, so that a pixel with half the effect still shows its color.
        const amount = Math.min(1, Math.abs(effect)) ** .7;
        const start = [input[0] + (column + place % 3 + .5) * cell, input[1] + (row + Math.floor(place / 3) + .5) * cell];
        const lane = way + (place - 4) * (portrait ? width * .007 : height * .006);
        context.globalAlpha = (.26 + .72 * amount) * linked;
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
    maps.forEach((map, index) => {
      const shown = mapShown(index);
      if (!shown) return;
      const count = passed(index === first ? 'scan' : 'all');
      const presence = shown * (index === found.index ? 1 : 1 - found.amount * .7);
      const landed = index === first ? part(at('place'), .78, .86) : 0;
      drawCells(map, mapCell, corners[index], aqua, (value, row, column) => {
        const known = row * mapSize + column < count ? 1
          : landed && row === worked.row && column === worked.column ? landed : 0;
        return (.1 + .9 * value / strongest * known) * presence;
      });
      drawFilter(detectors[index], corners[index], presence);
    });
  }

  function drawTile([left, top], tint, strength, text, bright, shown) {
    context.globalAlpha = .9 * shown;
    context.fillStyle = night;
    context.fillRect(left, top, tile, tile);
    context.globalAlpha = (.1 + .9 * strength) * shown;
    context.fillStyle = tint;
    context.fillRect(left + tile * .04, top + tile * .04, tile * .92, tile * .92);
    if (!text) return;
    context.globalAlpha = shown;
    context.fillStyle = bright ? night : light;
    context.font = `600 ${tile * (text.length > 3 ? .37 : .42)}px ${stage.font}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, left + tile / 2, top + tile * .53);
  }

  // Nine cells times nine weights, one after another, then their sum.
  function drawWork() {
    const { unit, font, portrait } = stage;
    const flying = part(at('look'), .52, .96);
    const leaving = part(at('place'), 0, .3);
    const visible = 1 - leaving;
    if (!flying) return;
    const work = at('work');
    const filterShown = part(work, .02, .14);
    const spot = (index, [left, top], size) => [left + index % 3 * size, top + Math.floor(index / 3) * size];
    const current = work > .16 && work < .7 ? Math.min(8, Math.floor((work - .16) / .54 * 9)) : -1;

    if (visible) {
      terms.forEach(({ weight, pixel }, index) => {
        const home = spot(index, [input[0] + worked.column * cell, input[1] + worked.row * cell], cell);
        const target = spot(index, tiles[0], tile);
        const size = mix(cell, tile, flying);
        // The copy grows on its way from the picture.
        context.save();
        context.translate(mix(home[0], target[0], flying), mix(home[1], target[1], flying));
        context.scale(size / tile, size / tile);
        drawTile([0, 0], light, pixel, flying > .9 ? short(pixel) : '', pixel > .45, visible);
        context.restore();
        if (filterShown) {
          drawTile(spot(index, tiles[1], tile), gold, weight > 0 ? 1 : .14, short(weight), weight > 0, filterShown * visible);
        }
        const done = part(work, .16 + index * .06, .16 + index * .06 + .07);
        const product = weight * pixel;
        if (done) drawTile(spot(index, tiles[2], tile), !product ? light : product > 0 ? blue : coral, Math.abs(product) / 2, short(product), false, done * visible);
      });

      context.fillStyle = light;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const line = tiles[0][1] + tile * 1.5;
      const captions = [['그림', part(at('look'), .9, 1)], [`${detectors[first].name.split(' ')[0]} 필터`, filterShown], ['곱한 값', part(work, .16, .24)]];
      captions.forEach(([text, shown], index) => {
        context.font = `500 ${Math.max(12, 14 * unit)}px ${font}`;
        context.globalAlpha = .85 * shown * visible;
        context.fillText(text, tiles[index][0] + tile * 1.5, tiles[index][1] - 11 * (portrait ? 1 : unit));
        context.font = `500 ${tile * .7}px ${font}`;
        context.globalAlpha = shown * visible;
        if (index) context.fillText(index === 1 ? '×' : '=', tiles[index][0] - tile * .55, line);
      });
      if (current >= 0) {
        context.globalAlpha = 1;
        context.strokeStyle = gold;
        context.lineWidth = 2.2 * unit;
        tiles.slice(0, 2).forEach((corner) => context.strokeRect(...spot(current, corner, tile), tile, tile));
      }
    }

    // The sum moves to the one cell of the map that it fills.
    const moving = part(at('place'), .3, .82);
    const gone = part(at('place'), .82, .95);
    if (work < .72 || gone >= 1) return;
    const [left, top] = corners[first];
    const cellCenter = [left + (worked.column + .5) * mapCell, top + (worked.row + .5) * mapCell];
    writeEquation(context, [
      { text: moving ? '' : '합 ', tint: light }, { text: number(total, 1), tint: aqua },
    ], {
      x: mix(result[0], cellCenter[0], moving),
      y: mix(result[1], cellCenter[1], moving) + tile * .3 * (1 - moving),
      size: tile * mix(.86, .5, moving), room: tile * 4, font, visible: 1 - gone,
      progress: clamp((work - .72) / .14),
    });
  }

  function draw() {
    const { unit } = stage;
    const window = currentWindow();
    const found = finding();
    drawPicture(found);
    drawMaps(found);
    if (window) drawLinks(window);
    drawWork();
    if (!window) return;
    context.globalAlpha = window.alpha;
    context.strokeStyle = gold;
    context.lineWidth = 2.4 * unit;
    context.strokeRect(input[0] + window.column * cell, input[1] + window.row * cell, cell * 3, cell * 3);
    window.targets.forEach((index) => {
      const [left, top] = corners[index];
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
    return {
      picture: `숫자 ${label} 그림이에요`, look: '그림의 3×3칸을 살펴봐요', work: '같은 자리끼리 곱해 더해요',
      place: '특징 맵의 한 칸이 돼요', scan: '진한 선일수록 영향이 커요', all: '필터마다 중요한 칸이 달라요', rest: '필터마다 다른 특징을 찾아요',
    }[beat];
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
