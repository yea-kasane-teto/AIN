import { percent, signed, tone } from './format.js';
import { findColor, phrases, words, wordWeights } from './transformer-math.js';

const $ = (id) => document.getElementById(id);
const list = (vector) => vector.map(signed).join(', ');
const tint = { 빨간: 'is-red', 노란: 'is-yellow' };
const sum = (values) => values.reduce((total, value) => total + value, 0);

function mountPosition() {
  const phrase = $('positionPhrase');
  const places = $('positionPlaces');
  const noun = $('positionNoun');

  function draw() {
    const text = phrases[phrase.value];
    const added = places.value === 'add';
    const result = findColor(text, noun.value, added);
    const { focus, scores, weights, red, yellow } = result;
    const row = (label, cells) => `<tr><th scope="row">${label}</th>${cells.join('')}</tr>`;

    $('positionArcs').innerHTML = text.map((word, index) => {
      if (index === focus) return '';
      const height = 1 - Math.abs(index - focus) * .6;
      return `<path class="${tint[word] || ''}" style="stroke-width: ${1.5 + weights[index] * 14}px"
        d="M${index + .5} 1Q${(index + focus + 1) / 2} ${height} ${focus + .5} 1"/>`;
    }).join('');
    $('positionWords').innerHTML = '<td></td>' + text.map((word, index) =>
      `<th scope="col" class="${tint[word] || ''}"${index === focus ? ' aria-current="true"' : ''}><small>${index + 1}번째</small>${word}</th>`).join('');
    $('positionRows').innerHTML =
      row('단어', result.vectors.map((vector) => `<td>${list(vector)}</td>`)) +
      row('+ 위치', result.places.map((place) => `<td>${added ? list(place) : '—'}</td>`)) +
      row('점수', scores.map((score) => `<td>${signed(score)}</td>`)) +
      row('가중치', weights.map((weight) =>
        `<td class="attention-weight" style="--size: ${weight * 100}%">${percent(weight)}</td>`));

    const shares = [['빨강', red, 'is-red'], ['노랑', yellow, 'is-yellow'], ['색이 아닌 단어', 1 - red - yellow, '']];
    $('positionColors').innerHTML = shares.map(([label, share, name]) =>
      `<span class="${name}" style="flex-grow: ${share}">${share > .2 ? `${label} ${percent(share)}` : ''}</span>`).join('');
    $('positionColors').setAttribute('aria-label',
      `‘${noun.value}’가 참고한 색. 빨강 ${percent(red)}, 노랑 ${percent(yellow)}.`);
    $('positionRed').textContent = percent(red);
    $('positionYellow').textContent = percent(yellow);
    $('positionEquation').textContent = added ?
      `‘${noun.value}’의 Query (${list(result.query)})는 색이면서 ${focus}번째 자리에 있는 단어를 찾아요.` :
      `‘${noun.value}’의 Query (${list(result.query)})는 색만 찾아서 ‘빨간’과 ‘노란’의 점수가 같아요.`;
  }
  [phrase, places, noun].forEach((control) => control.addEventListener('change', draw));
  draw();
}

function mountMask() {
  const mask = $('maskMode');
  const step = $('maskStep');

  function draw() {
    const masked = mask.value === 'hide';
    const current = Number(step.value) - 1;
    const weights = wordWeights(masked);
    const read = sum(weights[current].slice(0, current + 1));
    const later = sum(weights[current].slice(current + 1));

    $('maskRows').innerHTML = weights.map((row, line) =>
      `<tr${line === current ? ' aria-current="true"' : ''}><th scope="row">${words[line]}</th>${row.map((weight, index) =>
        masked && index > line ? '<td class="is-hidden">가림</td>' :
          `<td class="attention-cell" style="${tone(weight, 1)}">${percent(weight)}</td>`).join('')}</tr>`).join('');
    $('maskStepValue').textContent = `${current + 1}번째`;
    $('maskLater').textContent = percent(later);
    $('maskRead').textContent = percent(read);
    $('maskEquation').textContent = current === words.length - 1 ?
      `‘${words[current]}’는 마지막 단어라서 뒤에 가릴 단어가 없어요.` : masked ?
        `‘${words[current]}’ 다음을 예측할 때 읽은 단어만 참고해요.` :
        `‘${words[current]}’ 다음을 예측하는데 아직 읽지 않은 단어를 ${percent(later)} 참고해요.`;
  }
  mask.addEventListener('change', draw);
  step.addEventListener('input', draw);
  draw();
}

mountPosition();
mountMask();
