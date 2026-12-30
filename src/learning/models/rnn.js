import { signed, tone } from './format.js';
import { hiddenStates, influence, sentences } from './rnn-math.js';

const $ = (id) => document.getElementById(id);
const fixed = (value) => signed((Math.abs(value) < .005 ? 0 : value).toFixed(2));
const percent = (value) => Number((value * 100).toPrecision(3))
  .toLocaleString('ko-KR', { maximumFractionDigits: 6 }) + '%';

function mountRecurrence() {
  const sentence = $('rnnSentence');
  const weight = $('rnnWeight');
  const step = $('rnnStep');

  function draw() {
    const words = sentences[sentence.value];
    const recurrent = Number(weight.value);
    const current = Number(step.value);
    const states = hiddenStates(words.map(([, score]) => score), recurrent);
    const state = states[current - 1];
    const previous = current > 1 ? states[current - 2] : 0;
    const [word, score] = words[current - 1];

    $('rnnSteps').innerHTML = words.map(([text, input], index) => {
      const read = index < current;
      return `<li class="${read ? '' : 'is-waiting'}"${index === current - 1 ? ' aria-current="step"' : ''}>
        <span class="rnn-state" style="${read ? tone(states[index], 1) : ''}"><small>은닉 h<sub>${index + 1}</sub></small><strong>${read ? fixed(states[index]) : '—'}</strong></span>
        <span class="rnn-input"><small>입력 x<sub>${index + 1}</sub></small><strong>${signed(input)}</strong></span>
        <span class="rnn-word">${text}</span>
      </li>`;
    }).join('');
    $('rnnWeightValue').textContent = recurrent.toFixed(1);
    $('rnnStepValue').textContent = `${current}번째`;
    $('rnnState').textContent = fixed(state);
    $('rnnSum').textContent = signed(words.slice(0, current).reduce((sum, [, value]) => sum + value, 0));
    $('rnnEquation').textContent =
      `‘${word}’까지 읽으면 tanh(${signed(score)} + ${recurrent.toFixed(1)} × ${previous < -.005 ? `(${fixed(previous)})` : fixed(previous)}) ≈ ${fixed(state)}`;
  }
  sentence.addEventListener('change', draw);
  weight.addEventListener('input', draw);
  step.addEventListener('input', draw);
  draw();
}

function mountDependency() {
  const weight = $('memoryWeight');
  const length = $('memoryLength');

  function draw() {
    const recurrent = Number(weight.value);
    const values = influence(recurrent, Number(length.value));
    const last = values.at(-1);
    const top = Math.max(...values);
    const chart = $('memoryChart');
    chart.style.setProperty('--reference', 1 / top);
    chart.innerHTML = values.map((value) => `<span style="--size: ${value / top}"></span>`).join('');
    chart.setAttribute('aria-label',
      `첫 은닉 상태가 각 단계에 주는 영향. 첫 단계 100%, 마지막 ${values.length}번째 단계 ${percent(last)}.`);
    $('memoryWeightValue').textContent = recurrent.toFixed(1);
    $('memoryLengthValue').textContent = `${values.length}단계`;
    $('memoryEnd').textContent = `${values.length}번째 단계 · ${percent(last)}`;
    $('memoryInfluence').textContent = percent(last);
    $('memoryEquation').textContent = `${recurrent.toFixed(1)} 곱하기를 ${values.length - 1}번 반복하면 처음 영향의 ${percent(last)}예요.`;
    $('memoryState').textContent = recurrent < 1 ? '점점 약해져요' : recurrent > 1 ? '점점 커져요' : '그대로 유지돼요';
  }
  weight.addEventListener('input', draw);
  length.addEventListener('input', draw);
  draw();
}

mountRecurrence();
mountDependency();
