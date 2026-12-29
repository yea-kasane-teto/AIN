export function updateWeight({ x, target, weight, rate }) {
  const prediction = weight * x;
  const error = prediction - target;
  const updatedWeight = weight - rate * 2 * error * x;
  const updatedPrediction = updatedWeight * x;

  return {
    prediction,
    loss: error ** 2,
    updatedWeight,
    updatedPrediction,
    updatedLoss: (updatedPrediction - target) ** 2,
  };
}
