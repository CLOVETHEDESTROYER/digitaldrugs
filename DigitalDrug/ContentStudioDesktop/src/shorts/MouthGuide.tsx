import { useState } from 'react';
import { validMouth, type MouthAnchor } from './explainer/voice';
import type { RigIds } from './explainer/acting';

export function MouthGuide({
  rig,
  image,
  disabled,
  save,
}: {
  rig: RigIds;
  image: HTMLImageElement;
  disabled: boolean;
  save: (m?: MouthAnchor) => void;
}) {
  const [first, setFirst] = useState<{ x: number; y: number }>();
  const [error, setError] = useState('');
  const ratio = image.naturalWidth / image.naturalHeight;
  const height = Math.min(1, rig.size * 1.3, ratio);
  const width = height / ratio;
  const left = Math.min(1 - width, Math.max(0, rig.x - width / 2));
  const top = Math.min(1 - height, Math.max(0, rig.y - 0.78 * height));
  const x = (n: number) => (100 * (n - left)) / width,
    y = (n: number) => (100 * (n - top)) / height;
  return (
    <details>
      <summary>Mark mouth for lip sync {rig.mouth ? '· Set' : ''}</summary>
      <p className="muted">
        Click the two corners of the closed mouth. The animated lips follow the marked line. Use a
        front-facing portrait.
      </p>
      <div
        style={{ position: 'relative', aspectRatio: '1', overflow: 'hidden', cursor: 'crosshair' }}
        onClick={(e) => {
          if (disabled) return;
          const box = e.currentTarget.getBoundingClientRect();
          const point = {
            x: left + (width * (e.clientX - box.left)) / box.width,
            y: top + (height * (e.clientY - box.top)) / box.height,
          };
          setError('');
          if (!first) {
            setFirst(point);
            return;
          }
          const m = {
            left: Math.min(first.x, point.x),
            right: Math.max(first.x, point.x),
            y: (point.y + first.y) / 2,
          };
          setFirst(undefined);
          if (
            !validMouth(m) ||
            m.right - m.left > width * 0.65 ||
            Math.abs(first.y - point.y) > height * 0.11
          ) {
            setError('Select two distinct, roughly level mouth corners.');
            return;
          }
          save(m);
        }}
      >
        <img
          draggable={false}
          alt="Mouth placement"
          src={image.src}
          style={{
            position: 'absolute',
            maxWidth: 'none',
            width: 100 / width + '%',
            height: 100 / height + '%',
            left: x(0) + '%',
            top: y(0) + '%',
          }}
        />
        <svg
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          viewBox="0 0 100 100"
        >
          {first ? (
            <circle cx={x(first.x)} cy={y(first.y)} r="1.5" fill="cyan" />
          ) : (
            rig.mouth && (
              <line
                x1={x(rig.mouth.left)}
                x2={x(rig.mouth.right)}
                y1={y(rig.mouth.y)}
                y2={y(rig.mouth.y)}
                stroke="cyan"
                strokeWidth="1"
              />
            )
          )}
        </svg>
      </div>
      {error && <small role="alert">{error}</small>}
      <button
        disabled={disabled || (!first && !rig.mouth)}
        onClick={() => {
          if (first) setFirst(undefined);
          else save(undefined);
          setError('');
        }}
      >
        {first ? 'Cancel placement' : 'Clear mouth'}
      </button>
    </details>
  );
}
