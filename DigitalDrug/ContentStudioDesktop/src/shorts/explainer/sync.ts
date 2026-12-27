import { analyzeVoice, type Track } from './voice.ts';
import type { Recording } from '../../core/model.ts';
import type { ExplainerScene } from './script.ts';

type Span = { start: number; end: number };
export type SpokenScene = ExplainerScene & { voice?: Track; highlights?: Span[]; speech?: Span[] };
const tokens = (value: string) => value.trim().split(/\s+/).filter(Boolean);
const key = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function distribute(count: number, spans: Span[]) {
  const duration = spans.reduce((sum, s) => sum + s.end - s.start, 0);
  let offset = 0,
    index = 0;
  function at(position: number, end: boolean) {
    while (index < spans.length - 1) {
      const length = spans[index].end - spans[index].start;
      if (position < offset + length || (end && position === offset + length)) break;
      offset += length;
      index++;
    }
    return Math.min(spans[index].end, spans[index].start + position - offset);
  }
  return Array.from({ length: count }, (_, i) => ({
    start: at((duration * i) / count, false),
    end: at((duration * (i + 1)) / count, true),
  }));
}

// Estimate only when the source lacks a matching transcript. Measure the
// unmixed voice in 20 ms windows so nature sounds cannot fill its pauses.
function speechWindows(channels: Float32Array[], rate: number) {
  const hop = Math.round(rate * 0.02),
    powers: number[] = [];
  let peak = 0;
  for (let i = 0; i < channels[0].length; i += hop) {
    let power = 0;
    for (const channel of channels)
      for (let j = i; j < Math.min(channel.length, i + hop); j++) power += channel[j] ** 2;
    powers.push(power);
    peak = Math.max(peak, power);
  }
  const windows: Span[] = [];
  powers.forEach((power, i) => {
    if (power <= peak * 0.001) return;
    const start = (i * hop) / rate,
      end = Math.min(channels[0].length, (i + 1) * hop) / rate;
    const last = windows.at(-1);
    if (last && start - last.end < 0.12) last.end = end;
    else windows.push({ start, end });
  });
  return windows;
}

export function syncReel(
  scenes: ExplainerScene[],
  voice: Pick<Recording, 'words' | 'cues'>,
  channels: Float32Array[],
  rate: number,
) {
  const duration = channels[0].length / rate;
  const parts = scenes.map((s) => tokens(s.caption));
  const script = parts.flat();
  const words = voice.words ?? [];
  const matches = (text: string[]) =>
    text.length === script.length && text.every((w, i) => key(w) === key(script[i]));
  const valid = (spans: Span[]) =>
    spans.every(
      (s, i) =>
        s.start >= 0 && s.end > s.start && s.end <= duration + 0.05 && (!i || s.start >= spans[i - 1].end),
    );
  let mode = 'Word timestamps';
  let pauses: Span[] | undefined;
  let timing: Span[];
  if (!script.length || parts.some((row) => !row.length)) return { mode: 'Manual scene timing', scenes };
  if (matches(words.map((w) => w.word)) && valid(words)) timing = words;
  else if (matches(voice.cues.flatMap((c) => tokens(c.text))) && valid(voice.cues)) {
    mode = 'Caption cues · estimated words';
    timing = voice.cues.flatMap((c) => distribute(tokens(c.text).length, [c]));
  } else {
    mode = 'Audio estimate · check script against narration';
    pauses = speechWindows(channels, rate);
    if (!pauses.length) return { mode: 'Manual timing · no speech detected', scenes };
    timing = distribute(script.length, pauses);
  }
  let cursor = 0;
  const rows = parts.map((row) => {
    const group = timing.slice(cursor, cursor + row.length);
    cursor += row.length;
    return group;
  });
  const track = { frames: analyzeVoice(channels, rate), exact: mode === 'Word timestamps', matched: !pauses };
  const timed: SpokenScene[] = scenes.map((s, i) => {
    const start = i ? rows[i][0].start : 0,
      end = rows[i + 1]?.[0].start ?? duration;
    return { ...s, start, end, duration: end - start, highlights: rows[i], speech: pauses, voice: track };
  });
  return { mode, scenes: timed };
}
