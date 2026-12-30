function square(x: number): number { return x * x; }
export function energy(values: Float64Array) {
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += square(values[i]);
  return sum;
}
