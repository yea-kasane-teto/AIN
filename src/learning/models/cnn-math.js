export const inputSize = 8;
export const filterSize = 3;
export const poolSize = 2;

const grid = (size, value) => Array.from({ length: size }, (_, row) =>
  Array.from({ length: size }, (_, column) => value(row, column)));

export const pictures = {
  vertical: (column = 3) => grid(inputSize, (_, x) => Number(x === column)),
  horizontal: () => grid(inputSize, (y) => Number(y === 3)),
  diagonal: () => grid(inputSize, (y, x) => Number(x === y)),
};

// Each filter sums to zero, so an evenly filled area produces no response.
export const filters = {
  vertical: [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]],
  horizontal: [[-1, -1, -1], [2, 2, 2], [-1, -1, -1]],
  diagonal: [[2, -1, -1], [-1, 2, -1], [-1, -1, 2]],
};

export function windowTerms(image, filter, row, column) {
  return filter.flatMap((values, y) => values.map((weight, x) => ({
    weight, pixel: image[row + y][column + x],
  })));
}

export function convolve(image, filter) {
  return grid(image.length - filter.length + 1, (row, column) =>
    windowTerms(image, filter, row, column).reduce((sum, { weight, pixel }) => sum + weight * pixel, 0));
}

export const relu = (map) => map.map((row) => row.map((value) => Math.max(0, value)));

export function pool(map, type, size = poolSize) {
  return grid(Math.floor(map.length / size), (row, column) => {
    const values = map.slice(row * size, (row + 1) * size)
      .flatMap((line) => line.slice(column * size, (column + 1) * size));
    return type === 'max' ? Math.max(...values) : values.reduce((sum, value) => sum + value, 0) / values.length;
  });
}
