import { isEnvironment, type EnvironmentId } from '../core/visualDesign.ts';
import { CHAKRAS } from './soundPlan.ts';

export type ChakraJourney = { form?: 'radiant' | 'classic'; enabled: boolean; direction: 'up' | 'down' | 'up-down'; captions: boolean; mode?: 'guided' | 'focus' | 'ambient'; focus?: string; repeat?: number; voice?: boolean; sustain?: number; entryDelay?: number; openingTone?: boolean; background?: 'wormhole' | 'still' | EnvironmentId; motion?: number };
export const defaultChakraJourney = (): ChakraJourney => ({ enabled: false, direction: 'up-down', captions: true });
export const chakraProgram = (mode: 'guided' | 'focus' | 'ambient' = 'guided'): ChakraJourney => ({ form: 'radiant', enabled: true, direction: 'up', captions: true, mode, focus: 'root', repeat: 60, voice: true, sustain: 45, entryDelay: 2, openingTone: true, background: 'wormhole', motion: .65 });
export const CHAKRA_COLORS = ['#f36069', '#ff9c51', '#ffe078', '#89e4a8', '#65d5ef', '#aaa0ff', '#e2b6ff'];
export const CHAKRA_HEIGHTS = [.775, .675, .578, .478, .378, .238, .151];
export function parseChakraJourney(input: unknown): ChakraJourney {
  if (input === undefined) return defaultChakraJourney();
  if (!input || typeof input !== 'object') throw new Error('Invalid Chakra Journey settings.');
  const value = input as Record<string, unknown>;
  if (typeof value.enabled !== 'boolean' || typeof value.captions !== 'boolean' || !['up', 'down', 'up-down'].includes(String(value.direction))) throw new Error('Choose a Chakra Journey direction and caption setting.');
  const extra: Partial<ChakraJourney> = {};
  if (value.form === 'radiant' || value.form === 'classic') extra.form = value.form;
  if (value.mode !== undefined) {
    if (!['guided', 'focus', 'ambient'].includes(String(value.mode))) throw new Error('Choose a chakra session mode.');
    extra.mode = value.mode as ChakraJourney['mode'];
    if (!CHAKRAS.some(c => c.id === value.focus) || typeof value.repeat !== 'number' || !Number.isFinite(value.repeat) || value.repeat < 20 || value.repeat > 600 || typeof value.voice !== 'boolean') throw new Error('Choose a focus chakra, 20–600 second sound interval and guidance setting.');
    extra.focus = String(value.focus); extra.repeat = value.repeat; extra.voice = value.voice;
  }
  for (const [key, max] of [['sustain', 90], ['entryDelay', 25], ['motion', 1]] as const) {
    if (value[key] !== undefined) {
      if (typeof value[key] !== 'number' || !Number.isFinite(value[key]) || value[key] < 0 || value[key] > max) throw new Error('Choose a valid chakra sustain duration or entry delay.');
      extra[key] = value[key];
    }
  }
  if (value.openingTone !== undefined) {
    if (typeof value.openingTone !== 'boolean') throw new Error('Choose whether to play an opening tone.');
    extra.openingTone = value.openingTone;
  }
  if (value.background !== undefined) {
    if (!isEnvironment(value.background) && !['wormhole', 'still'].includes(String(value.background))) throw new Error('Choose a chakra background.');
    extra.background = value.background as ChakraJourney['background'];
  }
  return { enabled: value.enabled, direction: value.direction as ChakraJourney['direction'], captions: value.captions, ...extra };
}
export function chakraOrder(journey: ChakraJourney, selected: string[]) {
  if (!journey.enabled) return selected;
  if (journey.mode === 'focus') return [journey.focus ?? 'root'];
  const up = CHAKRAS.map(c => c.id);
  if (journey.mode === 'guided') return up;
  return journey.direction === 'down' ? [...up].reverse() : journey.direction === 'up' ? up : [...up, ...up.slice(1, -1).reverse()];
}
export function chakraJourneyMoment(time: number, interval: number, journey: ChakraJourney) {
  const order = chakraOrder(journey, CHAKRAS.map(c => c.id));
  const guided = journey.mode === 'guided';
  const ritualTime = Math.max(0, time) % 1200;
  const stage = !guided ? 'chakra' : ritualTime < 120 ? 'opening' : ritualTime < 960 ? 'chakra' : ritualTime < 1080 ? 'integration' : 'closing';
  if (guided) interval = 120;
  const elapsed = guided ? Math.max(0, Math.min(839.999, ritualTime - 120)) : Math.max(0, time), step = Math.floor(elapsed / interval), phase = elapsed - step * interval;
  const id = order[step % order.length], next = order[(step + 1) % order.length];
  const index = CHAKRAS.findIndex(c => c.id === id), nextIndex = CHAKRAS.findIndex(c => c.id === next);
  const travelSeconds = Math.min(3, interval / 4);
  const progress = Math.max(0, Math.min(1, (phase - interval + travelSeconds) / travelSeconds));
  return { stage, ritualTime, prompt: guided ? ritualPrompt(ritualTime) : '', id, next, index, nextIndex, phase, step, cycle: Math.floor(step / order.length) + 1, length: order.length, remaining: interval - phase, travel: progress * progress * (3 - 2 * progress), upward: journey.direction === 'up' || (journey.direction === 'up-down' && nextIndex > index) };
}

export const RITUAL_GUIDES = [
  { id: 'opening', at: 0, text: 'Welcome to this quiet chakra journey. Find a comfortable seat. Let your shoulders soften, and breathe at your own pace. Notice the support beneath you. You can keep your eyes open or gently close them.' },
  { id: 'root', at: 120, text: 'Bring your attention to the base of your spine. Imagine a soft red glow. Notice the support beneath your body. Listen to the tone, then let it fade. Rest here with a natural breath.' },
  { id: 'sacral', at: 240, text: 'Let your attention move to your lower belly. Picture a warm orange glow. Notice how this area moves as you breathe. Allow a little softness. Listen, and give yourself space to simply be.' },
  { id: 'solar', at: 360, text: 'Bring your attention to your upper belly. Imagine a gentle yellow light. Let your breath remain easy. You might quietly reflect on an intention you want to carry with you.' },
  { id: 'heart', at: 480, text: 'Move your attention to the centre of your chest. Picture a soft green glow. Notice the movement of your breath. If you wish, offer yourself a kind thought. Let the sound settle into quiet.' },
  { id: 'throat', at: 600, text: 'Bring your attention to your throat. Imagine a clear blue light. Relax your jaw and let your shoulders rest. You can listen quietly, or make a gentle hum on a comfortable breath.' },
  { id: 'thirdEye', at: 720, text: 'Let your attention rest near the space between your eyebrows. Picture a soft indigo glow. Soften your forehead. When thoughts appear, notice them, and gently return to listening.' },
  { id: 'crown', at: 840, text: 'Bring your attention to the top of your head. Imagine a gentle violet light. There is nothing you need to force. Let your awareness feel spacious, and rest with the sound and your natural breath.' },
  { id: 'integration', at: 960, text: 'Now let your attention include your whole body. Feel your seat, your hands, and your feet. Let the colours and sounds settle. Spend a little time here, without needing to change anything.' },
  { id: 'closing', at: 1080, text: 'Begin to notice the room around you. Gently move your fingers and toes. Open your eyes whenever you are ready. Thank you for sharing this quiet time. Stay for a moment, or share a word about your experience.' },
];
export function ritualPrompt(time: number) {
  const t = Math.max(0, time) % 1200;
  const guide = [...RITUAL_GUIDES].reverse().find(g => t >= g.at)!;
  if (t - guide.at < 30) return guide.text;
  return t < 120 ? 'Feel the support beneath you. Breathe at your own pace.' : t < 960 ? 'Listen, then rest in the quiet. Return gently when your mind wanders.' : t < 1080 ? 'Notice your whole body. Let the experience settle.' : 'Return at your own pace. Share a word with your host if you wish.';
}
export function chakraToneEvents(time: number, interval: number, journey: ChakraJourney) {
  const guided = journey.mode === 'guided';
  const pass = guided ? Math.floor(time / 1200) : 0;
  const events: { slot: number; index: number; at: number; duration?: number }[] = [];
  const sustain = journey.sustain ?? 45;
  for (let cycle = pass; cycle <= pass + (guided ? 1 : 0); cycle++) {
    const base = guided ? cycle * 1200 : 0;
    if (guided) {
      const every = journey.repeat ?? 60, delay = journey.entryDelay ?? 2;
      const groups = [...(journey.openingTone !== false ? [{ start: 0, index: 0, delay: 0, group: 0 }] : []), ...Array.from({ length: 7 }, (_, index) => ({ start: 120 + index * 120, index, delay, group: index + 1 }))];
      for (const group of groups) for (let n = 0; group.delay + n * every < 120 - 4; n++) {
        const offset = group.delay + n * every;
        // A short release always finishes before the next chakra or quiet phase.
        events.push({ slot: cycle * 1000 + group.group * 40 + n, index: group.index, at: base + group.start + offset, duration: Math.min(sustain || 20, every - .05, 120 - offset) });
      }
    } else {
      const every = journey.mode === 'focus' ? journey.repeat ?? 120 : interval;
      const slot = Math.floor(time / every);
      const length = chakraOrder(journey, CHAKRAS.map(c => c.id)).length;
      for (let n = Math.max(0, slot - Math.ceil(sustain / every)); n <= slot + 1; n++) events.push({ slot: n, index: n % length, at: n * every, duration: Math.min(sustain || 20, every - .05) });
    }
  }
  return events.filter(e => e.at <= time + 3 && e.at + (e.duration ?? 20) > time);
}
