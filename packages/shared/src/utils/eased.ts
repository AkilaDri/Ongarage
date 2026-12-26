/**
 * An interpolation with its easing worked out beforehand. Animations that run on the phone's own thread (`useNativeDriver`) refuse the `easing` option of
 * `interpolate`, so each stretch of the range is cut into short straight pieces that follow the curve.
 */
export const easedRange = (input: number[], output: number[], easing: (t: number) => number, pieces = 8) => {
  const inputRange = [input[0]];
  const outputRange = [output[0]];
  for (let i = 1; i < input.length; i++) {
    // A stretch that does not change needs no pieces.
    const n = output[i] === output[i - 1] ? 1 : pieces;
    for (let k = 1; k <= n; k++) {
      inputRange.push(k === n ? input[i] : input[i - 1] + ((input[i] - input[i - 1]) * k) / n);
      outputRange.push(k === n ? output[i] : output[i - 1] + (output[i] - output[i - 1]) * easing(k / n));
    }
  }
  return { inputRange, outputRange };
};
