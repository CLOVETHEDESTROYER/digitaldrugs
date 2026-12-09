export type PropKind = 'fork' | 'scale' | 'figure' | 'checklist' | 'magnifier' | 'oscilloscope' | 'wave' | 'statement';
export type Backdrop = 'charcoal' | 'kraft' | 'chalkboard' | 'blueprint';
export type TransitionKind = 'cut' | 'fade' | 'slide' | 'zoom' | 'iris' | 'whip';

export type ExplainerScene = {
  index: number;
  prop: PropKind;
  backdrop: Backdrop;
  note: string;
  caption: string;
  duration: number;
  start: number;
  end: number;
  transition: TransitionKind;
  value: number;
  items: string[];
};

export const PROP_LIBRARY: { id: PropKind; title: string; hint: string }[] = [
  { id: 'fork', title: 'Tuning fork', hint: 'Brass fork on a wooden block, vibration arcs and a rising golden sine.' },
  { id: 'scale', title: 'Frequency scale', hint: 'Riveted wooden thermometer; mercury rises to value= (20–700).' },
  { id: 'figure', title: 'Paper figure', hint: 'Jointed kraft cutout with a glowing, resonating core.' },
  { id: 'checklist', title: 'Checklist', hint: 'Handwritten steps from items=a;b;c, ticked one by one.' },
  { id: 'magnifier', title: 'Magnifier X-ray', hint: 'Lens sweeps over the figure and reveals a neural blueprint.' },
  { id: 'oscilloscope', title: 'Oscilloscope', hint: 'Navy dial where noisy traces lock into one coherent wave.' },
  { id: 'wave', title: 'Noise → signal', hint: 'Full-width chaotic wave that resolves into a clean sine.' },
  { id: 'statement', title: 'Statement card', hint: 'Taped paper card with the line set large in serif.' },
];

const PROP_ALIASES: Record<string, PropKind> = {
  fork: 'fork', 'tuning-fork': 'fork', tuningfork: 'fork',
  scale: 'scale', gauge: 'scale', thermometer: 'scale',
  figure: 'figure', person: 'figure', body: 'figure', cutout: 'figure',
  checklist: 'checklist', list: 'checklist', steps: 'checklist',
  magnifier: 'magnifier', lens: 'magnifier', xray: 'magnifier', 'x-ray': 'magnifier',
  oscilloscope: 'oscilloscope', scope: 'oscilloscope', dial: 'oscilloscope',
  wave: 'wave', sine: 'wave', signal: 'wave',
  statement: 'statement', quote: 'statement', card: 'statement', title: 'statement',
};
export const BACKDROPS: Backdrop[] = ['charcoal', 'kraft', 'chalkboard', 'blueprint'];
export const TRANSITIONS: TransitionKind[] = ['cut', 'fade', 'slide', 'zoom', 'iris', 'whip'];
const DEFAULT_PROP_CYCLE: PropKind[] = ['fork', 'figure', 'wave', 'statement', 'oscilloscope', 'checklist', 'scale', 'magnifier'];
const AUTO_TRANSITIONS: TransitionKind[] = ['slide', 'zoom', 'iris', 'whip', 'fade'];
export const MAX_SCENES = 24;

type Draft = { prop?: PropKind; backdrop?: Backdrop; note: string[]; caption: string[]; duration?: number; transition?: TransitionKind; value?: number; items?: string[] };

export function defaultBackdrop(prop: PropKind): Backdrop {
  if (prop === 'checklist') return 'chalkboard';
  if (prop === 'magnifier' || prop === 'oscilloscope' || prop === 'wave') return 'blueprint';
  if (prop === 'statement') return 'kraft';
  return 'charcoal';
}

function parseHeader(raw: string): Draft {
  const d: Draft = { note: [], caption: [] };
  for (const field of raw.split('|').map(f => f.trim()).filter(Boolean)) {
    const lower = field.toLowerCase();
    const kv = /^(value|items|transition|bg|backdrop|prop)\s*=\s*(.*)$/i.exec(field);
    if (kv) {
      const key = kv[1].toLowerCase();
      const val = kv[2].trim();
      const v = val.toLowerCase();
      if (key === 'value') { const n = Number(val); if (Number.isFinite(n)) d.value = n; }
      else if (key === 'items') d.items = val.split(';').map(s => s.trim()).filter(Boolean).slice(0, 6).map(s => s.slice(0, 60));
      else if (key === 'transition' && (TRANSITIONS as string[]).includes(v)) d.transition = v as TransitionKind;
      else if ((key === 'bg' || key === 'backdrop') && (BACKDROPS as string[]).includes(v)) d.backdrop = v as Backdrop;
      else if (key === 'prop' && PROP_ALIASES[v]) d.prop = PROP_ALIASES[v];
      continue;
    }
    if (!d.prop && PROP_ALIASES[lower]) { d.prop = PROP_ALIASES[lower]; continue; }
    if (!d.backdrop && (BACKDROPS as string[]).includes(lower)) { d.backdrop = lower as Backdrop; continue; }
    const dur = /^(\d+(?:\.\d+)?)\s*s(?:ec(?:onds?)?)?$/.exec(lower);
    if (dur) { d.duration = Number(dur[1]); continue; }
    if (!d.transition && (TRANSITIONS as string[]).includes(lower)) { d.transition = lower as TransitionKind; continue; }
    d.note.push(field);
  }
  return d;
}

export function autoDuration(caption: string) {
  const words = caption.replace(/\*/g, '').split(/\s+/).filter(Boolean).length;
  return Math.min(12, Math.max(3, Math.round((words / 2.6 + 1.4) * 10) / 10));
}

function deriveItems(caption: string) {
  const items = caption.replace(/\*/g, '').split(/[.;!?]/).map(s => s.trim()).filter(Boolean).slice(0, 4).map(s => s.slice(0, 48));
  return items.length ? items : ['breathe', 'notice', 'return'];
}

/**
 * Script format — one scene per header line, caption lines below it:
 *   > fork | charcoal | fig. 1 — you | 6s | transition=zoom
 *   How to build a frequency so *strong* nothing can shake it.
 * Fields are order-free. Lines starting with // are comments.
 */
export function parseExplainerScript(source: string): ExplainerScene[] {
  const drafts: Draft[] = [];
  let current: Draft | null = null;
  for (const rawLine of source.replace(/\r/g, '').split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('>')) {
      if (current) drafts.push(current);
      current = parseHeader(line.slice(1));
      continue;
    }
    if (!current) current = { note: [], caption: [] };
    current.caption.push(line);
  }
  if (current) drafts.push(current);

  const scenes: ExplainerScene[] = [];
  let cursor = 0;
  drafts.slice(0, MAX_SCENES).forEach((d, index) => {
    const caption = d.caption.join(' ').replace(/\s+/g, ' ').trim().slice(0, 240);
    const prop = d.prop ?? DEFAULT_PROP_CYCLE[index % DEFAULT_PROP_CYCLE.length];
    const duration = Math.min(30, Math.max(1.5, d.duration ?? autoDuration(caption)));
    scenes.push({
      index,
      prop,
      backdrop: d.backdrop ?? defaultBackdrop(prop),
      note: d.note.join(' · ').slice(0, 60),
      caption,
      duration,
      start: cursor,
      end: cursor + duration,
      transition: index === 0 ? 'cut' : d.transition ?? AUTO_TRANSITIONS[(index - 1) % AUTO_TRANSITIONS.length],
      value: Math.min(700, Math.max(20, d.value ?? 500)),
      items: d.items?.length ? d.items : prop === 'checklist' ? deriveItems(caption) : [],
    });
    cursor += duration;
  });
  return scenes;
}

export function explainerTotal(scenes: ExplainerScene[]) {
  return scenes.length ? scenes[scenes.length - 1].end : 0;
}

export function sceneAt(scenes: ExplainerScene[], time: number) {
  let index = scenes.length - 1;
  for (let i = 0; i < scenes.length; i++) {
    if (time < scenes[i].end) { index = i; break; }
  }
  return { index, local: Math.max(0, time - scenes[index].start) };
}

const KEYWORD_RULES: [RegExp, PropKind[]][] = [
  [/frequenc|vibrat|tune|tuning|resonan|\bhz\b|sound|tone/i, ['fork', 'oscilloscope']],
  [/fear|level|scale|rise|higher|lower|measure|shame|courage|worth/i, ['scale']],
  [/step|first|second|then|practice|habit|every day|daily|morning|routine/i, ['checklist']],
  [/why|brain|mind|think|science|research|neuro|nervous/i, ['magnifier']],
  [/signal|wave|energy|flow|align|coheren|noise/i, ['wave', 'oscilloscope']],
  [/you|body|feel|heart|chest|breath|self/i, ['figure']],
];

export function suggestProp(text: string, previous: PropKind | undefined, index: number): PropKind {
  for (const [rule, kinds] of KEYWORD_RULES) {
    if (rule.test(text)) {
      const pick = kinds.find(k => k !== previous);
      if (pick) return pick;
    }
  }
  const fallback = ['statement', 'wave', 'figure', 'fork'] as PropKind[];
  const pick = fallback[index % fallback.length];
  return pick === previous ? fallback[(index + 1) % fallback.length] : pick;
}

/** Builds an editable scene script from timed captions (library recordings or imported stories). */
export function generateScriptFromCues(cues: { start: number; end: number; text: string }[], title = ''): string {
  const clean = cues.filter(c => c.text.trim() && c.end > c.start).sort((a, b) => a.start - b.start);
  if (!clean.length) return '';
  const count = Math.min(MAX_SCENES, clean.length);
  const merged: { start: number; end: number; text: string }[] = [];
  for (let j = 0; j < count; j++) {
    const slice = clean.slice(Math.floor((j * clean.length) / count), Math.floor(((j + 1) * clean.length) / count));
    merged.push({ start: slice[0].start, end: slice[slice.length - 1].end, text: slice.map(c => c.text.trim()).join(' ').slice(0, 240) });
  }
  const lines = [`// Auto-built from "${title.replace(/"/g, '')}" captions. Edit props, notes and timings freely.`];
  let previous: PropKind | undefined;
  merged.forEach((cue, i) => {
    const next = merged[i + 1];
    const start = i === 0 ? 0 : cue.start;
    const end = next ? next.start : cue.end + 0.8;
    const duration = Math.max(1.5, Math.round((end - start) * 10) / 10);
    const prop = suggestProp(cue.text, previous, i);
    previous = prop;
    lines.push(`> ${prop} | ${defaultBackdrop(prop)} | fig. ${i + 1} | ${duration}s`, cue.text, '');
  });
  return lines.join('\n');
}
