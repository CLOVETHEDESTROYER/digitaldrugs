import { practiceForCycle } from './model';
import { LivePractice } from './LivePractice';
import { LiveQuality } from './adaptive';
import { blendVisuals, transitionColors } from '../core/liveTransition';
import { restoreVisualDesign } from '../core/visualDesign';
import { audioContext, decode } from '../core/audio';
import { captionAt, type Recording } from '../core/model';
import { StudioRenderer } from '../core/renderer';
import { createAmbience } from './ambience';
import { TimedClips } from './timedClips';
import { ChakraJourneyRenderer } from './ChakraJourneyRenderer';
import { prepareChakraSegments, type ChakraSegmentAudio } from './chakraSegmentAudio';
import { chakraBlockSession, chakraPlaybackCues, queuedChakra, narrationOutsideChakra } from './chakraSegments';
import { chakraJourneyMoment } from './chakraJourney';
import { CHAKRAS } from './soundPlan';
import { drawLive, PHASE_LABELS } from './draw';
import { queuedStory } from './storyPlayback';
import { storyAt } from '../core/storyTimeline';
import { compileTimeline, momentAt, nextBoundary, parseSession, resumePoint, type ChakraBlock, type LiveCommand, type LiveSession, type LiveState, type Timeline } from './model';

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
  private fps?: number;
  private quality = new LiveQuality();
  private appliedScale = 1;
  private energy = 0;
  private backgroundFade?: { frame: HTMLCanvasElement; start: number; duration: number; from: string };
  private lastReport = 0;
  private engine?: StudioRenderer;
  private practice?: LivePractice;
  private practiceKey?: string;
  private visual = '';
  private pending: { at: number; target: number } | null = null;
  private disposed = false;
  private transport = 0;
  private timedMantras?: TimedClips;
  private paintedBlock?: { id: string; kind: string };
  private transitionFrame?: HTMLCanvasElement;
  private transitionStartedAt = 0;
  private constructor(private canvas: HTMLCanvasElement, readonly timeline: Timeline, private library: Recording[], private buffers: Map<string, AudioBuffer>, private bed: Awaited<ReturnType<typeof createAmbience>>, private publish: (state: LiveState) => void, private journey?: ChakraJourneyRenderer, private segmentAudio?: ChakraSegmentAudio) {
    this.narration.gain.value = timeline.session.narration ? .7 : 0; this.narration.connect(this.bed.output.input);
    const schedule = timeline.session.mantraSchedule;
    if (segmentAudio) this.bed.guardChakra((clock, durations) => narrationOutsideChakra(timeline, this.elapsed(), clock, timeline.session.chakraCues, durations));
    if (schedule.mode === 'interval') this.timedMantras = new TimedClips(this.context, this.narration, schedule.recordings.map(id => buffers.get(id)!), schedule.interval, schedule.atStart, 1, false,
      timeline.session.blocks.some(b => b.kind === 'chakra') ? clock => narrationOutsideChakra(timeline, this.elapsed(), clock, schedule, schedule.recordings.map(id => buffers.get(id)!.duration)) : undefined);
    canvas.width = 720; canvas.height = 1280;
    this.draw(); this.report('ready');
    this.timer = window.setInterval(() => {
      if (!this.playing) return;
      try { this.advance(); if (this.playing) { this.syncAudio(true); this.schedule(); this.report(); } }
      catch (error) { this.pause(); this.report('error', String(error)); }
    }, 100);
  }
  static async prepare(canvas: HTMLCanvasElement, input: LiveSession, library: Recording[], publish: (state: LiveState) => void) {
    const session = parseSession(input);
    const ids = [...new Set([...session.blocks.filter(b => (b.kind === 'mantra' || b.kind === 'story')).map(b => b.recordingId), ...(session.mantraSchedule.mode === 'interval' ? session.mantraSchedule.recordings : [])])];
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
    if (session.mantraSchedule.mode === 'interval') for (const id of session.mantraSchedule.recordings) {
      if (lengths[id] > session.mantraSchedule.interval) throw new Error('A selected mantra is longer than the repeat interval. Increase minutes between mantras so each recording can finish.');
    }
    const chakraBlocks = session.blocks.filter((b): b is ChakraBlock => b.kind === 'chakra');
    const bed = await createAmbience(audioContext(), session.settings, session.natureRotation, session.chakraCues, session.chakraJourney, Math.max(0, ...chakraBlocks.map(b => b.tones.volume)));
    let journey: ChakraJourneyRenderer | undefined, segmentAudio: ChakraSegmentAudio | undefined;
    try {
      journey = session.chakraJourney.enabled || chakraBlocks.length ? await ChakraJourneyRenderer.load() : undefined;
      segmentAudio = chakraBlocks.length ? await prepareChakraSegments(audioContext(), chakraBlocks, bed.chakraBudget, bed.output.input) : undefined;
      return new LiveRuntime(canvas, timeline, library, buffers, bed, publish, journey, segmentAudio);
    }
    catch (error) { segmentAudio?.dispose(); journey?.dispose(); bed.dispose(); throw error; }
  }
  private visualTime() { return this.visualPosition + (this.playing ? this.context.currentTime - this.visualStartedAt : 0); }
  private elapsed() { return this.position + (this.playing ? this.context.currentTime - this.startedAt : 0); }
  private time(raw = this.elapsed()) { return this.timeline.session.loop ? raw % this.timeline.duration : Math.min(raw, this.timeline.duration - .00001); }
  private syncAudio(playing: boolean) {
    const segment = queuedChakra(this.timeline, this.time());
    this.segmentAudio?.sync(chakraPlaybackCues(this.timeline, this.elapsed(), this.pending?.at), playing);
    this.segmentAudio?.setLevel(playing ? this.timeline.session.ambientLevel : 0);
    this.bed.sync(this.visualTime(), playing, { suppressChakra: !!segment, duck: !!segment && !!this.segmentAudio?.speaking(segment.block, segment.time) });
    this.bed.setLevel(playing ? this.timeline.session.ambientLevel : 0);
  }
  private stopVoices(stopTimed = true) {
    if (stopTimed) this.timedMantras?.stop();
    for (const { node } of this.voices.values()) { node.onended = null; node.stop(); node.disconnect(); }
    this.voices.clear();
  }
  private schedule() {
    if (!this.playing) return;
    if (this.timedMantras) { this.timedMantras.sync(this.visualTime(), !queuedChakra(this.timeline, this.time())); return; }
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
      const pending = this.pending; this.pending = null; this.stopVoices(false);
      this.position = pending.target; this.startedAt = this.context.currentTime;
    }
    if (!this.timeline.session.loop && this.elapsed() >= this.timeline.duration) {
      this.visualPosition = this.visualTime();
      this.playing = false; this.position = this.timeline.duration; this.finished = true; this.natural = true;
      this.stopVoices(); this.syncAudio(false); cancelAnimationFrame(this.raf); this.draw(); this.report('finished');
    }
  }
  async play() {
    if (this.playing || this.disposed) return;
    const ticket = ++this.transport;
    await this.context.resume();
    if (this.disposed || ticket !== this.transport) return;
    if (this.finished) { this.beatInfoStartedAt = 0; this.engine?.dispose(); this.engine = undefined; this.transitionFrame = undefined; this.backgroundFade = undefined; this.energy = 0; this.paintedBlock = undefined; this.visualPosition = 0; this.position = 0; this.finished = false; }
    this.visualStartedAt = this.context.currentTime;
    this.startedAt = this.context.currentTime; this.playing = true; this.natural = false; this.fps = undefined; this.quality.resume();
    const period = 1000 / 30;
    let lastFrame = 0, nextFrame = 0, frames = 0, sampleStart = performance.now();
    this.syncAudio(true); this.schedule(); this.report();
    const tick = (now: number) => {
      if (!this.playing || this.disposed) return;
      try {
        this.advance();
        if (!this.playing) return;
        // Preserve the 30 fps clock across late callbacks and skip missed slots.
        if (now + 1 >= nextFrame) {
          this.draw(lastFrame ? Math.min(.1, (now - lastFrame) / 1000) : 1 / 30);
          lastFrame = now;
          if (!nextFrame) nextFrame = now;
          nextFrame += (Math.floor((now + 1 - nextFrame) / period) + 1) * period;
          frames++;
        }
        if (now - sampleStart >= 2000) {
          this.fps = Math.round(frames * 1000 / (now - sampleStart));
          if (this.timeline.session.adaptive !== false) {
            this.quality.sample(this.fps, !!(this.engine?.rotating || this.transitionFrame || this.backgroundFade));
          }
          frames = 0;
          sampleStart = now;
        }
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
    this.stopVoices(); this.syncAudio(false); cancelAnimationFrame(this.raf); this.draw(); this.report('paused');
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
      const running = this.playing; this.pause(); this.beatInfoStartedAt = 0; this.engine?.dispose(); this.engine = undefined; this.transitionFrame = undefined; this.backgroundFade = undefined; this.energy = 0; this.paintedBlock = undefined; this.visualPosition = 0; this.position = 0; this.finished = false; this.draw(); this.report('ready');
      if (running) await this.play();
      return;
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
      this.advance(); this.syncAudio(this.playing); this.schedule(); this.report();
    }
    if (command.type === 'narration') { this.timeline.session.narration = command.value; this.narration.gain.setTargetAtTime(command.value ? .7 : 0, this.context.currentTime, .035); }
    if (command.type === 'ambience') { this.timeline.session.ambientLevel = command.value; this.bed.setLevel(this.playing ? command.value : 0); this.segmentAudio?.setLevel(this.playing ? command.value : 0); }
    if (command.type === 'beatInfo') { this.timeline.session.beatInfo = command.value; this.beatInfoStartedAt = this.visualTime(); }
    if (command.type === 'guides') this.timeline.session.guides = command.value;
    if (command.type === 'layout') this.timeline.session.layout = command.value;
    this.draw(); this.report();
  }
  private draw(delta = 1 / 30) {
    const raw = this.elapsed(), time = this.time(raw), span = momentAt(this.timeline, time);
    const block = this.timeline.session.blocks[span.block];
    const pass = this.timeline.session.loop ? Math.floor(raw / this.timeline.duration) : 0;
    const cycle = block.kind === 'ambient' && block.rotateCodes
      ? pass * (block.seconds / 30) + Math.floor((time - span.start) / 30) : 0;
    const key = block.kind === 'ambient' && block.quantum ? JSON.stringify([block.id, cycle]) : undefined;
    const switching = key !== this.practiceKey;
    if (switching) {
      const settings = block.kind === 'ambient' ? practiceForCycle(block, cycle) : undefined;
      this.practice = settings ? new LivePractice(settings, this.timeline.session) : undefined;
    }
    const changed = Boolean(key) !== Boolean(this.practiceKey);
    this.practiceKey = key;
    if (this.paintedBlock && (this.paintedBlock.id !== block.id || switching)) {
      this.backgroundFade = undefined;
      if (this.playing && (switching || this.paintedBlock.kind === 'chakra' || block.kind === 'chakra')) {
        this.transitionFrame = document.createElement('canvas');
        this.transitionFrame.width = this.canvas.width; this.transitionFrame.height = this.canvas.height;
        this.transitionFrame.getContext('2d')!.drawImage(this.canvas, 0, 0);
        this.transitionStartedAt = this.visualTime();
      } else this.transitionFrame = undefined;
    }
    this.paintedBlock = { id: block.id, kind: block.kind };
    this.paint(delta, time, changed);
    if (this.transitionFrame) {
      const p = Math.min(1, Math.max(0, (this.visualTime() - this.transitionStartedAt) / .8));
      const ctx = this.canvas.getContext('2d')!;
      ctx.save(); ctx.globalAlpha = 1 - p * p * (3 - 2 * p); ctx.drawImage(this.transitionFrame, 0, 0); ctx.restore();
      if (p === 1) this.transitionFrame = undefined;
    }
  }
  private paint(delta: number, time: number, changed: boolean) {
    const segment = queuedChakra(this.timeline, time);
    if (this.journey && segment) {
      this.engine?.dispose(); this.engine = undefined; this.backgroundFade = undefined;
      this.journey.draw(this.canvas, segment.time, chakraBlockSession(this.timeline.session, segment.block), this.playing, id => this.segmentAudio!.duration(segment.block, id), this.finished, this.quality.scale);
      return;
    }
    if (this.journey && this.timeline.session.chakraJourney.enabled) {
      this.journey.draw(this.canvas, this.finished && this.timeline.session.chakraJourney.mode === 'guided' ? 1199.999 : this.visualTime(), this.timeline.session, this.playing, id => this.bed.chakraDuration(id), this.finished, this.quality.scale);
      return;
    }
    const span = momentAt(this.timeline, time), block = this.timeline.session.blocks[span.block];
    const story = queuedStory(this.timeline.session, span, time, this.library);
    const quantum = block.kind === 'ambient' ? block.quantum : undefined;
    const visual = quantum ? 'cinematic-body' : this.timeline.session.settings.rotation.enabled ? this.timeline.session.settings.visual : block.visual;
    if (this.playing && this.engine && !this.transitionFrame && (this.visual !== visual || this.appliedScale !== this.quality.scale)) {
      // Retain only the outgoing pixels. A queue change never needs another
      // running WebGL context, and the new captions are drawn above the fade.
      const frame = document.createElement('canvas');
      frame.width = this.canvas.width;
      frame.height = this.canvas.height;
      frame.getContext('2d')!.drawImage(this.engine.output, 0, 0);
      this.backgroundFade = { frame, start: this.visualTime(), duration: this.visual === visual ? .35 : 1.2, from: this.visual };
    }
    this.appliedScale = this.quality.scale;
    if (changed || this.visual !== visual || !this.engine) {
      this.engine?.dispose(); this.visual = visual;
      const placeholder: Recording = { id: 'live', title: this.timeline.session.name, subtitle: '', category: 'LIVE', fileName: '', timing: 'timed', cues: [] };
      this.engine = new StudioRenderer(720, 1280, placeholder, { ...this.timeline.session.settings, visual: this.visual,
        rotation: quantum ? { ...this.timeline.session.settings.rotation, enabled: false } : this.timeline.session.settings.rotation });
    }
    const left = new Uint8Array(1024), right = new Uint8Array(1024);
    this.bed.left.getByteTimeDomainData(left); this.bed.right.getByteTimeDomainData(right);
    const power = (channel: Uint8Array) => channel.reduce((sum, value) => sum + (value - 128) ** 2, 0);
    const leftPower = power(left), rightPower = power(right);
    const waveform = leftPower >= rightPower ? left : right;
    const response = this.timeline.session.settings.visualDesign?.response ?? .65;
    const target = Math.min(1, Math.sqrt(Math.max(leftPower, rightPower) / waveform.length) * response / 28);
    if (this.playing) this.energy += (target - this.energy) * (1 - Math.exp(-delta * 4));
    const flow = this.timeline.session.transition !== 'dissolve' && this.timeline.session.settings.visualDesign?.movement !== 0;
    const practice = this.practice?.at(time - span.start, this.appliedScale);
    const base = this.engine.render(time, null, {
      cinematicFrame: practice?.frame,
      drawText: false, story: story ?? undefined, visualTime: this.visualTime(), delta,
      levels: { timeByteArray: waveform, timeByteArrayL: left, timeByteArrayR: right },
      live: { scale: this.appliedScale, flow, energy: this.energy },
    });
    const ctx = this.canvas.getContext('2d', { alpha: false })!;
    const fade = this.backgroundFade;
    if (fade) {
      const p = Math.min(1, Math.max(0, (this.visualTime() - fade.start) / fade.duration));
      const blend = p * p * (3 - 2 * p);
      if (flow && fade.from !== visual) {
        blendVisuals(ctx, fade.frame, base, blend, this.energy,
          ...transitionColors(fade.from, visual, restoreVisualDesign(this.timeline.session.settings.visualDesign)));
      } else {
        ctx.drawImage(fade.frame, 0, 0);
        ctx.globalAlpha = blend;
        ctx.drawImage(base, 0, 0);
        ctx.globalAlpha = 1;
      }
      if (p === 1) this.backgroundFade = undefined;
    } else ctx.drawImage(base, 0, 0);
    const recording = (block.kind === 'mantra' || block.kind === 'story') ? this.library.find(r => r.id === block.recordingId) : null;
    let timed;
    if (this.timedMantras && this.playing && this.timeline.session.narration) {
      const schedule = this.timeline.session.mantraSchedule, clock = this.visualTime();
      const slot = Math.floor(clock / schedule.interval), first = schedule.atStart ? 0 : 1;
      const id = schedule.recordings[(slot - first) % schedule.recordings.length];
      const item = slot >= first ? this.library.find(r => r.id === id) : null;
      const offset = clock - slot * schedule.interval;
      if (item && offset < this.buffers.get(id)!.duration) timed = { title: item.title, caption: this.timeline.session.settings.captions ? captionAt(item.cues, offset) : '' };
    }
    if (!timed) practice?.paint(ctx);
    const caption = timed ? timed.caption : story ? story.caption : block.kind === 'reflection' ? block.prompt : this.timeline.session.settings.captions && this.timeline.session.mantraSchedule.mode === 'queue' && recording && span.phase === 'mantra' ? captionAt(recording.cues, time - span.start) : '';
    drawLive(this.canvas, this.timeline, span, time, { timed, illustrated: !!story && !!storyAt(story.recording, story.time, this.timeline.session.settings.storyScenes !== false), popupTime: this.visualTime() - this.beatInfoStartedAt, active: this.playing && !this.natural, natural: this.natural, caption, session: this.timeline.session, finished: this.finished });
  }
  report(status?: LiveState['status'], message?: string) {
    const time = this.time(), span = momentAt(this.timeline, time);
    const segment = queuedChakra(this.timeline, time);
    const journey = segment ? chakraJourneyMoment(segment.time, segment.block.tones.interval, segment.block.journey) : this.timeline.session.chakraJourney.enabled ? chakraJourneyMoment(this.visualTime(), this.timeline.session.chakraCues.interval, this.timeline.session.chakraJourney) : null;
    const ambient = this.timeline.session.blocks[span.block].kind === 'ambient';
    const visualStatus = this.transitionFrame || this.backgroundFade ? 'Blending visuals' : this.engine?.rotationStatus;
    this.publish({ renderScale: this.quality.scale, visualStatus, fps: this.fps, peaks: this.playing ? this.bed.output.meters() : [-90, -90], chakra: journey?.id, chakraStep: journey?.step, ...this.bed.state(this.visualTime()), ...(segment ? { chakraNextIn: journey!.remaining } : {}), mantraNextIn: this.timedMantras && !segment ? this.timeline.session.mantraSchedule.interval - this.visualTime() % this.timeline.session.mantraSchedule.interval : 0, controlRevision: this.controlRevision, status: status ?? (this.finished ? 'finished' : this.playing ? 'playing' : 'paused'), time: this.finished ? this.timeline.duration : time, duration: this.timeline.duration, block: span.block, title: this.practice?.title ?? this.timeline.titles[span.block], phase: journey ? (this.finished ? 'Ritual complete' : journey.stage !== 'chakra' ? journey.stage === 'opening' ? 'Settle in' : journey.stage === 'integration' ? 'Whole-body awareness' : 'Return gently' : this.playing ? CHAKRAS[journey.index].title : 'Paused · ' + CHAKRAS[journey.index].title) : this.natural ? (ambient ? 'Paused' : 'Breathe naturally') : PHASE_LABELS[span.phase], countdown: this.playing && !ambient ? Math.max(1, Math.ceil(segment ? journey!.remaining : span.end - time)) : 0, cycle: span.cycle, pendingNext: !!this.pending, narration: this.timeline.session.narration, beatInfo: this.timeline.session.beatInfo, ambientLevel: this.timeline.session.ambientLevel, message: message ?? (this.pending ? 'Next queued: finishing the current repetition, breathing cycle or chakra section.' : this.playing ? 'Session running · clean output ready to capture.' : this.finished ? 'Session complete.' : segment ? 'Chakra practice paused. Resume continues from the same point.' : ambient ? 'Relaxation paused. Resume to continue the soundscape.' : 'Breathe naturally. Resume starts breathing cycles with an inhale.'), loopCount: Math.floor(this.elapsed() / this.timeline.duration) });
  }
  dispose() {
    this.transport++;
    this.disposed = true; this.playing = false; cancelAnimationFrame(this.raf); clearInterval(this.timer);
    this.stopVoices(); this.segmentAudio?.dispose(); this.bed.dispose(); this.narration.disconnect(); this.engine?.dispose(); this.journey?.dispose(); this.backgroundFade = undefined; this.buffers.clear(); this.transitionFrame = undefined;
  }
}
