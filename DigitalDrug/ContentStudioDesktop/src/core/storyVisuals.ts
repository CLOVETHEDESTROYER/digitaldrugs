import { Camera, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import liquidLight from './liquid-light.glsl?raw';
import sacredGeometry from './sacred-geometry.glsl?raw';
import { SACRED_VISUALS } from './visualCatalog';

export const storyVisuals = [
  { id: 'zenwave-brand-signal', title: 'ZenWave 3D Signal', collection: 'brand', authorPreset: 'ZenWave · original website Blender model' },
  { id: 'three-emerald-spiral', title: 'Emerald Spiral', collection: 'story', authorPreset: 'ZenWave · particle tunnel' },
  { id: 'three-liquid-light', title: 'Liquid Light', collection: 'story', authorPreset: 'ZenWave · story studio' },
  ...SACRED_VISUALS.map(visual => ({ id: visual.id, title: visual.title, collection: 'sacred', authorPreset: 'ZenWave · sacred geometry · WebGL port' })),
];

const spiral = `
vec3 paint(vec2 p) {
  p -= vec2(0.12 * sin(t * 0.14), -0.12 + 0.06 * cos(t * 0.17));
  float radius = max(length(p), 0.0001);
  // Equal intervals in log radius put progressively smaller rings in the distance.
  float depth = log(radius) / 0.145 - t * 0.55;
  float angle = atan(p.y, p.x) + 0.34 * log(radius) + 0.085 * t;
  vec2 cell = fract(vec2(angle * 24.0 / 6.2831853, depth) + 0.5) - 0.5;
  float distanceToDot = length(cell * vec2(1.8, 1.0));
  float edge = min(0.17, 1.5 / (resolution.y * radius * 0.145));
  float dotLight = 1.0 - smoothstep(0.14 - edge, 0.14 + edge, distanceToDot);
  float fade = smoothstep(0.014, 0.23, radius);
  return vec3(0.27, 0.95, 0.09) * dotLight * fade * (0.82 + 0.18 * level);
}`;

const current = `
const vec3 u_deep = vec3(0.015, 0.018, 0.08);
const vec3 u_mid = vec3(0.026, 0.16, 0.36);
const vec3 u_hot = vec3(0.06, 0.76, 0.72);
const vec3 u_accent = vec3(0.8, 0.68, 1.0);
` + liquidLight + `
vec3 paint(vec2 p) {
  return liquidLight(p, t, level * 0.55, level * 0.35, level * 0.25, level);
}`;

export class StoryVisualRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new Camera();
  private geometry = new PlaneGeometry(2, 2);
  private material: ShaderMaterial;

  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, id: string) {
    this.renderer = new WebGLRenderer({ canvas, context });
    this.renderer.setSize(canvas.width, canvas.height, false);
    const sacred = SACRED_VISUALS.find(visual => visual.id === id);
    const shader = sacred ? sacredGeometry + `
      vec3 paint(vec2 point) {
        SacredUniforms u = SacredUniforms(t, 1.0, level, level, level, level);
        vec2 p = point * 0.58;
        return ${sacred.field};
      }` : id === 'three-emerald-spiral' ? spiral : current;
    this.material = new ShaderMaterial({
      uniforms: { resolution: { value: new Vector2(canvas.width, canvas.height) }, t: { value: 0 }, level: { value: 0 } },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform vec2 resolution;
        uniform float t;
        uniform float level;
        ${shader}
        void main() {
          vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);
          gl_FragColor = vec4(paint(p), 1.0);
        }`,
    });
    this.scene.add(new Mesh(this.geometry, this.material));
  }

  render(time: number, waveform: Uint8Array) {
    let power = 0;
    for (const sample of waveform) power += ((sample - 128) / 128) ** 2;
    this.material.uniforms.level.value = Math.min(1, 3 * Math.sqrt(power / waveform.length));
    this.material.uniforms.t.value = time;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
  }
}
