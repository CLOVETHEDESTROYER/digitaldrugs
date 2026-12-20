import { decode } from '../core/audio';
import { chakraOrder, RITUAL_GUIDES } from './chakraJourney';
import { chakraPlaybackCues, segmentGuideEvents, segmentToneEvents } from './chakraSegments';
import type { ChakraBlock } from './model';
import { CHAKRAS } from './soundPlan';
import { sustainPCM } from './sustain';
import { TimedClips } from './timedClips';

export async function prepareChakraSegments(context: AudioContext, blocks: ChakraBlock[], budget: number, destination: AudioNode = context.destination) {
  // Share each original tone and one maximum-length sustained buffer across the
  // whole queue. Adding/repeating a segment never duplicates its decoded audio.
  const originals = new Map<string, AudioBuffer>(), held = new Map<string, AudioBuffer>();
  const lengths = new Map<string, number>();
  for (const block of blocks) for (const id of chakraOrder(block.journey, block.tones.sounds)) lengths.set(id, Math.max(lengths.get(id) ?? 0, block.journey.sustain ?? 45));
  for (const [id, length] of lengths) {
    const original = await decode('Chakra', CHAKRAS.find(c => c.id === id)!.file); originals.set(id, original);
    if (length > original.duration) {
      const buffer = context.createBuffer(original.numberOfChannels, Math.round(original.sampleRate * length), original.sampleRate);
      for (let c = 0; c < buffer.numberOfChannels; c++) buffer.copyToChannel(new Float32Array(sustainPCM(original.getChannelData(c), original.sampleRate, length)), c);
      held.set(id, buffer);
    }
  }
  const guides = blocks.some(b => b.journey.mode === 'guided' && b.journey.voice) ? await Promise.all(RITUAL_GUIDES.map(g => decode('Ritual', g.id + '.wav'))) : [];
  return new ChakraSegmentAudio(context, originals, held, guides, budget, destination);
}

export class ChakraSegmentAudio {
  private toneBus: GainNode;
  private guideBus: GainNode;
  private players = new Map<string, { block: ChakraBlock; tones: TimedClips; voice: TimedClips }>();
  constructor(private context: AudioContext, private originals: Map<string, AudioBuffer>, private held: Map<string, AudioBuffer>, private guides: AudioBuffer[], private budget: number, destination: AudioNode = context.destination) {
    this.toneBus = context.createGain(); this.toneBus.gain.value = 0; this.toneBus.connect(destination);
    this.guideBus = context.createGain(); this.guideBus.gain.value = .75; this.guideBus.connect(destination);
  }
  sync(cues: ReturnType<typeof chakraPlaybackCues>, playing: boolean) {
    if (!playing) { this.stop(); return; }
    const keys = new Set(cues.map(c => c.key));
    for (const [key, player] of this.players) if (!keys.has(key)) { player.tones.stop(); player.voice.stop(); this.players.delete(key); }
    for (const { key, block, time } of cues) {
      let player = this.players.get(key);
      if (!player) {
        const buffers = chakraOrder(block.journey, block.tones.sounds).map(id => (block.journey.sustain === 0 ? this.originals : this.held).get(id) ?? this.originals.get(id)!);
        const plan = { block, tones: null! as TimedClips, voice: null! as TimedClips };
        plan.tones = new TimedClips(this.context, this.toneBus, buffers, block.tones.interval, true, block.tones.volume * this.budget, true, local => segmentToneEvents(plan.block, local));
        plan.voice = new TimedClips(this.context, this.guideBus, this.guides, 120, true, 1, false, local => segmentGuideEvents(plan.block, local, this.guides.map(g => g.duration)));
        player = plan;
        this.players.set(key, player);
      }
      player.block = block;
      player.tones.cancelFrom(block.seconds); player.voice.cancelFrom(block.seconds);
      player.tones.sync(time, true); player.voice.sync(time, true);
    }
  }
  speaking(block: ChakraBlock | null, time: number) {
    return !!block && segmentGuideEvents(block, time, this.guides.map(g => g.duration)).some(e => time >= e.at && time < e.at + e.duration);
  }
  duration(block: ChakraBlock, id: string) { return ((block.journey.sustain === 0 ? this.originals : this.held).get(id) ?? this.originals.get(id))?.duration ?? 0; }
  setLevel(value: number) { this.toneBus.gain.setTargetAtTime(value, this.context.currentTime, .035); }
  stop() { for (const p of this.players.values()) { p.tones.stop(); p.voice.stop(); } this.players.clear(); }
  dispose() { this.stop(); this.toneBus.disconnect(); this.guideBus.disconnect(); this.originals.clear(); this.held.clear(); this.guides = []; }
}
