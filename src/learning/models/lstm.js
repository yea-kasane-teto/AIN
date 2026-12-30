import { fixed, percent, tone } from './format.js';
import { lstmStep, memory, remaining, rnnFactor } from './lstm-math.js';

const $ = (id) => document.getElementById(id);
const box = (label, value) =>
  `<span class="model-box" style="${tone(value, 1)}"><small>${label}</small><strong>${fixed(value)}</strong></span>`;
const gate = (label, value) =>
  `<span class="model-box lstm-gate" style="--open: ${value * 100}%"><small>${label}</small><strong>× ${value.toFixed(1)}</strong></span>`;
const grouped = (value) => value < -.005 ? `(${fixed(value)})` : fixed(value);

function mountGates() {
  const forget = $('lstmForget');
  const input = $('lstmInput');
  const output = $('lstmOutput');

  function draw() {
    const gates = { forget: Number(forget.value), input: Number(input.value), output: Number(output.value) };
    const { kept, added, next, hidden } = lstmStep(memory, gates);
    $('lstmFlow').innerHTML = [
      box('이전 기억', memory.previous) + gate('망각 게이트', gates.forget) + box('남긴 기억', kept),
      box('새 후보', memory.candidate) + gate('입력 게이트', gates.input) + box('더할 내용', added),
      box('새 기억', next) + gate('출력 게이트', gates.output) + box('은닉 상태', hidden),
    ].map((row) => `<li>${row}</li>`).join('');
    $('lstmForgetValue').textContent = gates.forget.toFixed(1);
    $('lstmInputValue').textContent = gates.input.toFixed(1);
    $('lstmOutputValue').textContent = gates.output.toFixed(1);
    $('lstmMemory').textContent = fixed(next);
    $('lstmHidden').textContent = fixed(hidden);
    $('lstmEquation').textContent =
      `새 기억 = 남긴 기억 ${fixed(kept)} + 더할 내용 ${grouped(added)} = ${fixed(next)}`;
  }
  [forget, input, output].forEach((control) => control.addEventListener('input', draw));
  draw();
}

function mountMemory() {
  const forget = $('keepForget');
  const length = $('keepLength');

  function draw() {
    const factor = Number(forget.value);
    const steps = Number(length.value);
    const values = remaining(factor, steps);
    const rnn = remaining(rnnFactor, steps);
    const line = rnn.map((value, index) => `${index + .5},${1 - value}`).join(' ');
    $('keepChart').innerHTML = values.map((value) => `<span style="--size: ${value}"></span>`).join('') +
      `<svg viewBox="0 0 ${steps} 1" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}"/></svg>`;
    $('keepChart').setAttribute('aria-label',
      `마지막 ${steps}번째 단계에 남은 비율. LSTM의 기억 ${percent(values.at(-1))}, RNN의 영향 ${percent(rnn.at(-1))}.`);
    $('keepForgetValue').textContent = factor.toFixed(2);
    $('keepLengthValue').textContent = `${steps}단계`;
    $('keepEnd').textContent = `${steps}번째 단계`;
    $('keepMemory').textContent = percent(values.at(-1));
    $('keepRnn').textContent = percent(rnn.at(-1));
  }
  forget.addEventListener('input', draw);
  length.addEventListener('input', draw);
  draw();
}

mountGates();
mountMemory();
