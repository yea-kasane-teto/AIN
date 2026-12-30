import { attend, features, queries, sentenceWeights, words } from './attention-math.js';
import { fixed, percent, tone } from './format.js';
import { remaining, rnnFactor } from './lstm-math.js';

const $ = (id) => document.getElementById(id);
const sentenceLength = 20;
const vectorCells = (vector, format = String) => vector.map((value) =>
  `<td class="attention-cell" style="${tone(value, 2)}">${format(value)}</td>`).join('');

function mountWeights() {
  const question = $('attentionQuery');
  const scaling = $('attentionScale');

  function draw() {
    const [name, query] = queries[question.value];
    const keys = words.map(([, key]) => key);
    const scaled = scaling.value === 'root';
    const { scores, weights, result } = attend(query, keys, keys, scaled ? undefined : 1);
    const best = weights.indexOf(Math.max(...weights));
    const [word] = words[best];

    $('attentionRows').innerHTML =
      `<tr class="attention-query"><th scope="row"><small>Query</small>${name}</th>${vectorCells(query)}<td colspan="2"></td></tr>` +
      words.map(([text, key], index) => `<tr>
        <th scope="row"><small>Key</small>${text}</th>${vectorCells(key)}
        <td>${scores[index]}</td>
        <td class="attention-weight" style="--size: ${weights[index] * 100}%">${percent(weights[index])}</td>
      </tr>`).join('') +
      `<tr class="attention-result"><th scope="row">결과</th>${vectorCells(result, fixed)}<td colspan="2"></td></tr>`;
    $('attentionTop').textContent = word;
    $('attentionTopWeight').textContent = percent(weights[best]);
    $('attentionEquation').textContent =
      `‘${word}’의 점수는 ${scaled ? `${scores[best] * 2} ÷ √4 = ` : ''}${scores[best]}이고, Softmax를 거치면 ${percent(weights[best])}예요.`;
  }
  question.addEventListener('change', draw);
  scaling.addEventListener('change', draw);
  draw();
}

function mountDistance() {
  const position = $('distancePosition');
  const score = $('distanceScore');
  const rnn = remaining(rnnFactor, sentenceLength).reverse();
  const line = rnn.map((value, index) => `${index + .5},${1 - value}`).join(' ');

  function draw() {
    const place = Number(position.value);
    const weights = sentenceWeights(sentenceLength, place, Number(score.value));
    const weight = weights[place - 1];
    const other = weights[place % sentenceLength];
    $('distanceChart').innerHTML = weights.map((value, index) =>
      `<span${index === place - 1 ? ' class="is-target"' : ''} style="--size: ${value}"></span>`).join('') +
      `<svg viewBox="0 0 ${sentenceLength} 1" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}"/></svg>`;
    $('distanceChart').setAttribute('aria-label',
      `중요한 단어가 ${place}번째일 때 어텐션 가중치 ${percent(weight)}, RNN에 남은 영향 ${percent(rnn[place - 1])}.`);
    $('distancePositionValue').textContent = `${place}번째`;
    $('distanceScoreValue').textContent = score.value;
    $('distanceWeight').textContent = percent(weight);
    $('distanceOther').textContent = percent(other);
    $('distanceRnn').textContent = percent(rnn[place - 1]);
  }
  position.addEventListener('input', draw);
  score.addEventListener('input', draw);
  draw();
}

mountWeights();
mountDistance();
