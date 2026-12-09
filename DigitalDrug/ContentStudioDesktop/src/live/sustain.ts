// Extend a recorded tone without repeating its initial strike. The steady middle
// section uses overlapping loop seams; a slow release fades out each held note.
export function sustainPCM(input: Float32Array, rate: number, seconds: number): Float32Array {
  if (!seconds || seconds <= input.length / rate) return new Float32Array(input);
  const result = new Float32Array(Math.round(rate * seconds));
  const start = Math.min(Math.round(rate * 3), Math.floor(input.length * .2));
  const span = Math.min(Math.round(rate * 4), Math.floor(input.length * .4));
  const overlap = Math.min(Math.round(rate), Math.floor(span / 4));
  const period = span - overlap;
  for (let i = 0; i < result.length; i++) {
    let sample: number;
    if (i < start) sample = input[i];
    else {
      const age = i - start, position = age % period;
      const blend = Math.min(1, position / overlap);
      const held = position < overlap ? input[start + period + position] * (1 - blend) + input[start + position] * blend : input[start + position];
      const entry = Math.min(1, age / overlap);
      sample = input[Math.min(i, input.length - 1)] * (1 - entry) + held * entry;
    }
    const release = Math.min(1, (result.length - 1 - i) / (rate * 4));
    result[i] = sample * Math.max(0, release);
  }
  return result;
}
