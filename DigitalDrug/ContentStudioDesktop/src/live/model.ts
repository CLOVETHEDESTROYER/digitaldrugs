import { QUANTUM_PRESETS, defaultQuantum, quantumSequence, restoreQuantum, validQuantumDigits, type QuantumSettings } from '../shorts/quantum.ts';
import { chakraProgram, defaultChakraJourney, parseChakraJourney, type ChakraJourney } from './chakraJourney.ts';
import { CHAKRAS, defaultNatureRotation, defaultChakraCues, defaultMantraSchedule, parseNatureRotation, parseChakraCues, parseMantraSchedule, type NatureRotation, type ChakraCues, type MantraSchedule } from './soundPlan.ts';
import { DEFAULT_SETTINGS, restoreSettings, type Recording, type Settings } from '../core/model.ts';

export const RHYTHMS = {
  equal: { title: 'Gentle · 4 in / 4 out', timings: [4, 0, 4, 0] },
  release: { title: 'Longer exhale · 4 in / 6 out', timings: [4, 0, 6, 0] },
  box: { title: 'Box · 4 / 4 / 4 / 4', timings: [4, 4, 4, 4] },
  custom: { title: 'Custom pacing', timings: [4, 0, 6, 0] },
} as const;
export type Rhythm = keyof typeof RHYTHMS;
type Base = { id: string; visual: string };
export type MantraBlock = Base & { kind: 'mantra'; recordingId: string; repeats: number; rest: number };
export type BreathBlock = Base & { kind: 'breathing'; preset: Rhythm; cycles: number; inhale: number; hold: number; exhale: number; pause: number };
export type ReflectionBlock = Base & { kind: 'reflection'; prompt: string; seconds: number };
export type StoryBlock = Omit<MantraBlock, 'kind'> & { kind: 'story' };
export type AmbientBlock = Base & { kind: 'ambient'; seconds: number; quantum?: QuantumSettings; rotateCodes?: boolean };
export type ChakraBlock = Base & { kind: 'chakra'; seconds: number; journey: ChakraJourney; tones: ChakraCues };
export type LiveBlock = MantraBlock | StoryBlock | BreathBlock | ReflectionBlock | AmbientBlock | ChakraBlock;
export type LiveSession = { adaptive?: boolean; transition?: 'flow' | 'dissolve'; chakraJourney: ChakraJourney; natureRotation: NatureRotation; chakraCues: ChakraCues; mantraSchedule: MantraSchedule; schemaVersion: 1; name: string; loop: boolean; narration: boolean; beatInfo: boolean; ambientLevel: number; guides: boolean; layout: { right: number; bottom: number }; settings: Settings; blocks: LiveBlock[] };
export type Phase = 'settle' | 'inhale' | 'hold' | 'exhale' | 'pause' | 'finish' | 'mantra' | 'rest' | 'reflection' | 'ambient' | 'chakra';
export type Span = { start: number; end: number; block: number; phase: Phase; cycle: number; cycleStart: number; cycleEnd: number; repeat: number };
export type Timeline = { session: LiveSession; spans: Span[]; starts: number[]; duration: number; titles: string[] };
export type LiveCommand = ({ type: 'play' | 'pause' | 'toggle' | 'restart' | 'next' | 'natural' } | { type: 'beatInfo'; value: boolean } | { type: 'narration'; value: boolean } | { type: 'ambience'; value: number } | { type: 'guides'; value: boolean } | { type: 'layout'; value: { right: number; bottom: number } }) & { controlRevision?: number };
export type LiveState = { renderScale?: number; visualStatus?: string; fps?: number; peaks?: [number, number]; chakra?: string; chakraStep?: number; nature?: string; nextNature?: string; natureChangeIn?: number; natureTransition?: boolean; chakraNextIn?: number; mantraNextIn?: number; controlRevision: number; status: 'closed' | 'preparing' | 'ready' | 'playing' | 'paused' | 'finished' | 'error'; time: number; duration: number; block: number; title: string; phase: string; countdown: number; cycle: number; pendingNext: boolean; narration: boolean; beatInfo: boolean; ambientLevel: number; message: string; loopCount: number };
export const CLOSED_STATE: LiveState = { controlRevision: 0, status: 'closed', time: 0, duration: 0, block: 0, title: '', phase: 'Breathe naturally', countdown: 0, cycle: 0, pendingNext: false, narration: false, beatInfo: false, ambientLevel: 0.7, message: 'Prepare a session to open the clean output.', loopCount: 0 };
const uid = () => crypto.randomUUID();
export function practiceForCycle(block: AmbientBlock, cycle: number) {
  const initial = block.quantum;
  if (!initial || !block.rotateCodes) return initial;
  const start = QUANTUM_PRESETS.findIndex(item => item.id === initial.presetId);
  if (start < 0 || cycle % QUANTUM_PRESETS.length === 0) return initial;
  const preset = QUANTUM_PRESETS[(start + cycle) % QUANTUM_PRESETS.length];
  return { ...initial, presetId: preset.id, intention: preset.intention };
}

export function quantumBlock(): AmbientBlock {
  return { id: uid(), kind: 'ambient', visual: 'cinematic-body', seconds: 180,
    quantum: { ...defaultQuantum(), visual: 'cinematic-body', focus: 'chest' } };
}
export function newBlock(kind: LiveBlock['kind'], recordingId = 'abundance', visual = kind === 'breathing' ? 'zenwave-space-4' : DEFAULT_SETTINGS.visual): LiveBlock {
  if (kind === 'chakra') return { id: uid(), kind, visual, seconds: 1200, journey: chakraProgram(), tones: { enabled: true, atStart: true, interval: 120, volume: .2, sounds: CHAKRAS.map(c => c.id) } };
  if (kind === 'story') return { id: uid(), kind, recordingId, visual: 'three-emerald-spiral', repeats: 1, rest: 0 };
  if (kind === 'mantra') return { id: uid(), kind, recordingId, visual, repeats: 3, rest: 10 };
  if (kind === 'ambient') return { id: uid(), kind, visual, seconds: 3600 };
  if (kind === 'reflection') return { id: uid(), kind, visual, prompt: 'What are you making space for today?', seconds: 30 };
  return { id: uid(), kind, visual, preset: 'equal', cycles: 6, inhale: 4, hold: 0, exhale: 4, pause: 0 };
}
export function starterSession(): LiveSession {
  return { chakraJourney: defaultChakraJourney(), natureRotation: defaultNatureRotation(), chakraCues: defaultChakraCues(), mantraSchedule: defaultMantraSchedule(), schemaVersion: 1, name: 'Breathe & manifest', loop: true, narration: false, beatInfo: false, ambientLevel: 0.7, guides: false, layout: { right: 8, bottom: 12 },
    settings: { ...DEFAULT_SETTINGS, length: 'full', shape: 'portrait' },
    blocks: [newBlock('breathing'), newBlock('mantra'), newBlock('reflection'), newBlock('mantra', 'love')],
  };
}
export function applyRhythm(block: BreathBlock, preset: Rhythm): BreathBlock {
  const [inhale, hold, exhale, pause] = RHYTHMS[preset].timings;
  return { ...block, preset, inhale, hold, exhale, pause };
}
function number(value: unknown, min: number, max: number, integer = true): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) throw new Error('Session contains an invalid duration or level.');
  return value;
}
function text(value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error('Session contains an invalid name or prompt.');
  return value.trim();
}
function boolean(value: unknown): boolean { if (typeof value !== 'boolean') throw new Error('Invalid session switch.'); return value; }
export function parseSession(input: unknown): LiveSession {
  if (!input || typeof input !== 'object') throw new Error('Choose a ZenWave LIVE session JSON file.');
  const raw = input as Record<string, unknown>;
  if (raw.schemaVersion !== 1 || !Array.isArray(raw.blocks) || raw.blocks.length < 1 || raw.blocks.length > 30) throw new Error('Use a version 1 session with 1–30 blocks.');
  if (!raw.settings || typeof raw.settings !== 'object') throw new Error('Session audio settings are missing.');
  const settings = restoreSettings(raw.settings);
  const blocks: LiveBlock[] = raw.blocks.map(item => {
    if (!item || typeof item !== 'object') throw new Error('Invalid session block.');
    const b = item as Record<string, unknown>;
    const base = { id: text(b.id, 80), visual: text(b.visual, 100) };
    if (b.kind === 'chakra') {
      const journey = parseChakraJourney(b.journey), tones = parseChakraCues(b.tones), seconds = number(b.seconds, 5, 3600);
      if (!journey.enabled || !journey.mode || !tones.enabled || !tones.atStart || tones.sounds.length !== 7 || tones.interval < 20 || tones.interval > 180) throw new Error('A chakra segment needs a mode and all seven tones, with 20–180 seconds per chakra.');
      if (journey.mode === 'guided' && seconds !== 1200) throw new Error('A guided chakra segment lasts 20 minutes, including its opening and closing.');
      return { ...base, kind: 'chakra', journey, tones, seconds };
    }
    if ((b.kind === 'mantra' || b.kind === 'story')) return { ...base, kind: b.kind, recordingId: text(b.recordingId, 120), repeats: number(b.repeats, 1, 20), rest: number(b.rest, 0, 60) };
    if (b.kind === 'ambient' && b.quantum !== undefined) {
      const quantum = restoreQuantum(b.quantum);
      if (!validQuantumDigits(quantumSequence(quantum))) throw new Error('Enter 1–16 digits for the Quantum Codes block.');
      const seconds = number(b.seconds, 30, 3600);
      if (seconds % 30) throw new Error('Quantum Codes blocks use complete 30-second cycles.');
      return { ...base, kind: 'ambient', seconds,
        ...(b.rotateCodes === true && quantum.presetId !== 'custom' ? { rotateCodes: true } : {}),
        visual: 'cinematic-body',
        quantum: { ...quantum, floating: true, visual: 'cinematic-body', guide: 'guided', voice: 'off' } };
    }
    if (b.kind === 'ambient') return { ...base, kind: 'ambient', seconds: number(b.seconds, 5, 3600) };
    if (b.kind === 'reflection') return { ...base, kind: 'reflection', prompt: text(b.prompt, 180), seconds: number(b.seconds, 5, 300) };
    if (b.kind !== 'breathing' || typeof b.preset !== 'string' || !Object.hasOwn(RHYTHMS, b.preset)) throw new Error('Unknown breathing pattern.');
    const result: BreathBlock = { ...base, kind: 'breathing', preset: b.preset as Rhythm, cycles: number(b.cycles, 1, 120), inhale: number(b.inhale, 2, 10), hold: number(b.hold, 0, 8), exhale: number(b.exhale, 2, 10), pause: number(b.pause, 0, 8) };
    if (result.preset !== 'custom' && RHYTHMS[result.preset].timings.some((seconds, i) => seconds !== [result.inhale, result.hold, result.exhale, result.pause][i])) throw new Error('Select Custom pacing to change a named breathing pattern.');
    return result;
  });
  if (new Set(blocks.map(b => b.id)).size !== blocks.length) throw new Error('Session block IDs must be unique.');
  const layout = raw.layout as Record<string, unknown> | undefined;
  if (layout !== undefined && (!layout || typeof layout !== 'object')) throw new Error('Invalid output margins.');
  const chakraJourney = parseChakraJourney(raw.chakraJourney), chakraCues = parseChakraCues(raw.chakraCues);
  if (chakraJourney.enabled && blocks.some(b => b.kind === 'chakra')) throw new Error('Convert the full-session Chakra Journey to a queue segment before mixing chakra blocks.');
  if (chakraJourney.enabled && (!chakraCues.enabled || !chakraCues.atStart || chakraCues.sounds.length !== 7 || chakraCues.interval < 20 || chakraCues.interval > 180 || settings.rotation.enabled)) throw new Error('Chakra Journey needs all seven chakra sounds at session start, 20–180 seconds per chakra, and animation rotation off.');
  if (chakraJourney.enabled && chakraJourney.mode === 'guided' && (blocks.length !== 1 || blocks[0].kind !== 'ambient' || blocks[0].seconds !== 1200)) throw new Error('The guided ritual needs its single 20-minute ambient block. Choose the Guided ritual mode again to restore it.');
  return {
    ...(typeof raw.adaptive === 'boolean' ? { adaptive: raw.adaptive } : {}),
    ...(raw.transition === 'flow' || raw.transition === 'dissolve' ? { transition: raw.transition } : {}),
    chakraJourney, natureRotation: parseNatureRotation(raw.natureRotation), chakraCues, mantraSchedule: parseMantraSchedule(raw.mantraSchedule), schemaVersion: 1, name: text(raw.name, 100), loop: boolean(raw.loop), narration: boolean(raw.narration), beatInfo: raw.beatInfo === undefined ? false : boolean(raw.beatInfo), guides: boolean(raw.guides), layout: layout ? { right: number(layout.right, 0, 35), bottom: number(layout.bottom, 0, 35) } : { right: 8, bottom: 12 }, ambientLevel: number(raw.ambientLevel, 0, 1, false), settings: { ...settings, length: 'full', shape: 'portrait' }, blocks };
}
export function blockTitle(block: LiveBlock, recordings: Recording[]) {
  if (block.kind === 'chakra') return block.journey.mode === 'guided' ? 'Guided Chakra Ritual' : block.journey.mode === 'focus' ? 'Chakra Focus · ' + CHAKRAS.find(c => c.id === block.journey.focus)!.title : 'Ambient Chakra Journey';
  return block.kind === 'ambient' ? (block.quantum ? (block.rotateCodes ? 'Rotate from ' : 'Quantum · ') + quantumSequence(block.quantum) : 'Ambient soundscape') : (block.kind === 'mantra' || block.kind === 'story') ? recordings.find(r => r.id === block.recordingId)?.title ?? 'Missing recording' : block.kind === 'reflection' ? 'Reflection' : RHYTHMS[block.preset].title;
}
export function compileTimeline(session: LiveSession, recordings: Recording[], lengths: Record<string, number>): Timeline {
  session = parseSession(session);
  let cursor = 0;
  const spans: Span[] = [], starts: number[] = [];
  const push = (block: number, phase: Phase, seconds: number, cycle = 0, cycleStart = cursor, cycleEnd = cursor + seconds, repeat = 0) => {
    if (seconds <= 0) return;
    spans.push({ block, phase, start: cursor, end: cursor + seconds, cycle, cycleStart, cycleEnd, repeat }); cursor += seconds;
  };
  session.blocks.forEach((block, i) => {
    starts.push(cursor);
    if (block.kind === 'ambient') push(i, 'ambient', block.seconds);
    if (block.kind === 'chakra') push(i, 'chakra', block.seconds);
    if (block.kind === 'reflection') push(i, 'reflection', block.seconds);
    if ((block.kind === 'mantra' || block.kind === 'story')) {
      const length = lengths[block.recordingId];
      if (!recordings.some(r => r.id === block.recordingId) || !Number.isFinite(length) || length <= 0 || length > 600) throw new Error('A mantra is missing or exceeds the ten-minute recording limit.');
      for (let repeat = 1; repeat <= block.repeats; repeat++) {
        push(i, 'mantra', length, 0, cursor, cursor + length, repeat);
        if (repeat < block.repeats) push(i, 'rest', block.rest, 0, cursor, cursor + block.rest, repeat);
      }
    }
    if (block.kind === 'breathing') {
      push(i, 'settle', 6);
      for (let cycle = 1; cycle <= block.cycles; cycle++) {
        const cycleStart = cursor, cycleEnd = cursor + block.inhale + block.hold + block.exhale + block.pause;
        for (const [phase, seconds] of [['inhale', block.inhale], ['hold', block.hold], ['exhale', block.exhale], ['pause', block.pause]] as const) push(i, phase, seconds, cycle, cycleStart, cycleEnd);
      }
      push(i, 'finish', 4);
    }
  });
  if (cursor > 3600) throw new Error('Keep a complete session to one hour or less; reduce repeats, cycles or blocks.');
  return { session, spans, starts, duration: cursor, titles: session.blocks.map(b => blockTitle(b, recordings)) };
}
export function momentAt(timeline: Timeline, time: number): Span {
  const safe = Math.max(0, Math.min(time, timeline.duration - 0.00001));
  let low = 0, high = timeline.spans.length - 1;
  while (low < high) { const mid = (low + high) >>> 1; if (timeline.spans[mid].end <= safe) low = mid + 1; else high = mid; }
  return timeline.spans[low];
}
export function nextBoundary(timeline: Timeline, time: number): { at: number; target: number } {
  const span = momentAt(timeline, time);
  const block = timeline.session.blocks[span.block];
  const interval = block.kind === 'chakra' ? block.journey.mode === 'guided' ? 120 : block.journey.mode === 'focus' ? block.journey.repeat ?? 60 : block.tones.interval : 0;
  const at = block.kind === 'chakra' ? Math.min(span.end, span.start + (Math.floor((time - span.start) / interval) + 1) * interval) : block.kind === 'breathing' && span.cycle > 0 ? span.cycleEnd : span.phase === 'mantra' ? span.end : time;
  return { at, target: timeline.starts[span.block + 1] ?? timeline.duration };
}
export function resumePoint(timeline: Timeline, time: number) {
  const span = momentAt(timeline, time);
  return timeline.session.blocks[span.block].kind === 'breathing' && span.cycle > 0 ? span.cycleStart : time;
}
export function contentKey(session: LiveSession) {
  const { narration: _n, ambientLevel: _a, guides: _g, beatInfo: _b, layout: _l, ...content } = session;
  return JSON.stringify(content);
}
