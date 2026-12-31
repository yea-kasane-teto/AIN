// Every record here is made up, so the results can be checked by hand.
const spread = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 4, -1, -1, -1, -2, -2, -2, -3, -4];
const around = (size) => spread.map((step) => 60 + step * size);

export const machines = {
  steady: around(1),
  swinging: around(2),
  mixed: [...around(1), 76, 76],
};

const mean = (values) => values.reduce((total, value) => total + value, 0) / values.length;

export function describe(values) {
  const center = mean(values);
  return { center, deviation: Math.sqrt(mean(values.map((value) => (value - center) ** 2))) };
}

export const anomalyScore = (value, { center, deviation }) => Math.abs(value - center) / deviation;

// How many of the 100 records fall in each score range: 0 to 0.5, 0.5 to 1, and so on.
export const scoreStep = .5;
export const normalCounts = [34, 27, 17, 8, 3, 1, 0, 0, 0, 0, 0];
export const anomalyCounts = [0, 0, 0, 1, 1, 2, 1, 2, 1, 1, 1];

const sum = (values) => values.reduce((total, value) => total + value, 0);

// A score at or above the threshold raises an alert.
export function judge(threshold) {
  const first = Math.round(threshold / scoreStep);
  const passed = sum(normalCounts.slice(0, first));
  const falseAlerts = sum(normalCounts.slice(first));
  const missed = sum(anomalyCounts.slice(0, first));
  const found = sum(anomalyCounts.slice(first));
  const alerts = falseAlerts + found;
  return {
    passed, falseAlerts, missed, found, alerts,
    recall: found / (found + missed),
    precision: alerts ? found / alerts : null,
    accuracy: (passed + found) / (passed + falseAlerts + missed + found),
  };
}
