import {
  AmbientLight,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  LineBasicMaterial,
  LineLoop,
  Line,
  Float32BufferAttribute,
  Mesh,
  MeshPhongMaterial,
  Scene,
  TubeGeometry,
  Vector3,
} from 'three';
import { ATTENTION_POINTS, type AttentionPoint } from './energyBody.ts';

export type OrbitCue = { digits: string; active?: number; progress?: number };
// Hand-drawn centerlines in a 6 × 10 cell. Tubes catch highlights along both edges.
const paths = [
  '3 10 6 8 6 2 3 0 0 2 0 8 3 10',
  '0 8 3 10 3 9 3 0',
  '0 8 2 10 5 9.7 6 7 0 0.3 0 0 6 0',
  '0 9 3 10 6 8 5 6 2 5 5 4.5 6 2 3 0 0 1',
  '5 0 5 9.9 4.7 10 0 3.5 0 3 6 3',
  '6 10 1 10 0.8 9.8 0 5 3 6 6 4 5 1 2 0 0 1',
  '5 10 1 7 0 3 2 0 5 0.5 6 3 4 6 0 5',
  '0 10 6 10 6 9.7 2 0',
  '3 5 0 8 3 10 6 8 3 5 0 2 3 0 6 2 3 5',
  '6 5 2 4 0 7 1 9.5 4 10 6 7 5 3 1 0',
];
function glyph(digit: string) {
  const a = paths[Number(digit)].split(' ').map(Number);
  const points = Array.from(
    { length: a.length / 2 },
    (_, i) => new Vector3((a[i * 2] - 3) / 10, (a[i * 2 + 1] - 5) / 10, 0),
  );
  return new TubeGeometry(new CatmullRomCurve3(points), 48, 0.065, 8);
}
function ellipse(angle: number) {
  return new Vector3(
    0.99 * Math.cos(angle),
    0.0 + 0.71 * Math.sin(angle) + 0.19 * Math.cos(angle),
    0.89 * Math.sin(angle),
  );
}
const gold = new Color('#ffcc66'),
  ice = new Color('#89eaff');
const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};
// Move along a bowed path, then hold at the point before easing back.
// Derive every sample from the cue clock so seeking and offline export agree.
function travel(out: Vector3, origin: Vector3, target: Vector3, distance: number) {
  out.copy(origin).lerp(target, distance);
  const bend = distance * (1 - distance);
  out.x -= (target.y - origin.y) * bend * 0.56;
  out.y += (target.x - origin.x) * bend * 0.56;
  out.z += 0.82 * bend;
  return out;
}
export class NumberOrbit {
  scene = new Scene();
  private glyphs = new Map<string, BufferGeometry>();
  private slots: Mesh<BufferGeometry, MeshPhongMaterial>[] = [];
  private track = new LineLoop(
    new BufferGeometry().setFromPoints(Array.from({ length: 96 }, (_, i) => ellipse((i * Math.PI) / 48))),
    new LineBasicMaterial({ color: ice, transparent: true, opacity: 0.27, depthWrite: false }),
  );
  private ripple = new LineLoop(
    new BufferGeometry().setFromPoints(
      Array.from(
        { length: 64 },
        (_, i) => new Vector3(Math.cos((i * Math.PI) / 32), Math.sin((i * Math.PI) / 32), 0),
      ),
    ),
    new LineBasicMaterial({ color: gold, transparent: true, depthWrite: false }),
  );
  private trail = new Line(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(new Float32Array(25 * 3), 3)),
    new LineBasicMaterial({ color: gold, transparent: true, depthWrite: false }),
  );
  private sample = new Vector3();
  constructor() {
    this.trail.frustumCulled = false;
    this.scene.add(this.ripple, this.trail);
    const light = new DirectionalLight(0xfff8ea, 2.6);
    light.position.set(-3, 5, 4);
    this.scene.add(this.track, light, new AmbientLight(0xffffff, 0.55));
  }
  update(cue: OrbitCue, time: number, focus: AttentionPoint, yaw: number, pulse: number) {
    this.trail.visible = this.ripple.visible = false;
    const targets = ATTENTION_POINTS[focus];
    const n = cue.digits.length;
    const target =
      targets.length && cue.active !== undefined ? targets[cue.active % targets.length] : undefined;
    this.slots.forEach((mesh, i) => (mesh.visible = i < n));
    for (let i = 0; i < n; i++) {
      const digit = cue.digits[i];
      if (!this.glyphs.has(digit)) this.glyphs.set(digit, glyph(digit));
      const geometry = this.glyphs.get(digit)!;
      let mesh = this.slots[i];
      if (!mesh) {
        mesh = new Mesh(
          geometry,
          new MeshPhongMaterial({ transparent: true, shininess: 32, specular: 0xffffff, depthWrite: false }),
        );
        this.scene.add(mesh);
        this.slots.push(mesh);
      }
      mesh.geometry = geometry;
      const angle = (2 * Math.PI * i) / n + time * 0.35;
      const p = ellipse(angle),
        front = (Math.sin(angle) + 1) / 2;
      const strength = i === cue.active ? pulse : 0;
      if (strength && targets.length) {
        const [x, y, z] = targets[i % targets.length];
        const end = new Vector3(
          x * Math.cos(yaw) + z * Math.sin(yaw),
          y,
          z * Math.cos(yaw) - x * Math.sin(yaw) + 0.06,
        );
        const progress = cue.progress ?? 0.5;
        const distance = smooth(Math.min(progress, 1 - progress) / 0.4);
        const wave = Math.max(0, (progress - 0.36) / 0.64);
        this.ripple.visible = wave > 0;
        this.ripple.position.copy(end);
        this.ripple.scale.setScalar(0.12 + 0.32 * wave);
        this.ripple.material.opacity = 0.82 * Math.sin(Math.PI * wave) * (1 - wave);
        this.trail.visible = true;
        this.trail.material.opacity = 0.65 * strength;
        const points = this.trail.geometry.getAttribute('position');
        for (let j = 0; j < points.count; j++) {
          const sample = travel(this.sample, p, end, (distance * j) / (points.count - 1));
          points.setXYZ(j, sample.x, sample.y, sample.z);
        }
        points.needsUpdate = true;
        p.copy(this.sample);
      }
      mesh.position.copy(p);
      mesh.rotation.set(
        0.16 * Math.sin(angle),
        0.42 * Math.cos(angle) * (1 - strength),
        -0.08 * Math.cos(angle),
      );
      mesh.scale.setScalar((n > 11 ? 0.16 : 0.215) + 0.052 * front + 0.095 * strength);
      const mat = mesh.material;
      mat.color.copy(ice).lerp(gold, Math.min(1, strength * 3));
      mat.emissive.copy(mat.color).multiplyScalar(0.42 + 0.38 * strength);
      // Dim a passing glyph when it would compete with the point of attention.
      const clearance =
        target && i !== cue.active ? Math.min(1, Math.hypot(p.x - target[0], p.y - target[1]) / 0.48) : 1;
      mat.opacity = Math.min(1, 0.32 + 0.7 * front + strength) * (1 - (1 - clearance) * pulse);
      mesh.renderOrder = i === cue.active ? 2 : 1;
    }
  }
  dispose() {
    this.ripple.geometry.dispose();
    this.ripple.material.dispose();
    this.trail.geometry.dispose();
    this.trail.material.dispose();
    this.track.geometry.dispose();
    this.track.material.dispose();
    this.glyphs.forEach((g) => g.dispose());
    this.slots.forEach((m) => m.material.dispose());
  }
}
