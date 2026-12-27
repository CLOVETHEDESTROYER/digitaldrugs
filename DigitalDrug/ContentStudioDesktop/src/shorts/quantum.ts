import { isCinematic, type CinematicId } from '../core/visualDesign.ts';
import type { FlowLevel } from '../core/bodyFlow.ts';
import type { AttentionPoint } from '../core/energyBody.ts';
import type { Cue } from '../core/model.ts';
import type { NarrationWord } from '../core/storyTimeline.ts';
import type { ShortProject } from './model.ts';

export const GATEWAY_SOURCE_URL = 'https://www.cia.gov/readingroom/docs/CIA-RDP96-00788R001700210023-7.pdf#page=14';
export const GATEWAY_CREDIT = 'Monroe Institute · Gateway Intermediate Workbook (1977) · PDF p. 14';
export const QUANTUM_PRESETS = [
  { id: 'calm-code', title: 'Calm Code', digits: '12 57 901', intention: 'Make room for a moment of calm.', color: '#6de5d5' },
  { id: 'sleep-code', title: 'Sleep Code', digits: '11 21 495', intention: 'Give yourself permission to wind down.', color: '#b4b4ff' },
  { id: 'focus-code', title: 'Focus Code', digits: '45 88 623', intention: 'Bring your attention back to one thing.', color: '#f5b582' },
  { id: 'love-code', title: 'Love + Compassion', digits: '56 57 893', intention: 'Offer yourself a kind thought.', color: '#9feaad' },
  { id: 'abundance-code', title: 'Abundance Pattern', digits: '80 49 627', intention: 'Notice one resource you already have.', color: '#ffaecf' },
  { id: 'boundary-code', title: 'Protection Boundary', digits: '17 94 625 826 95413', intention: 'Picture a boundary that gives you space.', color: '#c9aefd' },
  { id: 'spiritual-energy-code', title: 'Spiritual Energy', digits: '51 34 581', intention: 'Reflect on how you want to show up today.', color: '#d8bbff' },
  { id: 'grounding-code', title: 'Grounding Code', digits: '51 86 923', intention: 'Notice the support beneath your feet.', color: '#f5a7a6' },
  { id: 'gateway-55515', title: 'Gateway 55515', digits: '55515', intention: 'Rest your attention on a body area that feels comfortable.', color: '#c4aeff' },
] as const;
export const QUANTUM_DURATIONS = [30, 45, 60] as const;
export const BODY_FOCUS = ['none', 'head', 'shoulders', 'chest', 'hands', 'feet'] as const satisfies readonly AttentionPoint[];

// Rounded up from the bundled guidance assets. Decoded duration remains authoritative.
const clipSeconds: Record<string, number> = {
  'calm-code':23, 'sleep-code':16, 'focus-code':21, 'love-code':10,
  'abundance-code':10, 'boundary-code':24, 'spiritual-energy-code':21, 'grounding-code':11,
};
export function bundledFits(id:string,duration:number){
  return (clipSeconds[id]??0)<=duration-12;
}
export const paces={slow:.95,steady:.72,brisk:.51};
export type QuantumSettings = {
  flow: FlowLevel;
  floating: boolean;
  guide:'classic'|'guided';
  pace:keyof typeof paces;
  presetId: string;
  customDigits: string;
  intention: string;
  visual: 'ambient' | 'body' | CinematicId;
  focus: typeof BODY_FOCUS[number];
  voice: 'off' | 'bundled' | 'recording';
};

export function quantumPreset(id: string) {
  return QUANTUM_PRESETS.find(preset => preset.id === id);
}

export function defaultQuantum(presetId = 'calm-code'): QuantumSettings {
  return { presetId, flow: 'radiant', floating: true, guide:'guided', pace:'steady', customDigits: '', intention: quantumPreset(presetId)?.intention ?? 'Choose a simple intention.', visual: 'cinematic-tidal', focus: 'none', voice: 'off' };
}

export function validQuantumDigits(value: string) {
  return /^[0-9]+(?: [0-9]+)*$/.test(value) && value.replace(/ /g, '').length <= 16;
}

export function restoreQuantum(value: unknown): QuantumSettings {
  if (!value || typeof value !== 'object') return defaultQuantum();
  const item = value as Partial<QuantumSettings>;
  const presetId = item.presetId === 'custom' || quantumPreset(item.presetId ?? '') ? item.presetId! : 'calm-code';
  return {
    ...defaultQuantum(presetId),
    flow: item.flow === 'soft' || item.flow === 'radiant' ? item.flow : 'off',
    floating: item.floating === true,
    guide:item.guide==='guided'?'guided':'classic',
    pace:item.pace==='slow'||item.pace==='brisk'?item.pace:'steady',
    customDigits: typeof item.customDigits === 'string' ? item.customDigits.replace(/[^0-9 ]/g, '').slice(0, 31) : '',
    intention: typeof item.intention === 'string' ? item.intention.slice(0, 120) : defaultQuantum(presetId).intention,
    visual: item.visual === 'body' || isCinematic(item.visual) ? item.visual : 'ambient',
    focus: BODY_FOCUS.includes(item.focus!) ? item.focus! : 'none',
    voice: item.voice === 'bundled' || item.voice === 'recording' ? item.voice : 'off',
  };
}

export function quantumDuration(value: number) {
  return QUANTUM_DURATIONS.find(duration => duration === value) ?? 45;
}

export function quantumSequence(settings: QuantumSettings) {
  return settings.presetId === 'custom' ? settings.customDigits.trim().replace(/ +/g, ' ') : quantumPreset(settings.presetId)?.digits ?? '';
}

export function quantumCredit(settings: QuantumSettings) {
  if (settings.presetId === 'gateway-55515') return GATEWAY_CREDIT;
  return settings.presetId === 'custom' ? 'Custom sequence' : 'ZenWave practice';
}

const DIGIT_NAMES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const digitValue = (word: string) => {
  const text = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  const index = DIGIT_NAMES.indexOf(text);
  return index >= 0 ? String(index) : /^\d$/.test(text) ? text : '';
};

type DigitCue = { start: number; end: number; index: number };
type QuantumVoice = { duration: number; words?: NarrationWord[] };
type Phase = Cue & { kind: 'intention' | 'read' | 'repeat' | 'ground'; digits?: DigitCue[] };
export type QuantumTimeline = { sequence: string; phases: Phase[]; voiceStart: number; duration: number };

export function spokenDigitCues(sequence: string, words: NarrationWord[], duration: number): DigitCue[] {
  const digits = sequence.replace(/ /g, '');
  for (let i = 0; i <= words.length - digits.length && digits.length; i++) {
    const run = words.slice(i, i + digits.length);
    if (run.every((word, index) => digitValue(word.word) === digits[index] && word.start >= (run[index - 1]?.end ?? 0) && word.end > word.start && word.end <= duration)) {
      return run.map(({ start, end }, index) => ({ start, end, index }));
    }
  }
  return [];
}

export function compileQuantum(project: Pick<ShortProject, 'duration' | 'quantum'>, voice?: QuantumVoice): QuantumTimeline {
  const settings = project.quantum ?? defaultQuantum();
  const sequence = quantumSequence(settings);
  const duration = quantumDuration(project.duration);
  const voiceStart = 4, practiceEnd = duration - 4;
  const phases: Phase[] = [{ kind: 'intention', start: 0, end: voiceStart, text: settings.intention.trim() || 'Choose a simple intention.' }];
  if (validQuantumDigits(sequence)) {
    const count = sequence.replace(/ /g, '').length;
    const guided=settings.guide==='guided';
    const budget=practiceEnd-voiceStart;
    const requested=Math.max(3,count*(paces[settings.pace]??paces.steady));
    // Fit a complete response after the demonstration, even with long custom sequences.
    const readingTime=guided?Math.min(requested,voice?budget-voice.duration:budget/2):Math.max(3,count*.62);
    const firstReading = voice?.duration ?? readingTime;
    if (firstReading > practiceEnd - voiceStart - 4) throw new Error('This voice clip is too long. Choose a longer short or a shorter narration clip.');
    const response=Math.max(4,readingTime);
    const extra=Math.floor((budget-firstReading-response)/(readingTime+response+1));
    const rounds = guided?1+Math.max(0,Math.min(4,extra)):1+Math.min(2,Math.floor((budget-firstReading-4)/(readingTime+5)));
    const pause = (practiceEnd - voiceStart - firstReading - (rounds - 1) * readingTime) / rounds;
    let start = voiceStart;
    for (let round = 0; round < rounds; round++) {
      const narrated = round === 0 && voice;
      const length = round === 0 ? firstReading : readingTime;
      const cues = narrated ? spokenDigitCues(sequence, narrated.words ?? [], narrated.duration) : Array.from({ length: count }, (_, index) => ({
        index, start: index * length / count, end: (index + 1) * length / count,
      }));
      const end = start + length;
      phases.push({ kind: 'read', start, end, text: sequence, digits: cues.map(cue => ({ ...cue, start: start + cue.start, end: start + cue.end })) });
      const repeatEnd = round === rounds - 1 ? practiceEnd : end + pause;
      if(guided){
        const length=repeatEnd-end;
        const pass=Math.min(readingTime,length);
        const cycles=Math.max(1,Math.floor(length/pass));
        const digits=Array.from({length:count*cycles},(_,i)=>{
          const index=i%count;
          const origin=end+Math.floor(i/count)*length/cycles+Math.max(0,(length/cycles-pass)/2);
          return {index,start:origin+index*pass/count,end:Math.min(repeatEnd,origin+(index+1)*pass/count)};
        });
        phases.push({kind:'repeat',start:end,end:repeatEnd,text:'Your turn · '+sequence,digits});
      }else phases.push({ kind: 'repeat', start: end, end: repeatEnd, text: 'Repeat at your own pace' });
      start = repeatEnd;
    }
  }
  phases.push({ kind: 'ground', start: practiceEnd, end: duration, text: 'Let the numbers go. Notice your breath.' });
  return { sequence, phases, duration, voiceStart };
}

export const GATEWAY_EXPLAINER_SCRIPT = `> magnifier | kraft | Monroe Institute · 1977 | 6s | transition=fade
Where did the number *five, five, five, one, five* come from?

> figure | charcoal | Daily Tools · PDF page 14 | 8s | transition=fade
The Gateway workbook paired a number with attention to an area of discomfort and claimed it would ease pain.

> magnifier | blueprint | Two separate traditions | 7s | transition=slide
This came from the Monroe Institute's workbook. The Grabovoi numbers circulating online come from a separate tradition.

> figure | charcoal | What the workbook shows | 8s | transition=fade
The workbook describes a practice. It gives no clinical evidence that these digits relieve pain or heal the body.

> magnifier | kraft | A number as an attention anchor | 6s | transition=fade
You can use a number as a reminder to pause and notice where your attention goes.`;
