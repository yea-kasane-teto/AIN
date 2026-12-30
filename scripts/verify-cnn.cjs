const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser modules without adding a package.json to the site.
const load = (source) => import('data:text/javascript,' + encodeURIComponent(source));

(async () => {
  const { convolve, filters, pictures, pool, relu } = await load(read('src/learning/models/cnn-math.js'));
  const repeat = (row, count) => Array.from({ length: count }, () => row);
  const blank = repeat(Array(8).fill(0), 8);
  const filled = repeat(Array(8).fill(1), 8);

  const map = convolve(pictures.vertical(), filters.vertical);
  assert.deepEqual(map, repeat([0, -3, 6, -3, 0, 0], 6), 'vertical filter on a vertical line');
  assert.ok(convolve(pictures.vertical(), filters.horizontal).flat().every((value) => value === 0), 'other direction cancels out');
  for (const name of Object.keys(filters)) {
    assert.equal(Math.max(...convolve(pictures[name](), filters[name]).flat()), 6, name + ' picture matches its filter');
    assert.ok(convolve(blank, filters[name]).flat().every((value) => value === 0), name + ' filter on a blank picture');
    assert.ok(convolve(filled, filters[name]).flat().every((value) => value === 0), name + ' filter on a filled picture');
  }

  // An asymmetric example catches swapped rows/columns and a flipped filter.
  assert.deepEqual(convolve([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 0], [0, 2]]), [[11, 14], [20, 23]]);

  assert.deepEqual(pool([[6, 0], [6, 0]], 'max'), [[6]]);
  assert.deepEqual(pool([[6, 0], [6, 0]], 'average'), [[3]]);
  const numbers = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]];
  assert.deepEqual(pool(numbers, 'max'), [[6, 8], [14, 16]]);
  assert.deepEqual(pool(numbers, 'average'), [[3.5, 5.5], [11.5, 13.5]]);
  const pooledLine = (column) => pool(relu(convolve(pictures.vertical(column - 1), filters.vertical)), 'max');
  assert.deepEqual(pooledLine(4), repeat([0, 6, 0], 3));
  assert.deepEqual(pooledLine(5), pooledLine(4), 'a move inside one pooling area changes nothing');
  assert.deepEqual(pooledLine(6), repeat([0, 0, 6], 3), 'crossing the boundary moves the result');

  const html = read('models.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/models/cnn.js').matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  const sections = [...html.matchAll(/<section class="lesson-section" id="([^"]+)"/g)].map((match) => match[1]);
  const { lessons } = await load(read('src/data/curriculum.js')
    .replace(/^import .*$/gm, '')
    .replace(/^/, 'const assignments = {}; const summaries = {};\n'));
  const topics = lessons.filter((lesson) => lesson.areaId === 'models').flatMap((lesson) => lesson.topics.map((topic) => topic.id));
  assert.deepEqual(topics, sections, 'registered topics must match the sections');

  console.log('PASS: convolution, filter responses, max/average pooling, shift example, element IDs, registered topics');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
