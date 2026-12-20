import { liveOutput } from './output';
import { sustainPCM } from './sustain';
import { chakraToneEvents, RITUAL_GUIDES, chakraOrder, type ChakraJourney } from './chakraJourney';
import { BEATS, NATURE, type Settings } from '../core/model';
import { decode } from '../core/audio';
import { CHAKRAS, cueEvents, natureMoment, natureSequence, type NatureRotation, type ChakraCues } from './soundPlan';
import { TimedClips } from './timedClips';

export async function createAmbience(context: AudioContext, settings: Settings, rotation: NatureRotation, chakra: ChakraCues, journey: ChakraJourney, reserveChakra = 0) {
  // Preload the selected, fixed-size catalog before going live: no downloads at handoffs.
  const buffers = new Map<string, AudioBuffer>();
  const sequence = natureSequence(settings.nature, rotation);
  if (settings.natureLevel > 0) for (const id of sequence) {
    const original = await decode('Nature', NATURE.find(n => n.id === id)!.file);
    const overlap = Math.min(Math.floor(context.sampleRate), Math.floor(original.length / 4));
    const length = original.length - overlap;
    const buffer = context.createBuffer(original.numberOfChannels, length, context.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const input = original.getChannelData(c), output = buffer.getChannelData(c);
      for (let i = 0; i < length; i++) output[i] = i < overlap ? input[length + i] * (1 - i / overlap) + input[i] * i / overlap : input[i];
    }
    buffers.set(id, buffer);
  }
  const chakraSequence = chakraOrder(journey, chakra.sounds);
  const uniqueChimes = new Map<string, AudioBuffer>();
  if (chakra.enabled && chakra.volume > 0) for (const id of new Set(chakraSequence)) {
    const original = await decode('Chakra', CHAKRAS.find(c => c.id === id)!.file);
    const seconds = journey.enabled && journey.mode ? journey.sustain ?? 45 : 0;
    if (seconds > original.duration) {
      const held = context.createBuffer(original.numberOfChannels, Math.round(original.sampleRate * seconds), original.sampleRate);
      for (let c = 0; c < held.numberOfChannels; c++) held.copyToChannel(new Float32Array(sustainPCM(original.getChannelData(c), original.sampleRate, seconds)), c);
      uniqueChimes.set(id, held);
    } else uniqueChimes.set(id, original);
  }
  const chimes = [...uniqueChimes.keys()].length ? chakraSequence.map(id => uniqueChimes.get(id)!) : [];
  const guides = journey.enabled && journey.mode === 'guided' && journey.voice ? await Promise.all(RITUAL_GUIDES.map(g => decode('Ritual', g.id + '.wav'))) : [];
  const output = liveOutput(context);
  const bus = context.createGain(), master = context.createGain(); master.gain.value = 0;
  bus.connect(master); master.connect(output.input);
  const left = context.createAnalyser(), right = context.createAnalyser(), splitter = context.createChannelSplitter(2);
  left.fftSize = right.fftSize = 1024; master.connect(splitter); splitter.connect(left, 0); splitter.connect(right, 1);
  const beatGain = settings.beat === 'off' ? 0 : settings.beatLevel;
  const natureGain = buffers.size ? settings.natureLevel : 0;
  const chakraGain = chimes.length ? chakra.volume : 0;
  const budget = Math.min(1, .28 / Math.max(.001, beatGain + natureGain + Math.max(chakraGain, reserveChakra)));
  const oscillators: OscillatorNode[] = [], beatNodes: AudioNode[] = [];
  if (settings.beat !== 'off' && beatGain > 0) {
    const merger = context.createChannelMerger(2); merger.connect(bus); beatNodes.push(merger);
    BEATS[settings.beat].forEach((frequency, channel) => {
      const oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.frequency.value = frequency; gain.gain.value = beatGain * budget;
      oscillator.connect(gain); gain.connect(merger, 0, channel); oscillator.start();
      oscillators.push(oscillator); beatNodes.push(gain);
    });
  }
  let chakraGuard: ((time: number, durations: number[]) => { slot: number; index: number; at: number; duration?: number; release?: number }[]) | undefined;
  const chakraPlayer = new TimedClips(context, bus, chimes, chakra.interval, chakra.atStart, chakraGain * budget, true,
    time => chakraGuard ? chakraGuard(time, chimes.map(b => b.duration)) : journey.enabled && journey.mode ? chimes.length ? chakraToneEvents(time, chakra.interval, journey) : [] : cueEvents(time, chakra.interval, chakra.atStart, chimes.length));
  const guideBus = context.createGain(); guideBus.gain.value = .75; guideBus.connect(output.input);
  const guidePlayer = new TimedClips(context, guideBus, guides, 120, true, 1, false, time => {
    const cycle = Math.floor(time / 1200);
    return guides.length ? [cycle, cycle + 1].flatMap(pass => RITUAL_GUIDES.map((g, index) => ({ slot: pass * 10 + index, index, at: pass * 1200 + g.at }))).filter(e => e.at <= time + 3 && e.at + guides[e.index].duration > time) : [];
  });
  let ducked: boolean | undefined;
  const nodes = new Map<number, { source: AudioBufferSourceNode; gain: GainNode }>();
  function stopNature() { for (const { source, gain } of nodes.values()) { source.stop(); source.disconnect(); gain.disconnect(); } nodes.clear(); }
  function sync(time: number, playing: boolean, options?: { suppressChakra: boolean; duck: boolean }) {
    chakraPlayer.sync(time, playing && !options?.suppressChakra); guidePlayer.sync(time, playing);
    const local = time % 1200;
    const speaking = playing && (!!options?.duck || guides.some((buffer, i) => local >= RITUAL_GUIDES[i].at && local < RITUAL_GUIDES[i].at + buffer.duration));
    if (speaking !== ducked) { bus.gain.setTargetAtTime(speaking ? .4 : 1, context.currentTime, .3); ducked = speaking; }
    if (!playing) { stopNature(); return; }
    if (!buffers.size) return;
    const moment = natureMoment(time, settings.nature, rotation);
    const rotating = rotation.enabled && sequence.length > 1;
    const slots = new Set([moment.slot]);
    if (moment.fading) slots.add(moment.slot - 1);
    if (rotating && moment.remaining <= 3) slots.add(moment.slot + 1);
    for (const [slot, { source, gain }] of nodes) if (!slots.has(slot)) { source.stop(); source.disconnect(); gain.disconnect(); nodes.delete(slot); }
    for (const slot of slots) {
      if (nodes.has(slot)) continue;
      const buffer = buffers.get(sequence[slot % sequence.length])!;
      const entry = rotating ? slot * rotation.interval : 0;
      const exit = rotating ? entry + rotation.interval : Infinity;
      const now = context.currentTime, start = now + Math.max(0, entry - time), fade = rotation.fade;
      const gain = context.createGain(), source = context.createBufferSource();
      let amount = 1;
      if (rotating && slot > 0 && time < entry + fade) amount = Math.max(0, (time - entry) / fade);
      if (rotating && time >= exit) amount = Math.max(0, 1 - (time - exit) / fade);
      const level = natureGain * budget;
      gain.gain.setValueAtTime(amount * level, now);
      if (rotating && slot > 0 && entry + fade > time) {
        if (entry > time) gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(level, now + entry + fade - time);
      }
      if (rotating) {
        if (exit > time) gain.gain.setValueAtTime(level, now + exit - time);
        gain.gain.linearRampToValueAtTime(0, now + exit + fade - time);
      }
      source.buffer = buffer; source.loop = true; source.connect(gain); gain.connect(bus);
      source.start(start, Math.max(0, time - entry) % buffer.duration);
      nodes.set(slot, { source, gain });
    }
  }
  return {
    output, left, right, sync, chakraBudget: budget,
    guardChakra(guard: NonNullable<typeof chakraGuard>) { chakraGuard = guard; },
    chakraDuration(id: string) { return uniqueChimes.get(id)?.duration ?? 0; },
    state(time: number) {
      const moment = natureMoment(time, settings.nature, rotation);
      return { nature: natureGain > 0 ? moment.from : '', nextNature: moment.fading ? moment.to : moment.next, natureChangeIn: moment.fading ? 0 : moment.remaining, natureTransition: moment.fading, chakraNextIn: chimes.length ? (chakra.interval - time % chakra.interval) : 0 };
    },
    setLevel(value: number) { master.gain.setTargetAtTime(value, context.currentTime, .035); },
    dispose() {
      output.dispose();
      stopNature(); chakraPlayer.stop(); guidePlayer.stop(); guideBus.disconnect(); oscillators.forEach(source => { source.stop(); source.disconnect(); });
      beatNodes.forEach(node => node.disconnect()); bus.disconnect(); master.disconnect(); splitter.disconnect(); left.disconnect(); right.disconnect(); buffers.clear();
    },
  };
}
