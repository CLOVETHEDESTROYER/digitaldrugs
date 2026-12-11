import { ChakraJourneyControls } from './ChakraJourneyControls';
import { chakraBlockSession } from './chakraSegments';
import type { ChakraBlock, LiveSession } from './model';

export function ChakraSegmentEditor({ session, block, disabled, onChange }: { session: LiveSession; block: ChakraBlock; disabled: boolean; onChange: (session: LiveSession) => void }) {
  function edit(next: LiveSession) {
    const updated = { ...block, journey: next.chakraJourney, tones: next.chakraCues, seconds: next.chakraJourney.mode === 'guided' ? 1200 : block.seconds };
    onChange({ ...session, settings: next.settings, natureRotation: next.natureRotation, blocks: session.blocks.map(b => b.id === block.id ? updated : b) });
  }
  return <div className="chakra-segment-editor">
    <fieldset className="block-editor" disabled={disabled}><h2>Selected chakra block</h2>
      {block.journey.mode === 'guided' ? <p className="live-note">20-minute complete ritual. The next queue block starts after closing.</p> : <label className="live-field">Chakra segment duration (seconds)<input aria-label="Chakra segment duration" type="number" min="5" max="3600" step="1" value={block.seconds} onChange={e => {
        if (Number.isFinite(e.target.valueAsNumber)) onChange({ ...session, blocks: session.blocks.map(b => b.id === block.id ? { ...block, seconds: Math.max(5, Math.min(3600, Math.round(e.target.valueAsNumber))) } : b) });
      }} /></label>}
      <p className="live-note">Tones and guidance belong to this block. Nature and binaural settings are shared across the queue. Next block finishes the current chakra section before advancing.</p>
    </fieldset>
    <ChakraJourneyControls segment session={chakraBlockSession(session, block)} disabled={disabled} onChange={edit} />
  </div>;
}
