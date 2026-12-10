import { AdditiveBlending, AmbientLight, BufferGeometry, Color, DirectionalLight, EdgesGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, Points, PointsMaterial, Scene, TorusGeometry, WebGLRenderer } from 'three';
import { visualColors, type VisualDesign } from './visualDesign';

/** An actual lit, faceted object, orbit cages and a deterministic particle field. */
export class CrystalRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private crystal = new Group();
  private orbits = new Group();
  private stars: Points;
  private materials: (MeshPhysicalMaterial | MeshBasicMaterial | LineBasicMaterial | PointsMaterial)[] = [];
  private geometries: BufferGeometry[] = [];
  private shell: MeshPhysicalMaterial;
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext, private design: VisualDesign) {
    const colors = visualColors('immersive-crystal', design);
    this.renderer = new WebGLRenderer({ canvas, context, antialias: true });
    this.renderer.setSize(canvas.width, canvas.height, false);
    this.renderer.setClearColor(0x030610);
    this.camera = new PerspectiveCamera(42, canvas.width / canvas.height, .1, 60);
    // Fit both portrait and landscape without clipping the orbit rings.
    this.camera.position.z = Math.max(7.2, 4.8 / this.camera.aspect);
    this.scene.add(new AmbientLight(colors[0], 1.6));
    for (const [color, x, y, z, intensity] of [[colors[2], -3, 4, 5, 4], [colors[1], 4, 1, -2, 5], [colors[0], 0, -4, 3, 3]] as const) {
      const light = new DirectionalLight(color, intensity); light.position.set(x, y, z); this.scene.add(light);
    }
    const geo = new IcosahedronGeometry(1.12, 0); geo.scale(.84, 1.6, .84); this.geometries.push(geo);
    this.shell = new MeshPhysicalMaterial({ color: colors[0], metalness: .32, roughness: .14, clearcoat: 1, clearcoatRoughness: .07, flatShading: true, transparent: true, opacity: .76, depthWrite: false });
    this.materials.push(this.shell);
    this.crystal.add(new Mesh(geo, this.shell));
    const edge = new EdgesGeometry(geo), wire = new LineBasicMaterial({ color: colors[2], transparent: true, opacity: .68 });
    this.geometries.push(edge); this.materials.push(wire); this.crystal.add(new LineSegments(edge, wire));
    const coreGeo = new IcosahedronGeometry(.52, 1), coreMat = new MeshBasicMaterial({ color: colors[1], wireframe: true, transparent: true, opacity: .6, blending: AdditiveBlending });
    this.geometries.push(coreGeo); this.materials.push(coreMat); this.crystal.add(new Mesh(coreGeo, coreMat));
    for (let i = 0; i < 4; i++) {
      const ringGeo = new TorusGeometry(1.7 + i * .2, .009, 5, design.detail === 'light' ? 72 : 144);
      const ringMat = new MeshBasicMaterial({ color: colors[i % 3], transparent: true, opacity: .35 + i * .1 });
      this.geometries.push(ringGeo); this.materials.push(ringMat);
      const ring = new Mesh(ringGeo, ringMat); ring.rotation.set(.4 + i * .64, i * .49, i * .6); this.orbits.add(ring);
    }
    const particleGeo = new BufferGeometry(), positions: number[] = [], vertexColors: number[] = [];
    const count = design.detail === 'light' ? 180 : 480;
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963, r = 3.1 + (Math.sin(i * 73.41) * .5 + .5) * 4.;
      positions.push(Math.cos(a) * r, Math.sin(a) * r, -2 - (i % 29) * .19);
      const color = new Color(colors[i % 3]); vertexColors.push(color.r, color.g, color.b);
    }
    particleGeo.setAttribute('position', new Float32BufferAttribute(positions, 3)); particleGeo.setAttribute('color', new Float32BufferAttribute(vertexColors, 3));
    const starMat = new PointsMaterial({ size: .022, vertexColors: true, transparent: true, opacity: .72, blending: AdditiveBlending });
    this.geometries.push(particleGeo); this.materials.push(starMat);
    this.stars = new Points(particleGeo, starMat); this.scene.add(this.stars, this.crystal, this.orbits);
  }
  render(time: number, waveform: Uint8Array) {
    const t = time * this.design.speed, m = this.design.movement;
    let sum = 0; for (const x of waveform) sum += ((x - 128) / 128) ** 2;
    const drive = Math.min(1, Math.sqrt(sum / waveform.length) * 4) * this.design.response;
    this.crystal.rotation.set(Math.sin(t * .11) * .16 * m, t * .18, Math.sin(t * .09) * .12 * m);
    this.crystal.position.y = Math.sin(t * .18) * .13 * m;
    this.crystal.scale.setScalar(1 + drive * .04);
    this.shell.emissive.set(visualColors('immersive-crystal', this.design)[1]); this.shell.emissiveIntensity = .045 + drive * .1;
    this.orbits.rotation.set(t * .055, t * .075, t * -.035);
    this.orbits.scale.setScalar(.85 + this.design.depth * .15);
    this.stars.rotation.z = t * .007; this.stars.position.x = Math.sin(t * .07) * .16 * m;
    this.renderer.render(this.scene, this.camera);
  }
  dispose() { for (const g of this.geometries) g.dispose(); for (const m of this.materials) m.dispose(); this.renderer.dispose(); }
}
