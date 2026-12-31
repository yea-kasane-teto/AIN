import { updateWeight } from './weight-update.js';

const example = { x: 2, target: 6, weight: 1 };

export function mountHomeExperiment(root, lessonHref) {
  root.innerHTML = `
    <header class="mini-lab-heading">
      <h2 id="home-lab-title">AI 개념을 직접 조작해 보세요</h2>
      <button class="lab-reset" type="button">초기화</button>
    </header>
    <figure class="mini-plot">
      <canvas aria-hidden="true"></canvas>
      <figcaption><span class="legend-before">학습 전</span><span class="legend-after">학습 후</span><span class="legend-target">정답 (${example.x}, ${example.target})</span></figcaption>
    </figure>
    <div class="mini-controls">
      <div class="mini-rate"><label for="home-rate">학습률</label><output for="home-rate"></output></div>
      <input id="home-rate" type="range" min="0.01" max="0.40" step="0.01" value="0.05">
      <dl class="mini-readouts" aria-live="polite" aria-atomic="true">
        <div><dt>예측값</dt><dd data-prediction></dd></div>
        <div><dt>손실</dt><dd data-loss></dd></div>
      </dl>
    </div>
    <div class="lab-footer">
      <p data-finding></p>
      <a class="lab-link" href="${lessonHref}">전체 실험 열기</a>
    </div>`;

  const slider = root.querySelector('input');
  const rateValue = root.querySelector('output');
  const predictionValue = root.querySelector('[data-prediction]');
  const lossValue = root.querySelector('[data-loss]');
  const finding = root.querySelector('[data-finding]');
  const canvas = root.querySelector('canvas');
  let result;
  let frame;
  function scheduleDraw() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      drawPrediction(canvas, result.updatedWeight);
    });
  }

  function refresh() {
    const rate = Number(slider.value);
    result = updateWeight({ ...example, rate });
    rateValue.value = rate.toFixed(2);
    showChange(predictionValue, result.prediction, result.updatedPrediction);
    showChange(lossValue, result.loss, result.updatedLoss);
    const change = result.loss - result.updatedLoss;
    if (change === 0) finding.textContent = '학습 전후의 손실이 같아요.';
    else finding.textContent = `손실이 ${Math.abs(change).toFixed(2)}만큼 ${change > 0 ? '줄었어요' : '늘었어요'}.`;
    scheduleDraw();
  }

  slider.addEventListener('input', refresh);
  root.querySelector('button').addEventListener('click', () => {
    slider.value = slider.defaultValue;
    refresh();
    slider.focus();
  });
  refresh();
  document.fonts.ready.then(scheduleDraw);
  new ResizeObserver(scheduleDraw).observe(canvas);
}

function showChange(container, before, after) {
  const value = document.createElement('strong');
  value.textContent = after.toFixed(2);
  container.replaceChildren(before.toFixed(2) + ' → ', value);
}

function drawPrediction(canvas, updatedWeight) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const scale = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(width * scale)) canvas.width = Math.round(width * scale);
  if (canvas.height !== Math.round(height * scale)) canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);

  const left = 36;
  const right = width - 21;
  const top = 34;
  const bottom = height - 54;
  const x = (value) => left + (right - left) * value / 2.5;
  const y = (value) => bottom - (bottom - top) * value / 16;
  function line(fromX, fromY, toX, toY) {
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
  }

  const style = getComputedStyle(canvas);
  const color = (name) => style.getPropertyValue(name).trim();
  context.lineWidth = 1;
  context.strokeStyle = color('--plot-line');
  context.fillStyle = color('--plot-muted');
  context.font = `550 ${width < 360 ? 14 : 16}px ${style.fontFamily}`;
  context.textBaseline = 'middle';
  context.textAlign = 'left';
  context.fillText('예측값', left - 6, 10);
  context.textAlign = 'right';
  for (const tick of [0, 4, 8, 12, 16]) {
    line(left, y(tick), right, y(tick));
    context.fillText(tick, left - 7, y(tick));
  }
  context.textAlign = 'center';
  const ticks = width < 330 ? [0, 1, 2] : [0, 0.5, 1, 1.5, 2, 2.5];
  for (const tick of ticks) {
    line(x(tick), top, x(tick), bottom);
    context.fillText(tick, x(tick), bottom + 14);
  }
  context.fillText('입력값', (left + right) / 2, bottom + 40);

  context.strokeStyle = color('--plot-before');
  context.lineWidth = 2;
  context.setLineDash([6, 5]);
  line(x(0), y(0), x(2.5), y(example.weight * 2.5));
  context.setLineDash([]);
  context.strokeStyle = color('--plot-after');
  context.lineWidth = 3;
  const end = Math.min(2.5, 16 / updatedWeight);
  line(x(0), y(0), x(end), y(updatedWeight * end));

  const predictionY = y(example.x * updatedWeight);
  context.strokeStyle = color('--plot-target');
  context.lineWidth = 2;
  context.setLineDash([3, 4]);
  line(x(example.x), predictionY, x(example.x), y(example.target));
  context.setLineDash([]);
  context.fillStyle = color('--plot-after');
  context.beginPath();
  context.arc(x(example.x), predictionY, 6, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = color('--plot-target');
  context.lineWidth = 3;
  context.fillStyle = color('--surface');
  context.beginPath();
  context.arc(x(example.x), y(example.target), 5, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}
