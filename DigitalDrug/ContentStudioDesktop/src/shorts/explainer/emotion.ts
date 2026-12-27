import type { SpokenScene } from './sync.ts';
export const moods = {
  auto: 'Follow narration',
  neutral: 'Neutral',
  hope: 'Hopeful',
  reflect: 'Reflective',
  surprise: 'Surprised',
  concern: 'Concerned',
  calm: 'Peaceful',
};
export type Mood = keyof typeof moods;
export type Feeling = Exclude<Mood, 'auto' | 'neutral'>;
export const isFeeling = (v: unknown): v is Feeling =>
  typeof v === 'string' && Object.hasOwn(moods, v) && v !== 'auto' && v !== 'neutral';
const words: Record<Feeling, string[]> = {
  concern:
    'fear afraid worried worry pain hurt hurts difficult hard lost loss alone lonely sad grief sorrow scared anxious struggle struggling broken danger darkness tears heartbroken'.split(
      ' ',
    ),
  hope: 'hope hopeful happy happiness smile smiled joy love loved grateful gratitude thankful delight courage abundance abundant prosperity proud brighter bright beautiful kindness freedom receive receiving success safe healing healed together wonderful'.split(
    ' ',
  ),
  reflect:
    'remember remembered memories memory imagine listen listening thought think wonder reflect past miss intuition forgive forgiveness understand yesterday'.split(
      ' ',
    ),
  surprise:
    'suddenly unexpected surprise surprised shock shocked astonishing amazed impossible incredible unbelievable discovery discovered wow miracle'.split(
      ' ',
    ),
  calm: 'soften breathe breath relax relaxed rest quiet still stillness ease peace peaceful calm release gentle gently slowly exhale inhale silence trust serenity'.split(
    ' ',
  ),
};
const lookup = new Map(
  Object.entries(words).flatMap(([m, list]) => list.map((word) => [word, m as Feeling] as const)),
);
export const neutralFace = () => ({ hope: 0, reflect: 0, surprise: 0, concern: 0, calm: 0 });
const ease = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, v)));
type Event = { at: number; end: number; mood: Feeling };
function events(s: SpokenScene) {
  const tokens = s.caption.trim().split(/\s+/);
  const spans =
    s.highlights?.length === tokens.length
      ? s.highlights
      : tokens.map((_, i) => ({
          start: s.start + (s.duration * i) / tokens.length,
          end: s.start + (s.duration * (i + 1)) / tokens.length,
        }));
  const result: Event[] = [];
  let negate = 0;
  tokens.forEach((token, i) => {
    const word = token
      .toLowerCase()
      .replace(/[^a-z’']/g, '')
      .replace('’', "'");
    const mood = lookup.get(word);
    if (mood && !negate) {
      const { start, end } = spans[i];
      let until = Math.max(end, start + (mood === 'surprise' ? 1.05 : 2.25));
      for (let j = i; j < spans.length - 1 && spans[j].end < until; j++) {
        if (spans[j + 1].start - spans[j].end > 0.55) {
          until = spans[j].end;
          break;
        }
      }
      result.push({ at: start, end: Math.min(until, spans[spans.length - 1].end), mood });
    }
    negate = /^(not|never|no|without|don't|isn't|wasn't|can't)$/.test(word) ? 2 : Math.max(0, negate - 1);
    if (/[.,;!?]/.test(token)) negate = 0;
  });
  return result;
}
const cache = new WeakMap<SpokenScene, Event[]>();
export function expression(s: SpokenScene, time: number, mode: Mood = 'auto') {
  const face = neutralFace();
  if (mode === 'neutral' || time < s.start || time > s.end) return face;
  if (mode !== 'auto') {
    face[mode] = ease((time - s.start) / 0.36) * ease((s.end - time) / 0.32);
    return face;
  }
  let cues = cache.get(s);
  if (!cues) {
    cues = events(s);
    cache.set(s, cues);
  }
  let available = ease((s.end - time) / 0.28);
  if (s.speech?.length) {
    let activity = 0;
    for (const span of s.speech) {
      if (span.start > time) break;
      activity = Math.max(activity, ease((time - span.start) / 0.1) * ease((span.end + 0.42 - time) / 0.42));
    }
    available *= activity;
  }
  for (let i = cues.length - 1; i >= 0; i--) {
    const cue = cues[i];
    if (time < cue.at) continue;
    const rise = ease((time - cue.at) / (cue.mood === 'surprise' ? 0.16 : 0.36));
    face[cue.mood] += available * rise * ease((cue.end + 0.48 - time) / 0.48);
    available *= 1 - rise;
    if (available < 0.0001) break;
  }
  return face;
}
