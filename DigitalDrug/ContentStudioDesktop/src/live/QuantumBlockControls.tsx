import { BodyFlowControl } from '../components/BodyFlowControl';
import {
  BODY_FOCUS,
  QUANTUM_PRESETS,
  defaultQuantum,
  quantumSequence,
  validQuantumDigits,
  type QuantumSettings,
} from '../shorts/quantum';
import type { AmbientBlock } from './model';
export function QuantumBlockControls({
  block,
  value,
  onChange,
}: {
  block: AmbientBlock;
  value: QuantumSettings;
  onChange: (block: AmbientBlock) => void;
}) {
  const change = (patch: Partial<QuantumSettings>) =>
    onChange({
      ...block,
      rotateCodes: patch.presetId === 'custom' ? undefined : block.rotateCodes,
      quantum: { ...value, ...patch },
    });
  return (
    <>
      <h3>Energy body · 3D numbers</h3>
      <BodyFlowControl value={value.flow} onChange={flow => change({ flow })} />
      <label className="live-field">
        Quantum sequence
        <select
          aria-label="Quantum sequence"
          value={value.presetId}
          onChange={(e) =>
            change({ presetId: e.target.value, intention: defaultQuantum(e.target.value).intention })
          }
        >
          {QUANTUM_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title} · {p.digits}
            </option>
          ))}
          <option value="custom">Custom sequence</option>
        </select>
      </label>
      {value.presetId !== 'custom' && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={!!block.rotateCodes}
              onChange={(e) => onChange({ ...block, rotateCodes: e.target.checked || undefined })}
            />
            Rotate codes every 30 seconds
          </label>
          {block.rotateCodes && (
            <p className="live-note">
              Starts here and continues through all presets in order across session repeats. Each preset uses
              its own intention.
            </p>
          )}
        </>
      )}
      {value.presetId === 'custom' && (
        <label className="live-field">
          Custom digits
          <input
            maxLength={31}
            value={value.customDigits}
            onChange={(e) => change({ customDigits: e.target.value.replace(/[^0-9 ]/g, '') })}
          />
          {!validQuantumDigits(quantumSequence(value)) && (
            <small>Enter 1–16 digits with optional spaces.</small>
          )}
        </label>
      )}
      <label className="live-field">
        Intention
        <input
          maxLength={120}
          value={value.intention}
          onChange={(e) => change({ intention: e.target.value })}
        />
      </label>
      <label className="live-field">
        Attention point
        <select
          aria-label="Attention point"
          value={value.focus}
          onChange={(e) => change({ focus: e.target.value as QuantumSettings['focus'] })}
        >
          {BODY_FOCUS.map((f) => (
            <option key={f} value={f}>
              {f === 'none' ? 'Orbit only' : f}
            </option>
          ))}
        </select>
      </label>
      <label className="live-field">
        Digit pace
        <select
          aria-label="Digit pace"
          value={value.pace}
          onChange={(e) => change({ pace: e.target.value as QuantumSettings['pace'] })}
        >
          {['slow', 'steady', 'brisk'].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label className="live-field">
        30-second cycles
        <input
          type="number"
          min={1}
          max={120}
          value={block.seconds / 30}
          onChange={(e) =>
            onChange({
              ...block,
              seconds: 30 * Math.max(1, Math.min(120, Math.round(Number(e.target.value)))),
            })
          }
        />
      </label>
      <p className="live-note">Your soundscape continues. Visual rotation resumes after this block.</p>
    </>
  );
}
