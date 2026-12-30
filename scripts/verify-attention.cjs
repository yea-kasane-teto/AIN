const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser module without adding a package.json to the site.
const load = (source) => import('data:text/javascript,' + encodeURIComponent(source));
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 5e-4, `${message}: ${actual}`);
const sum = (values) => values.reduce((total, value) => total + value, 0);

(async () => {
  const { attend, features, queries, sentenceWeights, softmax, words } =
    await load(read('src/learning/models/attention-math.js'));
  const keys = words.map(([, key]) => key);
  const ask = (name, scale) => attend(queries[name][1], keys, keys, scale);

  const example = ask('what');
  assert.deepEqual(example.scores, [0, 2, 1, 0], 'dot products divided by the square root of 4');
  near(example.weights[1], .6103, 'weight of the object');
  near(example.weights[2], .2245, 'weight of the table');
  near(example.weights[0], .0826, 'a score of 0 still gets some weight');
  [.1652, 1.4451, .449, .1652].forEach((value, index) => near(example.result[index], value, 'result ' + features[index]));

  near(ask('where').weights[2], .7112, 'weight of the place');
  near(ask('what', 1).weights[1], .8533, 'weight without scaling');
  for (const [name, word] of [['who', '민지는'], ['what', '사과를'], ['where', '식탁에']]) {
    for (const scale of [2, 1]) {
      const { weights } = ask(name, scale);
      near(sum(weights), 1, 'weights add up to 1');
      assert.equal(words[weights.indexOf(Math.max(...weights))][0], word, 'most attended word: ' + name);
    }
    assert.ok(Math.max(...ask(name).weights) < Math.max(...ask(name, 1).weights), 'scaling spreads the weights');
  }

  // Shuffling the words only shuffles the weights, so the result stays the same.
  const shuffled = [2, 0, 3, 1].map((index) => keys[index]);
  const moved = attend(queries.what[1], shuffled, shuffled);
  moved.result.forEach((value, index) => near(value, example.result[index], 'order does not matter'));

  near(sentenceWeights(20, 1, 4)[0], .7418, '20 words, score 4');
  near(sentenceWeights(20, 1, 4)[1], .0136, 'any other word');
  near(sentenceWeights(40, 1, 4)[0], .5833, '40 words, score 4');
  near(sentenceWeights(20, 1, 4)[0], Math.exp(4) / (Math.exp(4) + 19), 'formula in the lesson');
  for (let position = 1; position <= 20; position += 1) {
    const weights = sentenceWeights(20, position, 4);
    assert.equal(weights.indexOf(Math.max(...weights)), position - 1, 'the bar moves with the word');
    near(weights[position - 1], .7418, 'the weight does not depend on the position');
  }
  assert.ok(sentenceWeights(20, 5, 0).every((value) => Math.abs(value - .05) < 1e-12), 'equal scores share equally');
  near(sum(softmax([1000, 0])), 1, 'large scores do not overflow');

  const html = read('models.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/models/attention.js').matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  assert.ok(html.includes(features.map((name) => `<th scope="col">${name}</th>`).join('')), 'table columns match the features');
  for (const text of ['≈ <strong>0.610</strong>', '≈ <strong>1.45</strong>', '<strong>74.2%</strong>', '<strong>1.44%</strong>', '약 58.3%', '8.26%']) {
    assert.ok(html.includes(text), 'worked example text: ' + text);
  }

  // The data files only import each other, so their registration can be checked as text.
  const curriculum = read('src/data/curriculum.js');
  for (const topic of ['attention-weights', 'self-attention']) {
    assert.ok(curriculum.includes(`topic('${topic}'`), 'registered topic: ' + topic);
    assert.ok(html.includes(`<section class="lesson-section" id="${topic}"`), 'topic section: ' + topic);
    assert.ok(read('src/learning/experiments.js').includes(`'models/${topic}'`), 'experiment: ' + topic);
  }

  console.log('PASS: scores, Softmax weights, result, scaling, word order, distance, element IDs, topics');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
