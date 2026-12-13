import { chakraProgram, chakraToneEvents, defaultChakraJourney, RITUAL_GUIDES } from './chakraJourney.ts';
import { momentAt, type ChakraBlock, type LiveSession, type Timeline } from './model.ts';
import { cueEvents, type MantraSchedule } from './soundPlan.ts';

export function queuedChakra(timeline: Timeline, time: number) {
  const span = momentAt(timeline, time), block = timeline.session.blocks[span.block];
  if (block.kind !== 'chakra') return null;
  return { block, time: Math.max(0, Math.min(block.seconds - .00001, time - span.start)) };
}
export function chakraPlaybackCues(timeline: Timeline, elapsed: number, stopAt = Infinity) {
  const cues: { key: string; block: ChakraBlock; time: number }[] = [];
  const pass = Math.floor(elapsed / timeline.duration);
  for (let p = pass; p <= pass + 1; p++) {
    if (!timeline.session.loop && p > 0) continue;
    for (const span of timeline.spans) {
      const block = timeline.session.blocks[span.block];
      if (block.kind !== 'chakra') continue;
      const start = p * timeline.duration + span.start, end = Math.min(p * timeline.duration + span.end, stopAt);
      if (start >= stopAt || start > elapsed + 3 || end <= elapsed) continue;
      cues.push({ key: p + ':' + block.id, block: end < start + block.seconds ? { ...block, seconds: end - start } : block, time: elapsed - start });
    }
  }
  return cues;
}
export function narrationOutsideChakra(timeline: Timeline, elapsed: number, clock: number, schedule: Pick<MantraSchedule, 'interval' | 'atStart'>, durations: number[]) {
  return cueEvents(clock, schedule.interval, schedule.atStart, durations.length).flatMap(event => {
    const start = elapsed + event.at - clock, pass = Math.floor(start / timeline.duration);
    if (start < 0 || (!timeline.session.loop && start >= timeline.duration)) return [];
    const local = start - pass * timeline.duration;
    if (queuedChakra(timeline, local)) return [];
    let end = start + durations[event.index];
    for (let p = pass; p <= pass + 1; p++) for (const span of timeline.spans) {
      const at = p * timeline.duration + span.start;
      if (timeline.session.blocks[span.block].kind === 'chakra' && at > start) end = Math.min(end, at);
    }
    if (!timeline.session.loop) end = Math.min(end, timeline.duration);
    return end > start ? [{ ...event, duration: end - start, release: .25 }] : [];
  });
}
export function chakraBlockSession(session: LiveSession, block: ChakraBlock): LiveSession {
  return { ...session, narration: false, chakraJourney: block.journey, chakraCues: block.tones };
}
export function convertChakraToQueue(session: LiveSession): LiveSession {
  if (!session.chakraJourney.enabled) return session;
  if (session.blocks.length !== 1 || session.blocks[0].kind !== 'ambient') throw new Error('Save this legacy journey first. Use a single ambient block to convert its full-session chakra settings.');
  const original = session.blocks[0];
  const journey = { ...chakraProgram(session.chakraJourney.mode ?? 'ambient'), ...session.chakraJourney, form: session.chakraJourney.form ?? 'classic' };
  const block: ChakraBlock = { ...original, kind: 'chakra', journey, tones: { ...session.chakraCues, sounds: [...session.chakraCues.sounds] } };
  return { ...session, chakraJourney: defaultChakraJourney(), chakraCues: { ...session.chakraCues, enabled: false }, blocks: [block] };
}
// Never pre-schedule audio beyond the segment; guide clips also stop at its end.
export function segmentToneEvents(block: ChakraBlock, time: number) {
  return chakraToneEvents(time, block.tones.interval, block.journey)
    .filter(e => e.at >= 0 && e.at < block.seconds)
    .map(e => ({ ...e, duration: Math.min(e.duration ?? 20, block.seconds - e.at) }));
}
export function segmentGuideEvents(block: ChakraBlock, time: number, durations: number[]) {
  if (block.journey.mode !== 'guided' || !block.journey.voice) return [];
  return RITUAL_GUIDES.map((g, index) => ({ slot: index, index, at: g.at, release: .25, duration: Math.min(durations[index] ?? 0, block.seconds - g.at) }))
    .filter(e => e.duration > 0 && e.at < block.seconds && e.at <= time + 3 && e.at + e.duration > time);
}
