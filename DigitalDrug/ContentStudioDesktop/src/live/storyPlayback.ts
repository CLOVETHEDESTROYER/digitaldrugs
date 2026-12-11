import { captionAt, type Recording } from '../core/model.ts';
import type { LiveSession, Span } from './model.ts';

// Use the audio span's clock, including repeated chapters and session loops.
export function queuedStory(session: LiveSession, span: Span, time: number, library: Recording[]) {
  const block = session.blocks[span.block];
  if (block.kind !== 'story' || span.phase !== 'mantra' || session.mantraSchedule.mode !== 'queue') return null;
  const recording = library.find(r => r.id === block.recordingId);
  if (!recording) return null;
  const offset = Math.max(0, time - span.start);
  return { recording, time: offset, caption: session.settings.captions ? captionAt(recording.cues, offset) : '' };
}
