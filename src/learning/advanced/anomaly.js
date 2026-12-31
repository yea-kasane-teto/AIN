import { percent } from '../models/format.js';
import { anomalyCounts, anomalyScore, describe, judge, machines, normalCounts, scoreStep } from './anomaly-math.js';

const $ = (id) => document.getElementById(id);
const short = (value) => String(Number(value.toFixed(2)));

function mountScore() {
  const records = $('scoreRecords');
  const input = $('scoreValue');
  const [low, high] = [43, 77];
  const place = (value) => `--x: ${(value - low) / (high - low) * 100}%`;
  const temperatures = Array.from({ length: 9 }, (_, index) => 44 + index * 4);

  function draw() {
    const values = machines[records.value];
    const value = Number(input.value);
    const normal = describe(values);
    const { center, deviation } = normal;
    const score = anomalyScore(value, normal);
    const distance = Math.abs(value - center);

    const height = {};
    const dots = values.map((record) => {
      height[record] = (height[record] ?? -1) + 1;
      return `<i style="${place(record)}; --y: ${height[record]}"${record === 76 && records.value === 'mixed' ? ' class="is-fault"' : ''}></i>`;
    }).join('');
    // Each band is one standard deviation wide, so the ruler stretches with the records.
    const bands = [];
    const edges = [`<span style="${place(center)}">0</span>`];
    for (let step = 0; step * deviation < high - low; step += 1) {
      for (const side of [-1, 1]) {
        const [from, to] = [step, step + 1].map((count) => center + side * count * deviation).sort((x, y) => x - y);
        const [start, end] = [Math.max(low, from), Math.min(high, to)];
        if (start >= end) continue;
        bands.push(`<i style="${place(start)}; --size: ${(end - start) / (high - low) * 100}%; --depth: ${Math.min(step, 4) * 15}%"></i>`);
        const edge = side < 0 ? from : to;
        if (edge > low && edge < high) edges.push(`<span style="${place(edge)}">${step + 1}</span>`);
      }
    }
    $('scoreLine').innerHTML = `
      <b>새 온도</b><div class="score-new"><strong style="${place(value)}">${value}도</strong></div>
      <b>평소 기록</b><div class="score-dots">${dots}${distance ? `<em class="score-gap" style="${place((value + center) / 2)}; --size: ${distance / (high - low) * 100}%"><span>${short(distance)}도</span></em>` : ''}</div>
      <b>온도</b><div class="score-ticks">${temperatures.map((tick) => `<span style="${place(tick)}">${tick}</span>`).join('')}</div>
      <b>점수</b><div class="score-ticks score-ruler">${bands.join('')}${edges.join('')}</div>
      <div class="score-guides"><i style="${place(center)}"></i><i class="is-new" style="${place(value)}"></i></div>`;
    $('scoreLine').setAttribute('aria-label',
      `평소 기록의 평균 ${short(center)}도, 표준편차 ${short(deviation)}도. 새 온도 ${value}도의 이상 점수 ${short(score)}.`);

    $('scoreValueOut').textContent = value + '도';
    $('scoreCenter').textContent = `평균 ${short(center)}도와의 차이`;
    $('scoreDistance').textContent = short(distance) + '도';
    $('scoreSpread').textContent = $('scoreDeviation').textContent = short(deviation) + '도';
    $('scoreAnswer').textContent = $('scoreResult').textContent = short(score);
    $('scoreEquation').textContent = records.value === 'mixed' ?
      `고장 기록 2개가 섞여 평균이 60도에서 ${short(center)}도로, 표준편차가 2도에서 ${short(deviation)}도로 바뀌었어요.` :
      distance ? `평소에는 평균에서 ${short(deviation)}도쯤 벗어나요. ${value}도는 그 ${short(score)}배만큼 떨어져 있어요.` :
        `${value}도는 평균과 같아서 이상 점수가 0이에요.`;
  }
  records.addEventListener('change', draw);
  input.addEventListener('input', draw);
  draw();
}

function mountThreshold() {
  const input = $('alertThreshold');
  const rows = 17;

  // Two marks share a row; normal records are at the bottom of each column.
  const marks = normalCounts.flatMap((normal, column) =>
    Array.from({ length: normal + anomalyCounts[column] }, (_, index) => {
      const x = column * 2 + index % 2 + .5;
      const y = rows - Math.floor(index / 2) - .5;
      return { column, isAnomaly: index >= normal, x, y };
    }));

  function draw() {
    const threshold = Number(input.value);
    const first = Math.round(threshold / scoreStep);
    const { passed, falseAlerts, missed, found, recall, precision, accuracy } = judge(threshold);

    $('alertChart').innerHTML =
      `<rect class="alert-zone" x="${first * 2}" y="0" width="${22 - first * 2}" height="${rows}"/>` +
      marks.map(({ column, isAnomaly, x, y }) => {
        const wrong = isAnomaly === column < first;
        return `<path class="${isAnomaly ? 'is-anomaly' : 'is-normal'}${wrong ? ' is-wrong' : ''}" d="${isAnomaly ?
          `M${x} ${y - .42}l.42 .42-.42 .42-.42-.42z` : `M${x - .36} ${y}a.36 .36 0 1 0 .72 0a.36 .36 0 1 0-.72 0z`}"/>`;
      }).join('') +
      `<path class="alert-line" d="M${first * 2} 0V${rows}"/>` +
      normalCounts.map((normal, column) => `<rect class="alert-column" x="${column * 2}" y="0" width="2" height="${rows}"><title>점수 ${
        column * scoreStep}~${(column + 1) * scoreStep}: 정상 ${normal}개, 이상 ${anomalyCounts[column]}개</title></rect>`).join('');
    $('alertChart').setAttribute('aria-label',
      `기준 ${threshold}. 경보 ${falseAlerts + found}개 중 실제 이상 ${found}개. 놓친 이상 ${missed}개.`);
    $('alertLabel').textContent = '기준 ' + threshold;
    $('alertLabel').style.setProperty('--x', first / 11 * 100 + '%');

    const cell = (id, count, label, wrong) => {
      $(id).innerHTML = `${count}개${label ? ` <small>${label}</small>` : ''}`;
      $(id).classList.toggle('is-wrong', Boolean(wrong && count));
    };
    cell('alertPassed', passed);
    cell('alertFalse', falseAlerts, '잘못 울림', true);
    cell('alertMissed', missed, '놓침', true);
    cell('alertFound', found, '찾음');

    $('alertThresholdOut').textContent = threshold;
    $('alertRecall').textContent = percent(recall);
    $('alertPrecision').textContent = precision === null ? '경보 없음' : percent(precision);
    $('alertAccuracy').textContent = percent(accuracy);
    const miss = missed ? `이상 ${missed}개를 놓쳤` : '이상을 모두 찾았';
    $('alertEquation').textContent = precision === null ?
      `경보가 한 번도 울리지 않아 이상 ${missed}개를 모두 놓쳤어요. 그래도 정확도는 ${percent(accuracy)}예요.` :
      `${miss}고, ${falseAlerts ? `정상 ${falseAlerts}개에 경보가 잘못 울렸어요.` : '잘못 울린 경보는 없어요.'}`;
  }
  input.addEventListener('input', draw);
  draw();
}

mountScore();
mountThreshold();
