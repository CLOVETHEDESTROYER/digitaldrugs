// Keep the visualizer on the ambience bus. Only operator meters see the whole mix.
export function liveOutput(context: AudioContext) {
  const input = context.createDynamicsCompressor();
  input.threshold.value = -4;
  input.knee.value = 1;
  input.ratio.value = 20;
  input.attack.value = .002;
  input.release.value = .2;
  input.connect(context.destination);
  const splitter = context.createChannelSplitter(2);
  input.connect(splitter);
  const channels = [0, 1].map(index => {
    const meter = context.createAnalyser();
    meter.fftSize = 16384;
    splitter.connect(meter, index);
    const samples = new Float32Array(meter.fftSize);
    return {
      peak() {
        meter.getFloatTimeDomainData(samples);
        let peak = 0;
        for (const value of samples) peak = Math.max(peak, Math.abs(value));
        return Math.max(-90, Math.round(20 * Math.log10(peak)));
      },
      dispose() { meter.disconnect(); },
    };
  });
  return {
    input,
    meters(): [number, number] { return [channels[0].peak(), channels[1].peak()]; },
    dispose() { input.disconnect(); splitter.disconnect(); channels.forEach(c => c.dispose()); },
  };
}
