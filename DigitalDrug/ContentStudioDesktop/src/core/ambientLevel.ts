export function ambientGain(channels: Float32Array[]) {
  let peak = 0, power = 0, samples = 0;
  for (const channel of channels) for (const sample of channel) { peak = Math.max(peak, Math.abs(sample)); power += sample * sample; samples++; }
  const rms = Math.sqrt(power / Math.max(1, samples));
  // Lift quiet originals without flattening transients or clipping loud recordings.
  return rms > 1e-7 ? Math.min(8, .075 / rms, .9 / Math.max(peak, 1e-7)) : 1;
}
