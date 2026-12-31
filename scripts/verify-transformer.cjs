const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser modules without adding a package.json to the site.
const dataUrl = (source) => 'data:text/javascript,' + encodeURIComponent(source);
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 5e-4, `${message}: ${actual}`);
const sum = (values) => values.reduce((total, value) => total + value, 0);

(async () => {
  const attention = dataUrl(read('src/learning/models/attention-math.js'));
  const { findColor, phrases, words, wordScores, wordWeights } = await import(dataUrl(
    read('src/learning/models/transformer-math.js').replace("'./attention-math.js'", JSON.stringify(attention))));

  const example = findColor(phrases.redApple, '사과와', true);
  assert.deepEqual(example.query, [2, 0, 2, 0], 'query for a color in the first place');
  assert.deepEqual(example.scores, [4, 0, 0, 0], 'only the word right before matches both');
  near(example.red, .9479, 'red with places');
  near(example.yellow, .0174, 'yellow with places');

  const colors = ({ red, yellow }) => [red, yellow];
  for (const noun of ['사과와', '배']) {
    // Each noun must find the color right before it, in both phrases.
    for (const phrase of Object.values(phrases)) {
      const { focus, weights } = findColor(phrase, noun, true);
      assert.equal(weights.indexOf(Math.max(...weights)), focus - 1, 'the word right before: ' + noun);
      near(sum(weights), 1, 'weights add up to 1');
    }
    // Without places the two phrases are the same set of words.
    const [first, second] = Object.values(phrases).map((phrase) => findColor(phrase, noun, false));
    assert.deepEqual(colors(first), colors(second), 'order cannot change the result without places');
    near(first.red, .4403, 'red without places');
    assert.equal(first.red, first.yellow, 'both colors look the same without places');
  }
  assert.deepEqual([...phrases.redApple].sort(), [...phrases.yellowApple].sort(), 'both phrases use the same words');

  const open = wordWeights(false);
  const masked = wordWeights(true);
  near(open[2][3], .6103, 'the answer before masking');
  near(masked[2][2], .5761, 'the current word after masking');
  near(sum(open[2].slice(0, 3)), .3897, 'words already read before masking');
  near(sum(open[0].slice(1)), .7755, 'later words seen by the first word');
  assert.deepEqual(masked[0], [1, 0, 0, 0], 'the first word can only read itself');
  assert.deepEqual(masked.at(-1), open.at(-1), 'the last word has nothing to hide');
  masked.forEach((row, current) => {
    near(sum(row), 1, 'masked weights add up to 1');
    assert.ok(row.slice(current + 1).every((weight) => weight === 0), 'later words get 0');
    near(row[0] / row[current], open[current][0] / open[current][current], 'ratios between visible words stay');
  });
  assert.ok(wordScores.length === words.length && wordScores.every((row) => row.length === words.length), 'score table size');

  const html = read('models.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/models/transformer.js').matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  assert.ok(html.includes(words.map((word) => `<th scope="col">${word}</th>`).join('')), 'mask table columns');
  for (const [key, phrase] of Object.entries(phrases)) {
    assert.match(html, new RegExp(`<option value="${key}"[^>]*>${phrase.join(' ')}</option>`), 'phrase option: ' + key);
  }
  for (const text of ['≈ <strong>0.948</strong>', '<strong>44%</strong>', '≈ <strong>0.610</strong>', '≈ <strong>0.576</strong>']) {
    assert.ok(html.includes(text), 'worked example text: ' + text);
  }

  const curriculum = read('src/data/curriculum.js');
  const assignments = read('src/data/assignments.js');
  for (const topic of ['position-info', 'causal-mask']) {
    assert.ok(curriculum.includes(`topic('${topic}'`), 'registered topic: ' + topic);
    assert.ok(html.includes(`<section class="lesson-section" id="${topic}"`), 'topic section: ' + topic);
    assert.ok(read('src/learning/experiments.js').includes(`'models/${topic}'`), 'experiment: ' + topic);
    assert.ok(assignments.includes(`['models-05', '${topic}'`), 'assignment link: ' + topic);
  }

  console.log('PASS: places, word order, mask, renormalized weights, element IDs, topics, assignment');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
