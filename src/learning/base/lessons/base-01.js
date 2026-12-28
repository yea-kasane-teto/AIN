(() => {
function setupExperiment(mount) {
  const inputs = {
    x: mount.querySelector('#demoX'),
    target: mount.querySelector('#demoTarget'),
    weight: mount.querySelector('#demoWeight'),
    rate: mount.querySelector('#demoRate'),
  };
  const values = {
    x: mount.querySelector('#demoXValue'),
    target: mount.querySelector('#demoTargetValue'),
    weight: mount.querySelector('#demoWeightValue'),
    rate: mount.querySelector('#demoRateValue'),
  };
  const outputs = {
    beforePrediction: mount.querySelector('#beforePrediction'),
    afterPrediction: mount.querySelector('#afterPrediction'),
    beforeLoss: mount.querySelector('#beforeLoss'),
    afterLoss: mount.querySelector('#afterLoss'),
    beforeLine: mount.querySelector('#beforeLine'),
    afterLine: mount.querySelector('#afterLine'),
    targetPoint: mount.querySelector('#targetPoint'),
    ticks: mount.querySelector('#chartTicks'),
    equation: mount.querySelector('#updateEquation'),
  };
  const format = (number) => Number(number).toFixed(2);
  const chartX = (value) => 42 + (value / 6) * 340;

  function update() {
    const x = Number(inputs.x.value);
    const target = Number(inputs.target.value);
    const weight = Number(inputs.weight.value);
    const rate = Number(inputs.rate.value);
    const prediction = weight * x;
    const loss = (prediction - target) ** 2;
    const gradient = 2 * (prediction - target) * x;
    const updatedWeight = weight - rate * gradient;
    const updatedPrediction = updatedWeight * x;
    const updatedLoss = (updatedPrediction - target) ** 2;
    const minY = Math.floor(Math.min(0, weight * 6, updatedWeight * 6) / 4) * 4;
    const maxY = Math.ceil(Math.max(8, weight * 6, updatedWeight * 6, target) / 4) * 4;
    const chartY = (value) => 168 - (value - minY) / (maxY - minY) * 142;
    outputs.ticks.innerHTML = Array.from({ length: 5 }, (_, index) => {
      const value = minY + (maxY - minY) * index / 4;
      const y = chartY(value);
      return '<line class="chart-grid" x1="42" x2="382" y1="' + y + '" y2="' + y +
        '"/><text class="chart-label" x="36" y="' + (y + 4) + '" text-anchor="end">' + value + '</text>';
    }).join('');

    values.x.value = format(x);
    values.target.value = format(target);
    values.weight.value = format(weight);
    values.rate.value = format(rate);
    outputs.beforePrediction.textContent = format(prediction);
    outputs.afterPrediction.textContent = format(updatedPrediction);
    outputs.beforeLoss.textContent = format(loss);
    outputs.afterLoss.textContent = format(updatedLoss);
    outputs.beforeLine.setAttribute('d', `M42 ${chartY(0)} L382 ${chartY(weight * 6)}`);
    outputs.afterLine.setAttribute('d', `M42 ${chartY(0)} L382 ${chartY(updatedWeight * 6)}`);
    outputs.targetPoint.setAttribute('cx', format(chartX(x)));
    outputs.targetPoint.setAttribute('cy', format(chartY(target)));
    outputs.equation.innerHTML = `예측값 = ${format(weight)} × ${format(x)} = ${format(prediction)} · 가중치 ${format(weight)} → <strong>${format(updatedWeight)}</strong>로 업데이트`;
  }

  Object.values(inputs).forEach((input) => input.addEventListener('input', update));
  update();
}

setupExperiment(document.getElementById('lessonContent'));
})();
