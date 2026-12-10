import { Camera, Color, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import field from './immersive.glsl?raw';
import { IMMERSIVE_VISUALS, visualColors, type VisualDesign } from './visualDesign';

export class ImmersiveRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new Camera();
  private geometry = new PlaneGeometry(2, 2);
  private material: ShaderMaterial;
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, id: string, private design: VisualDesign) {
    const spec = IMMERSIVE_VISUALS.find(v => v.id === id)!;
    const colors = visualColors(id, design);
    this.renderer = new WebGLRenderer({ canvas, context });
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.material = new ShaderMaterial({
      defines: { SCENE: spec.scene, OCTAVES: design.detail === 'light' ? 3 : 5, LAYERS: design.detail === 'light' ? 5 : 9 },
      uniforms: {
        resolution: { value: new Vector2(canvas.width, canvas.height) }, clockTime: { value: 0 }, drive: { value: 0 },
        depth: { value: design.depth }, movement: { value: design.movement },
        colorA: { value: new Color(colors[0]) }, colorB: { value: new Color(colors[1]) }, colorC: { value: new Color(colors[2]) },
      },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: field,
    });
    this.scene.add(new Mesh(this.geometry, this.material));
  }
  render(time: number, waveform: Uint8Array) {
    let sum = 0;
    for (const x of waveform) sum += ((x - 128) / 128) ** 2;
    this.material.uniforms.drive.value = Math.min(1, Math.sqrt(sum / waveform.length) * 4) * this.design.response;
    this.material.uniforms.clockTime.value = time * this.design.speed;
    this.renderer.render(this.scene, this.camera);
  }
  dispose() { this.geometry.dispose(); this.material.dispose(); this.renderer.dispose(); }
}
