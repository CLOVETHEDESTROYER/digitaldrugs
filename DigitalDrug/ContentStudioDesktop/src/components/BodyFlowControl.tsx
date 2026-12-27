import type { FlowLevel } from '../core/bodyFlow';

export function BodyFlowControl({
  value,
  onChange,
}: {
  value: FlowLevel;
  onChange: (level: FlowLevel) => void;
}) {
  return (
    <label className="live-field">
      Energy flow
      <select
        aria-label="Energy flow"
        value={value}
        onChange={(event) => onChange(event.target.value as FlowLevel)}
      >
        <option value="radiant">Radiant</option>
        <option value="soft">Soft</option>
        <option value="off">Off</option>
      </select>
      <small>Light travels through the body and the aurora expands with each highlighted digit.</small>
    </label>
  );
}
