const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
// Data URLs load the browser modules without adding a package.json to the site.
const dataUrl = (source) => 'data:text/javascript,' + encodeURIComponent(source);
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 5e-4, `${message}: ${actual}`);
const sum = (values) => values.reduce((total, value) => total + value, 0);

(async () => {
  const { machines, describe, anomalyScore, normalCounts, anomalyCounts, judge, scoreStep } =
    await import(dataUrl(read('src/learning/advanced/anomaly-math.js')));

  const [steady, swinging, mixed] = ['steady', 'swinging', 'mixed'].map((name) => describe(machines[name]));
  assert.deepEqual(steady, { center: 60, deviation: 2 }, 'machine A');
  assert.deepEqual(swinging, { center: 60, deviation: 4 }, 'machine B');
  assert.equal(machines.mixed.length - machines.steady.length, 2, 'two faulty records');
  assert.deepEqual([Math.min(...machines.steady), Math.max(...machines.steady)], [56, 64], 'range of machine A');
  assert.equal(Math.max(...machines.swinging), 68, 'machine B has reached 68 before');
  assert.equal(anomalyScore(68, steady), 4, '68 degrees on machine A');
  assert.equal(anomalyScore(52, steady), 4, 'the direction does not matter');
  assert.equal(anomalyScore(68, swinging), 2, '68 degrees on machine B');
  assert.equal(anomalyScore(60, steady), 0, 'the mean itself');
  near(mixed.deviation, 4.9793, 'deviation with faulty records');
  near(anomalyScore(68, mixed), 1.3146, '68 degrees with faulty records');

  assert.equal(sum(normalCounts), 90, 'normal records');
  assert.equal(sum(anomalyCounts), 10, 'anomalies');
  assert.equal(normalCounts.length, anomalyCounts.length, 'score ranges');

  const three = judge(3);
  const two = judge(2);
  assert.deepEqual([three.recall, three.precision, three.accuracy], [.6, 1, .96], 'threshold 3');
  assert.deepEqual([two.found, two.falseAlerts, two.passed], [9, 4, 86], 'threshold 2');
  assert.deepEqual([two.recall, two.accuracy], [.9, .95], 'threshold 2 rates');
  near(two.precision, 9 / 13, 'threshold 2 precision');
  const silent = judge(5.5);
  assert.deepEqual([silent.alerts, silent.recall, silent.precision, silent.accuracy], [0, 0, null, .9], 'no alerts at all');

  const thresholds = Array.from({ length: 11 }, (_, index) => (index + 1) * scoreStep);
  thresholds.forEach((threshold, index) => {
    const result = judge(threshold);
    assert.equal(result.passed + result.falseAlerts + result.missed + result.found, 100, 'every record is judged once');
    if (!index) return;
    const lower = judge(thresholds[index - 1]);
    assert.ok(result.missed >= lower.missed && result.falseAlerts <= lower.falseAlerts, 'one mistake is traded for the other');
  });
  const best = (rate) => thresholds.reduce((a, b) => rate(judge(b)) < rate(judge(a)) ? b : a);
  const cost = (price) => ({ missed, falseAlerts }) => missed * price + falseAlerts;
  assert.equal(best(cost(1)), 2.5, 'best threshold when both mistakes cost the same');
  assert.equal(best(cost(10)), 1.5, 'best threshold when a missed anomaly costs ten times more');
  assert.equal(best(({ accuracy }) => -accuracy), 2.5, 'most accurate threshold');
  assert.deepEqual([1, 1.5, 2, 2.5, 3].map((threshold) => cost(10)(judge(threshold))), [29, 12, 14, 21, 40], 'costs in the assignment');
  assert.equal(judge(2.5).accuracy, .97, 'accuracy in the assignment');

  const html = read('advanced.html');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, 'HTML IDs must be unique');
  for (const [, id] of read('src/learning/advanced/anomaly.js').matchAll(/(?:\$|cell)\('([^']+)'/g)) {
    assert.ok(ids.includes(id), 'missing element: ' + id);
  }
  for (const name of Object.keys(machines)) assert.ok(html.includes(`<option value="${name}"`), 'records option: ' + name);
  for (const text of ['8 ÷ 2 = <strong>4</strong>', '8 ÷ 4 = <strong>2</strong>', '<strong>1.31</strong>',
    '9 ÷ 10 = <strong>90%</strong>', '≈ <strong>69.2%</strong>', '÷ 100 = <strong>95%</strong>', '기준 2.5의 손해가 2 + 1 = 3']) {
    assert.ok(html.includes(text), 'worked example text: ' + text);
  }

  const curriculum = read('src/data/curriculum.js');
  const assignments = read('src/data/assignments.js');
  assert.ok(curriculum.includes("id: 'advanced', title: '심화 학습', file: 'advanced.html'"), 'area page');
  assert.ok(assignments.includes('29, 12, 14, 21, 40'), 'assignment answers');
  for (const topic of ['anomaly-score', 'alert-threshold']) {
    assert.ok(curriculum.includes(`topic('${topic}'`), 'registered topic: ' + topic);
    assert.ok(html.includes(`<section class="lesson-section" id="${topic}"`), 'topic section: ' + topic);
    assert.ok(read('src/learning/experiments.js').includes(`'advanced/${topic}'`), 'experiment: ' + topic);
    assert.ok(assignments.includes(`['advanced-04', '${topic}'`), 'assignment link: ' + topic);
  }

  console.log('PASS: anomaly score, mixed records, thresholds, costs, element IDs, topics, assignment');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
