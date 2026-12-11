import { defaultQuantum, GATEWAY_CREDIT, GATEWAY_SOURCE_URL, quantumCredit, quantumSequence } from './quantum.ts';
import type { ShortProject } from './model.ts';
import { resolveBreathPhases } from './templates/breathTimer.ts';

/** Generates a ready-to-paste TikTok / Reels / YouTube Shorts caption & hashtag file (`post.txt`). */
export function buildSocialPostCopy(project: ShortProject): string {
  if (project.historicalSource === 'gateway-55515' && project.template === 'explainer') {
    return [
      'Where did 55515 come from?',
      'The Gateway workbook describes a number repetition exercise. The historical claim does not establish that a number relieves pain or heals the body.',
      GATEWAY_CREDIT, GATEWAY_SOURCE_URL, '#zenwave #gatewayworkbook #quantumcodes #shorts',
    ].join('\n') + '\n';
  }
  if (project.template === 'quantum-code') {
    const settings = project.quantum ?? defaultQuantum();
    const credit = settings.presetId === 'gateway-55515' ? [GATEWAY_CREDIT, GATEWAY_SOURCE_URL] : [quantumCredit(settings)];
    return [project.title, quantumSequence(settings), 'Repeat the digits at your own pace as a reflection practice.', ...credit, '#zenwave #quantumcodes #mindfulpause #shorts'].join('\n') + '\n';
  }
  const cleanHook = project.hookText.replace(/\*/g, '').replace(/\n+/g, ' ').trim();
  const cleanCta = project.ctaText.replace(/\*/g, '').replace(/\n+/g, ' ').trim();
  const tags = new Set<string>(['#zenwave', '#soundhealing']);

  if (project.customToneHz > 0) tags.add(`#${project.customToneHz}hz`);
  if (project.secondaryToneHz > 0) tags.add(`#${project.secondaryToneHz}hz`);
  if (project.beat !== 'off') tags.add(`#${project.beat}waves`);

  let specLine = '';
  if (project.template === 'breath-timer') {
    const cadence = resolveBreathPhases(project)
      .map(p => `${p.label} ${p.seconds}s`)
      .join(' · ');
    specLine = `Guided Breath Timer: ${cadence} (${project.breathCycles} cycles).`;
    tags.add('#breathwork');
    tags.add('#breathingexercise');
    tags.add('#nervoussystemreset');
    tags.add('#stressrelief');
  } else if (project.template === 'breath-challenge') {
    specLine = `Interactive ${project.duration}s Breath Hold Challenge.`;
    tags.add('#breathholdchallenge');
    tags.add('#chakras');
    tags.add('#breathwork');
  } else if (project.template === 'frequency-compare') {
    specLine = `Live A/B Frequency Test: ${project.customToneHz || 440} Hz vs ${project.secondaryToneHz || 432} Hz (headphones recommended).`;
    tags.add('#frequency');
    tags.add('#soundfrequency');
    tags.add('#432hzvs440hz');
  } else if (project.template === 'frequency-loop' || project.template === 'vortex-affirmation' || project.template === 'frequency-spine') {
    const hzDesc = project.secondaryToneHz > 0
      ? `${project.customToneHz} Hz + ${project.secondaryToneHz} Hz`
      : project.customToneHz > 0
      ? `${project.customToneHz} Hz`
      : '7 Chakra Frequencies';
    specLine = `${hzDesc}${project.beat !== 'off' ? ` + ${project.beat} binaural waves` : ''}. Headphones on, volume low.`;
    tags.add('#frequency');
    tags.add('#manifestation');
    tags.add('#meditation');
    tags.add('#binauralbeats');
  } else {
    specLine = project.subtitle;
    if (/life path/i.test(project.title)) {
      tags.add('#numerology');
      tags.add('#lifepath');
    } else if (/[♈♉♊♋♌♍♎♏♐♑♒♓]/.test(project.title)) {
      tags.add('#zodiac');
      tags.add('#astrology');
    } else if (/moon/i.test(project.title)) {
      tags.add('#moonphase');
      tags.add('#lunarritual');
    } else {
      tags.add('#frequency');
      tags.add('#mindset');
    }
  }

  tags.add('#mindfulness');
  tags.add('#shorts');
  tags.add('#reels');

  const lines = [
    project.title,
    '',
    cleanHook && cleanHook !== project.title ? cleanHook : '',
    specLine,
    '',
    cleanCta || 'Save this to come back to later.',
    project.endQuestion ? `${project.endQuestion} ${project.endPrompt}`.trim() : '',
    '',
    [...tags].slice(0, 10).join(' '),
  ].filter((line, idx, arr) => !(line === '' && (idx === 0 || arr[idx - 1] === '')));

  return lines.join('\n').trim() + '\n';
}
