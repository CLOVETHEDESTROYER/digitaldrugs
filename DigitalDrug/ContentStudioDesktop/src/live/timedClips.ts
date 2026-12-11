import { cueEvents } from './soundPlan';

export class TimedClips {
  private sources = new Map<number, { node: AudioBufferSourceNode; gain: GainNode; at: number; end: number }>();
  constructor(private context: AudioContext, private destination: AudioNode, private buffers: AudioBuffer[], private interval: number, private atStart: boolean, private level: number, private trimToInterval = true, private events?: (time: number) => { slot: number; index: number; at: number; duration?: number; release?: number }[]) {}
  sync(time: number, playing: boolean) {
    if (!playing) { this.stop(); return; }
    for (const [slot, voice] of this.sources) if (voice.end <= time) { voice.node.onended = null; voice.node.stop(); voice.node.disconnect(); voice.gain.disconnect(); this.sources.delete(slot); }
    const events: { slot: number; index: number; at: number; duration?: number; release?: number }[] = this.events ? this.events(time) : cueEvents(time, this.interval, this.atStart, this.buffers.length);
    for (const event of events) {
      const buffer = this.buffers[event.index];
      const duration = event.duration !== undefined ? Math.min(buffer.duration, event.duration) : this.trimToInterval ? Math.min(buffer.duration, this.interval - .05) : buffer.duration, offset = Math.max(0, time - event.at);
      if (offset >= duration || this.sources.has(event.slot)) continue;
      const node = this.context.createBufferSource(), gain = this.context.createGain();
      const start = this.context.currentTime + Math.max(0, event.at - time), remaining = duration - offset;
      const attack = Math.min(.015, remaining / 4), release = Math.min(event.release ?? (event.duration !== undefined ? 3 : .25), remaining / 4);
      node.buffer = buffer; gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(this.level, start + attack);
      gain.gain.setValueAtTime(this.level, start + remaining - release);
      gain.gain.linearRampToValueAtTime(0, start + remaining);
      node.connect(gain); gain.connect(this.destination); node.start(start, offset, remaining);
      this.sources.set(event.slot, { node, gain, at: event.at, end: event.at + duration });
      node.onended = () => { node.disconnect(); gain.disconnect(); this.sources.delete(event.slot); };
    }
  }
  cancelFrom(time: number) {
    for (const [slot, voice] of this.sources) if (voice.at >= time) {
      voice.node.onended = null; voice.node.stop(); voice.node.disconnect(); voice.gain.disconnect(); this.sources.delete(slot);
    }
  }
  stop() {
    for (const { node, gain } of this.sources.values()) { node.onended = null; node.stop(); node.disconnect(); gain.disconnect(); }
    this.sources.clear();
  }
}
