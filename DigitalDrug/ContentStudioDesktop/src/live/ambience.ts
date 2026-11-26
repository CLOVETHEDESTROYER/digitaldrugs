import { BEATS, NATURE, type Settings } from '../core/model';
import { decode } from '../core/audio';

export async function createAmbience(context: AudioContext, settings: Settings) {
  const bus = context.createGain(), master = context.createGain(); master.gain.value = 0;
  bus.connect(master); master.connect(context.destination);
  const left = context.createAnalyser(), right = context.createAnalyser(), splitter = context.createChannelSplitter(2);
  left.fftSize = right.fftSize = 1024; master.connect(splitter); splitter.connect(left, 0); splitter.connect(right, 1);
  const sources: (AudioBufferSourceNode | OscillatorNode)[] = [];
  const gains: GainNode[] = [];
  const nature = NATURE.find(n => n.id === settings.nature);
  const beatGain = settings.beat === 'off' ? 0 : settings.beatLevel;
  const natureGain = nature?.file ? settings.natureLevel : 0;
  const budget = Math.min(1, 0.28 / Math.max(0.001, beatGain + natureGain));
  if (settings.beat !== 'off' && beatGain > 0) {
    const merger = context.createChannelMerger(2); merger.connect(bus);
    BEATS[settings.beat].forEach((frequency, channel) => {
      const oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.frequency.value = frequency; gain.gain.value = beatGain * budget;
      oscillator.connect(gain); gain.connect(merger, 0, channel); oscillator.start();
      sources.push(oscillator); gains.push(gain);
    });
    gains.push(bus); // Bus is disconnected during disposal; it also owns the merger's output.
  }
  if (nature?.file && natureGain > 0) {
    try {
      const original = await decode('Nature', nature.file);
      // Overlap the tail into the beginning of the loop. There is no hard boundary click.
      const overlap = Math.min(Math.floor(context.sampleRate), Math.floor(original.length / 4));
      const length = original.length - overlap;
      const buffer = context.createBuffer(2, length, context.sampleRate);
      for (let c = 0; c < 2; c++) {
        const input = original.getChannelData(Math.min(c, original.numberOfChannels - 1));
        const output = buffer.getChannelData(c);
        for (let i = 0; i < length; i++) output[i] = i < overlap ? input[length + i] * (1 - i / overlap) + input[i] * (i / overlap) : input[i];
      }
      const node = context.createBufferSource(), gain = context.createGain(); node.buffer = buffer; node.loop = true;
      gain.gain.value = natureGain * budget; node.connect(gain); gain.connect(bus); node.start();
      sources.push(node); gains.push(gain);
    } catch (error) { sources.forEach(source => { source.stop(); source.disconnect(); }); master.disconnect(); bus.disconnect(); splitter.disconnect(); throw error; }
  }
  return {
    left, right,
    setLevel(value: number) { master.gain.setTargetAtTime(value, context.currentTime, 0.035); },
    dispose() {
      sources.forEach(source => { source.stop(); source.disconnect(); });
      gains.forEach(gain => gain.disconnect()); bus.disconnect(); master.disconnect(); splitter.disconnect(); left.disconnect(); right.disconnect();
    },
  };
}
