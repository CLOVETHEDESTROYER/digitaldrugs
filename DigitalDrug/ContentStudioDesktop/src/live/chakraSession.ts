import { chakraProgram } from './chakraJourney.ts';
import { starterSession, newBlock, type LiveSession } from './model.ts';
import { CHAKRAS } from './soundPlan.ts';

export function chakraJourneySession(mode: 'guided' | 'focus' | 'ambient' = 'guided'): LiveSession {
  const session = starterSession();
  session.name = mode === 'guided' ? '20-minute Chakra Ritual' : mode === 'focus' ? 'Single Chakra Focus' : 'Ambient Chakra Journey'; session.loop = false; session.narration = false; session.beatInfo = false;
  session.chakraJourney = chakraProgram(mode);
  session.chakraCues = { enabled: true, interval: mode === 'guided' ? 120 : 30, volume: .2, sounds: CHAKRAS.map(c => c.id), atStart: true };
  session.settings = { ...session.settings, beat: 'off', nature: 'ocean', natureLevel: .08, branding: true, rotation: { ...session.settings.rotation, enabled: false } };
  session.blocks = [{ ...newBlock('ambient'), kind: 'ambient', seconds: 1200 }];
  return session;
}
