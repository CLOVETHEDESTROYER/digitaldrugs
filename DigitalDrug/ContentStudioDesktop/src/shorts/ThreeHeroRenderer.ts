import {
  AmbientLight,
  Color,
  DirectionalLight,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshPhysicalMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Scene,
  TetrahedronGeometry,
  TorusGeometry,
  TorusKnotGeometry,
  WebGLRenderer,
} from 'three';
import { cloneBrandModel } from '../core/branding.ts';

export type ThreeHeroKind = '3d-zenwave-signal' | '3d-merkaba' | '3d-torus-field' | '3d-crystal-pyramid';

export class ThreeHeroRenderer {
  readonly canvas = document.createElement('canvas');
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private root = new Group();
  private currentKind: ThreeHeroKind | null = null;
  private emissiveMats: MeshPhysicalMaterial[] = [];

  constructor(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    const gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) throw new Error('WebGL 2 is unavailable for 3D centerpieces.');
    this.renderer = new WebGLRenderer({ canvas: this.canvas, context: gl, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);

    this.camera = new PerspectiveCamera(36, width / height, 0.1, 100);
    this.camera.position.set(0, 0, 6.2);

    this.scene.add(new AmbientLight(0xffffff, 0.7));
    const key = new DirectionalLight(0xfff4d6, 2.4);
    key.position.set(3, 4, 5);
    const rim = new DirectionalLight(0x34e7ff, 2.2);
    rim.position.set(-4, -2, 3);
    const back = new DirectionalLight(0x9863ff, 1.8);
    back.position.set(0, 3, -4);
    this.scene.add(key, rim, back, this.root);
  }

  private clearRoot() {
    while (this.root.children.length) {
      const child = this.root.children[0];
      this.root.remove(child);
      child.traverse(node => {
        if (node instanceof Mesh || node instanceof LineSegments) {
          node.geometry.dispose();
          if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
          else node.material.dispose();
        }
      });
    }
    this.emissiveMats = [];
  }

  private buildKind(kind: ThreeHeroKind, primaryHex: string, secondaryHex: string) {
    this.clearRoot();
    this.currentKind = kind;
    const primary = new Color(primaryHex);
    const secondary = new Color(secondaryHex);

    if (kind === '3d-zenwave-signal') {
      try {
        const model = cloneBrandModel();
        model.scale.setScalar(0.24);
        model.traverse(node => {
          if (node instanceof Mesh) {
            const mat = new MeshPhysicalMaterial({
              color: primary,
              emissive: secondary,
              emissiveIntensity: 0.35,
              metalness: 0.72,
              roughness: 0.18,
              clearcoat: 1,
            });
            node.material = mat;
            this.emissiveMats.push(mat);
          }
        });
        this.root.add(model);
        return;
      } catch {
        // Fall through to crystalline octahedron if GLB isn't loaded
      }
    }

    if (kind === '3d-merkaba') {
      const matA = new MeshPhysicalMaterial({
        color: primary,
        emissive: primary,
        emissiveIntensity: 0.28,
        metalness: 0.65,
        roughness: 0.15,
        clearcoat: 1,
        transparent: true,
        opacity: 0.78,
      });
      const matB = new MeshPhysicalMaterial({
        color: secondary,
        emissive: secondary,
        emissiveIntensity: 0.3,
        metalness: 0.65,
        roughness: 0.15,
        clearcoat: 1,
        transparent: true,
        opacity: 0.78,
      });
      this.emissiveMats.push(matA, matB);

      const tetA = new TetrahedronGeometry(1.55);
      const meshA = new Mesh(tetA, matA);
      const edgesA = new LineSegments(new EdgesGeometry(tetA), new LineBasicMaterial({ color: 0xfff8e6 }));
      meshA.add(edgesA);

      const tetB = new TetrahedronGeometry(1.55);
      const meshB = new Mesh(tetB, matB);
      meshB.rotation.set(Math.PI, 0, Math.PI / 2);
      const edgesB = new LineSegments(new EdgesGeometry(tetB), new LineBasicMaterial({ color: secondary }));
      meshB.add(edgesB);

      this.root.add(meshA, meshB);
      return;
    }

    if (kind === '3d-torus-field') {
      const geom = new TorusKnotGeometry(1.05, 0.28, 140, 24, 2, 3);
      const mat = new MeshPhysicalMaterial({
        color: primary,
        emissive: secondary,
        emissiveIntensity: 0.32,
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1,
      });
      this.emissiveMats.push(mat);
      const knot = new Mesh(geom, mat);
      const ring = new Mesh(
        new TorusGeometry(1.75, 0.025, 12, 96),
        new MeshPhysicalMaterial({ color: secondary, emissive: secondary, emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.2 }),
      );
      ring.rotation.x = Math.PI / 2.6;
      this.root.add(knot, ring);
      return;
    }

    // 3d-crystal-pyramid
    const oct = new OctahedronGeometry(1.38, 0);
    const mat = new MeshPhysicalMaterial({
      color: primary,
      emissive: primary,
      emissiveIntensity: 0.25,
      metalness: 0.75,
      roughness: 0.12,
      clearcoat: 1,
      transparent: true,
      opacity: 0.85,
    });
    this.emissiveMats.push(mat);
    const crystal = new Mesh(oct, mat);
    crystal.add(new LineSegments(new EdgesGeometry(oct), new LineBasicMaterial({ color: 0xfff8e6 })));

    const ringA = new Mesh(
      new TorusGeometry(1.85, 0.024, 12, 96),
      new MeshPhysicalMaterial({ color: secondary, emissive: secondary, emissiveIntensity: 0.7, metalness: 0.8, roughness: 0.2 }),
    );
    ringA.rotation.set(Math.PI / 3, 0.3, 0);
    const ringB = new Mesh(
      new TorusGeometry(1.62, 0.02, 12, 96),
      new MeshPhysicalMaterial({ color: primary, emissive: primary, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.2 }),
    );
    ringB.rotation.set(-Math.PI / 3, -0.4, 0);
    this.root.add(crystal, ringA, ringB);
  }

  render(kind: ThreeHeroKind, time: number, level: number, primaryHex: string, secondaryHex: string) {
    if (this.currentKind !== kind) this.buildKind(kind, primaryHex, secondaryHex);
    this.root.rotation.y = time * 0.55;
    this.root.rotation.x = Math.sin(time * 0.38) * 0.24;
    const pulse = 1 + 0.04 * Math.sin(time * 2.4) + level * 0.14;
    this.root.scale.setScalar(pulse);
    for (const mat of this.emissiveMats) {
      mat.emissiveIntensity = 0.28 + level * 0.75;
    }
    this.renderer.render(this.scene, this.camera);
    return this.canvas;
  }

  dispose() {
    this.clearRoot();
    this.renderer.dispose();
    this.canvas.width = this.canvas.height = 1;
  }
}
