// BS.1770 K-weighting for the studio's fixed 44.1 kHz PCM mix. Count mono
// narration twice because the mixer copies it to both stereo channels.
export function integratedLoudness(channels: Float32Array[]) {
  const hop = 4410;
  const power = new Float64Array(Math.ceil(channels[0].length / hop));
  for (const samples of channels.slice(0, 2)) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
    for (let block = 0; block < power.length; block++) {
      let sum = 0;
      const end = Math.min(samples.length, (block + 1) * hop);
      for (let i = block * hop; i < end; i++) {
        const x = samples[i];
        const y = 1.53084123*x - 2.650979995*x1 + 1.16907908*x2 + 1.663655113*y1 - .712595428*y2;
        const z = y - 2*y1 + y2 + 1.989169674*z1 - .989199036*z2;
        x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z;
        sum += z*z;
      }
      power[block] += sum * (channels.length === 1 ? 2 : 1) / hop;
    }
  }
  const energy = [];
  for (let i = 0; i < Math.floor(channels[0].length / hop) - 3; i++) {
    const e = (power[i] + power[i+1] + power[i+2] + power[i+3]) / 4;
    if (e > 10 ** ((-70 + .691) / 10)) energy.push(e);
  }
  if (!energy.length) return -Infinity;
  const mean = (a: number[]) => a.reduce((sum, e) => sum + e, 0) / a.length;
  const gate = mean(energy) * .1;
  return -.691 + 10 * Math.log10(mean(energy.filter(e => e >= gate)));
}

export function narrationGain(samples: Float32Array[]) {
  const loudness = integratedLoudness(samples);
  // Ignore near silence. Leave peak control to the stereo output stage.
  return loudness < -55 ? 1 : 10 ** (Math.min(30, -17 - loudness) / 20);
}

export function masterShort(channels: Float32Array[], target: number | undefined) {
  const input = integratedLoudness(channels);
  const gain = target === undefined || input < -55 ? 1 : 10 ** (Math.min(10, target - input) / 20);
  const [left, right] = channels;
  // One envelope for both channels maintains stereo balance. Ramp down in
  // the preceding 5 ms and recover over about 150 ms, without shifting cues.
  const size = 220;
  const limits = new Float64Array(Math.ceil(left.length / size) + 1).fill(gain);
  if (target !== undefined) {
    for (let b = 0; b < limits.length - 1; b++) {
      let peak = 0;
      const end = Math.min(left.length, (b + 1) * size);
      for (let i = b * size; i < end; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
      const cap = .79 / Math.max(peak, 1e-9);
      limits[b] = Math.min(limits[b], cap);
      limits[b+1] = Math.min(gain, cap, limits[b] + (gain - limits[b]) * .033);
    }
  }
  let peak = 0;
  for (let b = 0; b < limits.length - 1; b++) {
    const end = Math.min(left.length, (b+1) * size);
    const slope = (limits[b+1] - limits[b]) / size;
    for (let i = b * size; i < end; i++) {
      const scale = limits[b] + slope * (i - b * size);
      left[i] *= scale;
      right[i] *= scale;
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
    }
  }
  return { lufs: target === undefined ? input : integratedLoudness(channels), peakDb: 20 * Math.log10(peak) };
}
