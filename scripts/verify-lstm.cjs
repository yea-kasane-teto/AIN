const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser module without adding a package.json to the site.
const load = (source) => import('data:text/javascript,' + encodeURIComponent(source));
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 5e-4, `${message}: ${actual}`);

(async () => {
  const { lstmStep, memory, remaining, rnnFactor } = await load(read('src/learning/models/lstm-math.js'));
  const step = (forget, input, output) => lstmStep(memory, { forget, input, output });

  const example = step(.9, .5, .7);
  near(example.kept, .72, 'kept memory');
  near(example.added, -.3, 'added content');
  near(example.next, .42, 'new memory');
  near(example.hidden, .2778, 'hidden state');

  near(step(0, .5, .7).next, -.3, 'a closed forget gate leaves only new content');
  assert.equal(step(1, 0, .7).next, memory.previous, 'memory passes through unchanged');
  assert.equal(step(.9, .5, 0).hidden, 0, 'a closed output gate hides the memory');
  assert.equal(step(.9, .5, 0).next, step(.9, .5, 1).next, 'the output gate does not change the memory');

  near(remaining(.9, 20).at(-1), .1351, 'forget gate 0.90');
  near(remaining(.99, 20).at(-1), .8262, 'forget gate 0.99');
  near(remaining(rnnFactor, 20).at(-1), .0144, 'RNN reference');
  assert.ok(remaining(1, 40).every((value) => value === 1), 'forget gate 1 keeps everything');

  // Repeating the step without new input must agree with the closed form.
  let state = 1;
  for (let count = 1; count < 20; count += 1) {
    state = lstmStep({ previous: state, candidate: -.6 }, { forget: .99, input: 0, output: 1 }).next;
  }
  assert.ok(Math.abs(state - remaining(.99, 20).at(-1)) < 1e-12, 'repeated steps match the formula');

  const html = read('models.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/models/lstm.js').matchAll(/\$\('([^']+)'\)/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  for (const text of ['<strong>0.42</strong>', '≈ <strong>0.28</strong>', '<strong>13.5%</strong>', '<strong>82.6%</strong>']) {
    assert.ok(html.includes(text), 'worked example text: ' + text);
  }

  console.log('PASS: gates, new memory, hidden state, memory over steps, RNN reference, element IDs');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
