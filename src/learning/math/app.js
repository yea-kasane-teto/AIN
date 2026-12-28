(() => {
  const byId = (id) => document.getElementById(id);

  const vectorInputs = ['vectorA1', 'vectorA2', 'vectorB1', 'vectorB2'].map(byId);
  const lineA = byId('lineA');
  const lineB = byId('lineB');
  const labelA = byId('labelA');
  const labelB = byId('labelB');
  const dotResult = byId('dotResult');
  const directionResult = byId('directionResult');

  function numberValue(input) {
    const value = Number(input.value);
    return Number.isFinite(value) ? Math.max(-9, Math.min(9, value)) : 0;
  }

  function updateVectors() {
    if (vectorInputs.some((input) => !input) || !lineA || !lineB) return;
    const [a1, a2, b1, b2] = vectorInputs.map(numberValue);
    const dot = a1 * b1 + a2 * b2;
    const originX = 140;
    const originY = 78;
    const scale = 7;
    const setLine = (line, x, y) => {
      line.setAttribute('x2', String(originX + x * scale));
      line.setAttribute('y2', String(originY - y * scale));
    };
    setLine(lineA, a1, a2);
    setLine(lineB, b1, b2);
    labelA.setAttribute('x', String(Math.max(10, Math.min(260, originX + a1 * scale + 6))));
    labelA.setAttribute('y', String(Math.max(13, Math.min(147, originY - a2 * scale - 5))));
    labelB.setAttribute('x', String(Math.max(10, Math.min(260, originX + b1 * scale + 6))));
    labelB.setAttribute('y', String(Math.max(13, Math.min(147, originY - b2 * scale - 5))));
    dotResult.textContent = String(dot);
    const lengths = Math.hypot(a1, a2) * Math.hypot(b1, b2);
    directionResult.textContent = lengths ? (dot / lengths).toFixed(3) : '정의되지 않음 (영벡터)';
  }

  vectorInputs.forEach((input) => input?.addEventListener('input', updateVectors));
  updateVectors();

  const slider = byId('startWeight');
  const weightValue = byId('weightValue');
  const lossValue = byId('descentLoss');
  const point = byId('descentPoint');
  const trail = byId('descentTrail');
  const message = byId('descentMessage');
  const stepButton = byId('stepButton');
  const chart = { left: 43, right: 331, top: 28, bottom: 119, minW: -1, maxW: 5, maxLoss: 10 };

  if (slider && weightValue && point && trail && message && stepButton) {
    let position = Number(slider.value);
    let steps = 0;

    function toPoint(weight) {
      const x = chart.left + ((weight - chart.minW) / (chart.maxW - chart.minW)) * (chart.right - chart.left);
      const loss = (weight - 2) ** 2 + 1;
      const y = chart.bottom - ((loss - 1) / (chart.maxLoss - 1)) * (chart.bottom - chart.top);
      return { x, y };
    }

    function drawDescent() {
      const { x, y } = toPoint(position);
      point.setAttribute('cx', x.toFixed(1));
      point.setAttribute('cy', y.toFixed(1));
      weightValue.textContent = 'w = ' + position.toFixed(2);
      lossValue.textContent = ((position - 2) ** 2 + 1).toFixed(3);
      stepButton.disabled = Math.abs(position - 2) < 0.03;
      if (steps === 0) message.textContent = '시작점에서 최솟값까지 이동 경로를 확인해보세요.';
    }

    const curve = Array.from({ length: 61 }, (_, index) => {
      const { x, y } = toPoint(chart.minW + index / 10);
      return `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    byId('descentCurve').setAttribute('d', curve.join(' '));

    slider.addEventListener('input', () => {
      position = Number(slider.value);
      steps = 0;
      trail.replaceChildren();
      drawDescent();
    });

    stepButton.addEventListener('click', () => {
      const current = toPoint(position);
      const gradient = 2 * (position - 2);
      position -= 0.18 * gradient;
      if (Math.abs(position - 2) < 0.03) position = 2;
      const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      marker.setAttribute('class', 'trail-point');
      marker.setAttribute('cx', current.x.toFixed(1));
      marker.setAttribute('cy', current.y.toFixed(1));
      marker.setAttribute('r', '3.5');
      trail.append(marker);
      steps += 1;
      drawDescent();
      message.textContent = Math.abs(position - 2) < 0.03
        ? steps + '번 이동했어요. 최솟값 w = 2에 도착했어요!'
        : steps + '번 이동 · 기울기 ' + gradient.toFixed(2) + '의 반대 방향으로 움직였어요.';
    });
    drawDescent();
  }

})();
