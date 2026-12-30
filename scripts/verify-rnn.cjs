const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser module without adding a package.json to the site.
const load = (source) => import('data:text/javascript,' + encodeURIComponent(source));
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 5e-4, `${message}: ${actual}`);

(async () => {
  const { hiddenStates, influence, nextState, sentences } = await load(read('src/learning/models/rnn-math.js'));
  const scores = (name) => sentences[name].map(([, score]) => score);
  const sum = (values) => values.reduce((total, value) => total + value, 0);

  const better = hiddenStates(scores('better'), .8);
  [0, -.7616, -.5437, .5117].forEach((expected, index) => near(better[index], expected, `worked example, step ${index + 1}`));
  assert.deepEqual([...scores('better')].sort(), [...scores('worse')].sort(), 'both sentences use the same scores');
  assert.equal(sum(scores('better')), 0);
  near(hiddenStates(scores('worse'), .8).at(-1), -.5117, 'reversed order changes the sign');

  // Without a recurrent weight only the current word matters.
  hiddenStates([1, -1, 0], 0).forEach((state, index) => assert.equal(state, Math.tanh([1, -1, 0][index])));
  assert.equal(nextState(0, 0, .8), 0);

  near(influence(.8, 10).at(-1), .1342, 'ten steps');
  near(influence(.8, 20).at(-1), .0144, 'twenty steps');
  assert.ok(influence(1, 20).every((value) => value === 1), 'weight 1 keeps the influence');
  assert.ok(influence(1.2, 20).at(-1) > 30, 'weight above 1 grows');

  // The formula must agree with a small change to the first state around zero.
  const change = 1e-5;
  const moved = Array.from({ length: 9 }).reduce((state) => nextState(0, state, .8), change);
  assert.ok(Math.abs(moved / change - influence(.8, 10).at(-1)) < 1e-6, 'influence matches a numerical derivative');

  const html = read('models.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/models/rnn.js').matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  for (const text of ['≈ −0.76', '≈ −0.54', '<strong>0.51</strong>', '<strong>13.4%</strong>', '<strong>1.44%</strong>']) {
    assert.ok(html.includes(text), 'worked example text: ' + text);
  }

  console.log('PASS: hidden states, word order, recurrent weight, influence over steps, numerical derivative, element IDs');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
