import { audioContext, decode } from '../core/audio';
import { captionAt, type Recording } from '../core/model';
import { StudioRenderer } from '../core/renderer';
import { createAmbience } from './ambience';
import { drawLive, PHASE_LABELS } from './draw';
import { compileTimeline, momentAt, nextBoundary, parseSession, resumePoint, type LiveCommand, type LiveSession, type LiveState, type Timeline } from './model';

export class LiveRuntime {
  private context = audioContext();
  private voices = new Map<string, { node: AudioBufferSourceNode; start: number }>();
  private narration = this.context.createGain();
  private position = 0;
  private visualPosition = 0;
  private beatInfoStartedAt = 0;
  private controlRevision = 0;
  private visualStartedAt = 0;
  private startedAt = 0;
  private playing = false;
  private finished = false;
  private natural = true;
  private raf = 0;
  private timer = 0;
  private lastFrame = 0;
  private lastReport = 0;
  private engine?: StudioRenderer;
  private visual = '';
  private pending: { at: number; target: number } | null = null;
  private disposed = false;
  private transport = 0;
  private constructor(private canvas: HTMLCanvasElement, readonly timeline: Timeline, private library: Recording[], private buffers: Map<string, AudioBuffer>, private bed: Awaited<ReturnType<typeof createAmbience>>, private publish: (state: LiveState) => void) {
    this.narration.gain.value = timeline.session.narration ? .7 : 0; this.narration.connect(this.context.destination);
    canvas.width = 720; canvas.height = 1280;
    this.draw(); this.report('ready');
    this.timer = window.setInterval(() => { if (this.playing) { this.advance(); this.schedule(); this.report(); } }, 100);
  }
  static async prepare(canvas: HTMLCanvasElement, input: LiveSession, library: Recording[], publish: (state: LiveState) => void) {
    const session = parseSession(input);
    const ids = [...new Set(session.blocks.filter(b => (b.kind === 'mantra' || b.kind === 'story')).map(b => b.recordingId))];
    if (ids.length > 10) throw new Error('Use up to ten different recordings in one LIVE session.');
    if (session.blocks.some(b => !window.ZenWavePresets.some(p => p.id === b.visual))) throw new Error('A selected visual is missing. Choose another visual.');
    const buffers = new Map<string, AudioBuffer>(), lengths: Record<string, number> = {};
    let decodedSeconds = 0;
    for (let i = 0; i < ids.length; i += 3) {
      const batch = await Promise.all(ids.slice(i, i + 3).map(async id => {
        const recording = library.find(r => r.id === id);
        if (!recording) throw new Error('A session recording is not in this library.');
        return { id, buffer: await decode('Audio', recording.fileName) };
      }));
      for (const { id, buffer } of batch) { decodedSeconds += buffer.duration; lengths[id] = buffer.duration; buffers.set(id, buffer); }
      if (decodedSeconds > 1200) throw new Error('Use recordings totaling at most 20 minutes before repetitions to keep LIVE memory bounded.');
    }
    const timeline = compileTimeline(session, library, lengths);
    const bed = await createAmbience(audioContext(), session.settings);
    try { return new LiveRuntime(canvas, timeline, library, buffers, bed, publish); }
    catch (error) { bed.dispose(); throw error; }
  }
  private visualTime() { return this.visualPosition + (this.playing ? this.context.currentTime - this.visualStartedAt : 0); }
  private elapsed() { return this.position + (this.playing ? this.context.currentTime - this.startedAt : 0); }
  private time() { const raw = this.elapsed(); return this.timeline.session.loop ? raw % this.timeline.duration : Math.min(raw, this.timeline.duration - .00001); }
  private stopVoices() {
    for (const { node } of this.voices.values()) { node.onended = null; node.stop(); node.disconnect(); }
    this.voices.clear();
  }
  private schedule() {
    if (!this.playing) return;
    const raw = this.elapsed(), duration = this.timeline.duration, iteration = Math.floor(raw / duration);
    // Short look-ahead schedules audio on AudioContext time, independently of visual frame rate.
    for (let pass = iteration; pass <= iteration + 1; pass++) {
      if (!this.timeline.session.loop && pass > 0) continue;
      this.timeline.spans.forEach((span, index) => {
        if (span.phase !== 'mantra') return;
        const start = pass * duration + span.start, end = pass * duration + span.end;
        if (end <= raw || start > raw + 3 || (this.pending && start >= this.pending.at)) return;
        const key = `${pass}:${index}`;
        if (this.voices.has(key)) return;
        const block = this.timeline.session.blocks[span.block];
        if (block.kind !== 'mantra' && block.kind !== 'story') return;
        const node = this.context.createBufferSource(); node.buffer = this.buffers.get(block.recordingId)!; node.connect(this.narration);
        const offset = Math.max(0, raw - start);
        node.start(this.context.currentTime + Math.max(0, start - raw), offset, end - Math.max(start, raw));
        this.voices.set(key, { node, start });
        node.onended = () => { node.disconnect(); this.voices.delete(key); };
      });
    }
  }
  private advance() {
    if (this.pending && this.elapsed() >= this.pending.at) {
      const pending = this.pending; this.pending = null; this.stopVoices();
      this.position = pending.target; this.startedAt = this.context.currentTime;
    }
    if (!this.timeline.session.loop && this.elapsed() >= this.timeline.duration) {
      this.visualPosition = this.visualTime();
      this.playing = false; this.position = this.timeline.duration; this.finished = true; this.natural = true;
      this.stopVoices(); this.bed.setLevel(0); cancelAnimationFrame(this.raf); this.draw(); this.report('finished');
    }
  }
  async play() {
    if (this.playing || this.disposed) return;
    const ticket = ++this.transport;
    await this.context.resume();
    if (this.disposed || ticket !== this.transport) return;
    if (this.finished) { this.beatInfoStartedAt = 0; this.engine?.dispose(); this.engine = undefined; this.visualPosition = 0; this.position = 0; this.finished = false; }
    this.visualStartedAt = this.context.currentTime;
    this.startedAt = this.context.currentTime; this.playing = true; this.natural = false; this.lastFrame = 0;
    this.bed.setLevel(this.timeline.session.ambientLevel); this.schedule(); this.report();
    const tick = (now: number) => {
      if (!this.playing || this.disposed) return;
      try {
        this.advance();
        if (!this.playing) return;
        if (now - this.lastFrame >= 1000 / 30) { this.draw(Math.min(.1, (now - this.lastFrame) / 1000 || 1 / 30)); this.lastFrame = now; }
        if (now - this.lastReport >= 200) { this.report(); this.lastReport = now; }
        this.raf = requestAnimationFrame(tick);
      } catch (error) { this.pause(); this.report('error', error instanceof Error ? error.message : String(error)); }
    };
    this.raf = requestAnimationFrame(tick);
  }
  pause() {
    this.transport++;
    if (this.playing) {
      const raw = this.elapsed(), pass = this.timeline.session.loop ? Math.floor(raw / this.timeline.duration) : 0;
      this.position = pass * this.timeline.duration + resumePoint(this.timeline, this.time());
    }
    this.visualPosition = this.visualTime();
    this.playing = false; this.natural = true; this.pending = null;
    this.stopVoices(); this.bed.setLevel(0); cancelAnimationFrame(this.raf); this.draw(); this.report('paused');
  }
  async command(command: LiveCommand) {
    if (this.disposed) return;
    if (command.controlRevision !== undefined) {
      if (command.controlRevision <= this.controlRevision) return;
      this.controlRevision = command.controlRevision;
    }
    if (command.type === 'play') return this.play();
    if (command.type === 'toggle') return this.playing ? this.pause() : this.play();
    if (command.type === 'pause' || command.type === 'natural') return this.pause();
    if (command.type === 'restart') {
      const running = this.playing; this.pause(); this.beatInfoStartedAt = 0; this.engine?.dispose(); this.engine = undefined; this.visualPosition = 0; this.position = 0; this.finished = false; this.draw(); this.report('ready');
      if (running) await this.play();
    }
    if (command.type === 'next') {
      const next = nextBoundary(this.timeline, this.time()), pass = Math.floor(this.elapsed() / this.timeline.duration);
      if (!this.playing) {
        this.position = pass * this.timeline.duration + next.target;
        if (!this.timeline.session.loop && this.position >= this.timeline.duration) this.finished = true;
        this.draw(); this.report(this.finished ? 'finished' : 'paused'); return;
      }
      this.pending = { at: pass * this.timeline.duration + next.at, target: pass * this.timeline.duration + next.target };
      for (const [key, voice] of this.voices) if (voice.start >= this.pending.at) { voice.node.onended = null; voice.node.stop(); voice.node.disconnect(); this.voices.delete(key); }
      this.advance(); this.schedule(); this.report();
    }
    if (command.type === 'narration') { this.timeline.session.narration = command.value; this.narration.gain.setTargetAtTime(command.value ? .7 : 0, this.context.currentTime, .035); }
    if (command.type === 'ambience') { this.timeline.session.ambientLevel = command.value; this.bed.setLevel(this.playing ? command.value : 0); }
    if (command.type === 'beatInfo') { this.timeline.session.beatInfo = command.value; this.beatInfoStartedAt = this.visualTime(); }
    if (command.type === 'guides') this.timeline.session.guides = command.value;
    if (command.type === 'layout') this.timeline.session.layout = command.value;
    this.draw(); this.report();
  }
  private draw(delta = 1 / 30) {
    const time = this.time(), span = momentAt(this.timeline, time), block = this.timeline.session.blocks[span.block];
    const visual = this.timeline.session.settings.rotation.enabled ? this.timeline.session.settings.visual : block.visual;
    if (this.visual !== visual || !this.engine) {
      this.engine?.dispose(); this.visual = visual;
      const placeholder: Recording = { id: 'live', title: this.timeline.session.name, subtitle: '', category: 'LIVE', fileName: '', timing: 'timed', cues: [] };
      this.engine = new StudioRenderer(720, 1280, placeholder, { ...this.timeline.session.settings, visual: this.visual });
    }
    const left = new Uint8Array(1024), right = new Uint8Array(1024);
    this.bed.left.getByteTimeDomainData(left); this.bed.right.getByteTimeDomainData(right);
    const power = (channel: Uint8Array) => channel.reduce((sum, value) => sum + (value - 128) ** 2, 0);
    const base = this.engine.render(time, null, { drawText: false, visualTime: this.visualTime(), delta, levels: { timeByteArray: power(left) >= power(right) ? left : right, timeByteArrayL: left, timeByteArrayR: right } });
    this.canvas.getContext('2d', { alpha: false })!.drawImage(base, 0, 0);
    const recording = (block.kind === 'mantra' || block.kind === 'story') ? this.library.find(r => r.id === block.recordingId) : null;
    const caption = block.kind === 'reflection' ? block.prompt : recording && span.phase === 'mantra' ? captionAt(recording.cues, time - span.start) : '';
    drawLive(this.canvas, this.timeline, span, time, { popupTime: this.visualTime() - this.beatInfoStartedAt, active: this.playing && !this.natural, natural: this.natural, caption, session: this.timeline.session, finished: this.finished });
  }
  report(status?: LiveState['status'], message?: string) {
    const time = this.time(), span = momentAt(this.timeline, time);
    const ambient = this.timeline.session.blocks[span.block].kind === 'ambient';
    this.publish({ controlRevision: this.controlRevision, status: status ?? (this.finished ? 'finished' : this.playing ? 'playing' : 'paused'), time: this.finished ? this.timeline.duration : time, duration: this.timeline.duration, block: span.block, title: this.timeline.titles[span.block], phase: this.natural ? (ambient ? 'Paused' : 'Breathe naturally') : PHASE_LABELS[span.phase], countdown: this.playing && !ambient ? Math.max(1, Math.ceil(span.end - time)) : 0, cycle: span.cycle, pendingNext: !!this.pending, narration: this.timeline.session.narration, beatInfo: this.timeline.session.beatInfo, ambientLevel: this.timeline.session.ambientLevel, message: message ?? (this.pending ? 'Next queued: finishing the current repetition or breathing cycle.' : this.playing ? 'Session running · clean output ready to capture.' : this.finished ? 'Session complete.' : ambient ? 'Relaxation paused. Resume to continue the soundscape.' : 'Breathe naturally. Resume starts breathing cycles with an inhale.'), loopCount: Math.floor(this.elapsed() / this.timeline.duration) });
  }
  dispose() {
    this.transport++;
    this.disposed = true; this.playing = false; cancelAnimationFrame(this.raf); clearInterval(this.timer);
    this.stopVoices(); this.bed.dispose(); this.narration.disconnect(); this.engine?.dispose(); this.buffers.clear();
  }
}
