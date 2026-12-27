import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { ATTENTION_POINTS, type AttentionPoint } from './energyBody.ts';

export type FlowLevel = 'off' | 'soft' | 'radiant';
export type BodyFlow = { level: FlowLevel; digit?: number; index?: number; progress: number };

export function flowTarget(focus: AttentionPoint, index = 0) {
  const targets = ATTENTION_POINTS[focus];
  return targets.length ? targets[index % targets.length] : undefined;
}

// The channel samples stay in body space. Moving pulses are evaluated by the
// vertex shader, so preview seeking and offline export need no particle history.
export function bodyChannels(light: boolean) {
  const positions: number[] = [],
    phases: number[] = [],
    indices: number[] = [];
  function branch(nodes: number[][], id: number) {
    const curve = new CatmullRomCurve3(nodes.map(([x, y, z]) => new Vector3(x, y, z)));
    const count = Math.ceil(curve.getLength() * (light ? 80 : 155));
    const samples = curve.getSpacedPoints(count);
    for (let strand = -1; strand <= 1; strand++) {
      for (const [i, p] of samples.entries()) {
        const u = i / count,
          twist = u * Math.PI * (id === 0 ? 6 : 3) + id;
        const spread = strand * Math.sin(Math.PI * u) * (id === 0 ? 0.074 : 0.026);
        const index = positions.length / 3;
        positions.push(p.x + spread * Math.cos(twist), p.y, p.z + spread * Math.sin(twist));
        phases.push(u, id, strand);
        if (i) indices.push(index - 1, index);
      }
    }
  }
  branch(
    [
      [0, 0.95, 0.08],
      [0, 0.72, 0.045],
      [0, 0.49, 0.117],
      [0, 0.28, 0.081],
      [0, 0.02, 0.056],
    ],
    0,
  );
  for (const side of [-1, 1]) {
    branch(
      [
        [0, 0.49, 0.117],
        [side * 0.14, 0.56, 0.09],
        [side * 0.24, 0.58, 0.07],
        [side * 0.31, 0.36, 0.044],
        [side * 0.37, 0.2, 0.038],
        [side * 0.47, -0.037, 0.106],
      ],
      side,
    );
    branch(
      [
        [0, 0.02, 0.056],
        [side * 0.11, -0.06, 0.055],
        [side * 0.155, -0.46, 0.067],
        [side * 0.183, -0.7, 0.018],
        [side * 0.2, -0.89, 0.03],
        [side * 0.216, -0.953, 0.16],
      ],
      side * 2,
    );
  }
  const points = new BufferGeometry();
  points.setAttribute('position', new Float32BufferAttribute(positions, 3));
  points.setAttribute('channel', new Float32BufferAttribute(phases, 3));
  const lines = points.clone();
  lines.setIndex(indices);
  return { points, lines };
}
