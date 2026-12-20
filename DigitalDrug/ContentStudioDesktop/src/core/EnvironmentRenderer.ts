import {
  Color, Data3DTexture, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RedFormat,
  RepeatWrapping, Scene, ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import { ENVIRONMENTS, visualColors, type EnvironmentId, type VisualDesign } from './visualDesign';
import type { CinematicFrame } from './CinematicRenderer';
import fragmentShader from './environments.glsl?raw';

// Single-channel, tileable volume. Seed once for identical frames on seek and export.
const side = 64;
const noise = new Uint8Array(side ** 3);
let seed = 21397;
for (let i = 0; i < noise.length; i++) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  noise[i] = seed >>> 24;
}

export class EnvironmentRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private geometry = new PlaneGeometry(2, 2);
  private volume = new Data3DTexture(noise, side, side, side);
  private material: ShaderMaterial;

  constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext,
    id: EnvironmentId, private design: VisualDesign) {
    const { width, height } = canvas;
    const spec = ENVIRONMENTS.find(v => v.id === id)!;
    const colors = visualColors(id, design).map(hex => new Color(hex).convertLinearToSRGB());
    this.renderer = new WebGLRenderer({ canvas, context: gl });
    this.renderer.setSize(width, height, false);
    const texture = this.volume;
    texture.format = RedFormat;
    texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
    texture.minFilter = texture.magFilter = LinearFilter;
    texture.needsUpdate = true;
    this.material = new ShaderMaterial({
      // The tunnel samples a narrow shell, while the cloud spans the full ray.
      defines: { [spec.mode]: 1, STEPS: design.detail === 'light' ? 12 : spec.mode === 'PASSAGE' ? 18 : 26 },
      uniforms: {
        volume: { value: texture }, center: { value: new Vector2() }, scale: { value: 1 },
        time: { value: 0 }, drive: { value: 0 }, depth: { value: design.depth },
        a: { value: colors[0] }, b: { value: colors[1] }, c: { value: colors[2] },
      },
      depthTest: false, depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader,
    });
    this.scene.add(new Mesh(this.geometry, this.material));
  }

  render(time: number, waveform?: Uint8Array, frame?: CinematicFrame) {
    const { width, height } = this.canvas;
    const u = this.material.uniforms;
    let power = 0;
    if (waveform?.length) {
      for (const x of waveform) power += ((x - 128) / 128) ** 2;
      power = Math.min(1, 4 * Math.sqrt(power / waveform.length));
    }
    u.center.value.set(frame?.x ?? width / 2, height - (frame?.y ?? height / 2));
    u.scale.value = frame?.scale ?? Math.min(width, height) * .44;
    u.time.value = time * this.design.speed * this.design.movement;
    u.drive.value = power * this.design.response + (frame?.pulse ?? 0) * .35;
    this.renderer.render(this.scene, this.camera);
    return this.canvas;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.volume.dispose();
    this.renderer.dispose();
  }
}
