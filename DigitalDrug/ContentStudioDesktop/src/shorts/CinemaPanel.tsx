import { moods } from './explainer/emotion';
import { natural } from './explainer/acting';
import { cameras, effects, cinematic, type Cinema, type Shot } from './explainer/cinema';
import type { ExplainerScene } from './explainer/script';
export function CinemaPanel({
  value,
  change,
  disabled,
  scenes,
}: {
  value?: Cinema;
  change: (v: Cinema | undefined) => void;
  disabled: boolean;
  scenes: ExplainerScene[];
}) {
  const acting = value?.acting ?? natural;
  const menu = (field: keyof Shot, label: string, index?: number) => {
    const choices = field === 'camera' ? cameras : field === 'mood' ? moods : effects;
    const current = index === undefined ? value?.[field] : value?.shots[index]?.[field];
    return (
      <label className="live-field">
        {label}
        <select
          disabled={disabled}
          value={current ?? ''}
          onChange={(e) => {
            if (!value) return;
            const selected = e.target.value;
            if (index === undefined) change({ ...value, [field]: selected });
            else {
              const shot = { ...value.shots[index] };
              if (selected) Object.assign(shot, { [field]: selected });
              else delete shot[field];
              change({ ...value, shots: { ...value.shots, [index]: shot } });
            }
          }}
        >
          {index !== undefined && <option value="">Use reel setting</option>}
          {Object.entries(choices).map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
    );
  };
  return (
    <details className="quantum-section">
      <summary style={{ cursor: 'pointer' }}>
        Camera &amp; environment · {value?.enabled ? 'On' : 'Off'}
      </summary>
      <label>
        <input
          type="checkbox"
          disabled={disabled}
          checked={!!value?.enabled}
          onChange={(e) => change({ ...(value ?? cinematic), enabled: e.target.checked })}
        />{' '}
        Cinematic motion
      </label>
      {value?.enabled && (
        <>
          <details>
            <summary>Character motion</summary>
            {menu('mood', 'Facial expression')}
            <p className="muted">
              Follow narration uses English caption words and their timing. Set a specific expression under
              Scene overrides. Prepared portraits need a matching expression pose.
            </p>
            <p className="muted">
              Select narration audio for lip sync and pitch-driven emphasis. Quiet storyteller works directly.
              For prepared portraits, mark the mouth under AI scene illustrations.
            </p>
            {(
              [
                'lips',
                'inflection',
                'breathing',
                'blinking',
                'head',
                'hair',
                'cloth',
                'preparedWind',
              ] as const
            ).map((k) => (
              <label key={k} style={{ display: 'block' }}>
                <input
                  type="checkbox"
                  disabled={disabled}
                  checked={!!acting[k]}
                  onChange={(e) => change({ ...value, acting: { ...acting, [k]: e.target.checked } })}
                />
                {
                  {
                    lips: 'Lip sync',
                    inflection: 'Vocal inflection',
                    breathing: 'Breathing',
                    blinking: 'Blinking',
                    head: 'Head movement',
                    hair: 'Loose hair strands',
                    cloth: 'Scarf and fabric',
                    preparedWind: 'Add strands and scarf to prepared portraits',
                  }[k]
                }
              </label>
            ))}
            <p className="muted">
              Prepared portraits use added details sampled from the head and shoulder colors. Check the fit
              before exporting.
            </p>
            <label className="live-field">
              Breeze · {acting.breeze ?? 70}%
              <input
                type="range"
                min="0"
                max="100"
                disabled={disabled || (!acting.hair && !acting.cloth)}
                value={acting.breeze ?? 70}
                onChange={(e) => change({ ...value, acting: { ...acting, breeze: Number(e.target.value) } })}
              />
            </label>
            <label className="live-field">
              Character movement · {acting.strength}%
              <input
                type="range"
                min="0"
                max="100"
                disabled={disabled}
                value={acting.strength}
                onChange={(e) =>
                  change({ ...value, acting: { ...acting, strength: Number(e.target.value) } })
                }
              />
            </label>
          </details>
          {menu('camera', 'Camera move')}
          {menu('effect', 'Environment')}
          {(['movement', 'depth', 'intensity'] as const).map((field) => (
            <label className="live-field" key={field}>
              {field === 'movement'
                ? 'Camera travel'
                : field === 'depth'
                  ? '2.5D parallax'
                  : 'Effect intensity'}{' '}
              · {value[field]}%
              <input
                type="range"
                min="0"
                max="100"
                disabled={disabled}
                value={value[field]}
                onChange={(e) => change({ ...value, [field]: Number(e.target.value) })}
              />
            </label>
          ))}
          <p className="muted">
            Depth separates built-in artwork automatically. For generated scenes, use Build depth under AI
            scene illustrations. Set parallax to zero for the original image.
          </p>
          <details>
            <summary>Scene overrides</summary>
            <p className="muted">Overrides follow scene numbers. Check them after reordering the script.</p>
            {scenes.map((s) => (
              <div key={s.index}>
                <strong>
                  {s.index + 1}. {(s.note || s.caption).slice(0, 38)}
                </strong>
                {menu('mood', 'Scene ' + (s.index + 1) + ' expression', s.index)}
                {menu('camera', 'Scene ' + (s.index + 1) + ' camera', s.index)}
                {menu('effect', 'Scene ' + (s.index + 1) + ' environment', s.index)}
              </div>
            ))}
          </details>
        </>
      )}
    </details>
  );
}
