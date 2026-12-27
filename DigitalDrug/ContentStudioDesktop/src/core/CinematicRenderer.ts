import {
  AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, LinearMipmapLinearFilter,
  LineSegments, Mesh, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Points, Scene,
  ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { ATTENTION_POINTS, energyBodyGeometry, type AttentionPoint } from './energyBody';
import { visualColors, type CinematicId, type EnvironmentId, type VisualDesign } from './visualDesign';
import vertexShader from './cinematic.glsl?raw';
import finishShader from './cinematicFinish.glsl?raw';

import { bodyChannels, flowTarget, type BodyFlow } from './bodyFlow';
import { NumberOrbit, type OrbitCue } from './NumberOrbit';
export type CinematicFrame = {
  orbit?: OrbitCue;
  flow?: BodyFlow;
  x: number; y: number; scale: number; pulse: number; focus: AttentionPoint;
};

const modes = {
  'cinematic-solar': 'SOLAR', 'cinematic-tidal': 'TIDAL',
  'cinematic-lotus': 'LOTUS', 'cinematic-body': 'AURA',
};

function geometryFrom(values: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(values, 3));
  return geometry;
}

function filaments(count: number, segments: number) {
  const vertices: number[] = [], indices: number[] = [];
  for (let strand = 0; strand < count; strand++) {
    for (let j = 0; j < segments; j++) {
      const index = strand * segments + j;
      vertices.push(j * Math.PI * 2 / segments, strand / count, 0);
      indices.push(index, strand * segments + (j + 1) % segments);
    }
  }
  const geometry = geometryFrom(vertices);
  geometry.setIndex(indices);
  return geometry;
}

// Seeded positions keep preview, seek and frame-by-frame export in sync.
function particles(count: number, stars: boolean) {
  let seed = 411;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const vertices: number[] = [];
  for (let i = 0; i < count; i++) {
    if (stars) vertices.push((random() - .5) * 7, (random() - .5) * 7, -random() * 1.9);
    else vertices.push(random() * Math.PI * 2, random(), (random() - .5) * .38);
  }
  return geometryFrom(vertices);
}

const lightShader = `
varying vec3 lightColor;
varying float brightness;
void main() {
  float opacity = brightness;
  #ifndef STRANDS
    opacity *= 1. - smoothstep(.12, .5, length(gl_PointCoord - .5));
  #endif
  gl_FragColor = vec4(lightColor * opacity, 1.);
}`;

export class CinematicRenderer {
  private renderer: WebGLRenderer;
  private camera: PerspectiveCamera;
  private scene = new Scene();
  private orbit?: NumberOrbit;
  private form = new Group();
  private field = new Group();
  private channels?: Group;
  private markers: Points;
  private emission: WebGLRenderTarget;
  private screen = new Scene();
  private center = new Vector2();
  private flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private uniforms = {
    primary: { value: new Color() }, secondary: { value: new Color() }, highlight: { value: new Color() },
    clockTime: { value: 0 }, movement: { value: 1 }, depth: { value: 1 }, drive: { value: 0 },
    flowLevel: { value: 0 }, region: { value: new Vector3() },
    wavefront: { value: 0 }, digitColor: { value: new Color() },
    pixelScale: { value: 1 }, pulse: { value: 0 },
  };

  constructor(private canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
    private id: Exclude<CinematicId, EnvironmentId>, private design: VisualDesign) {
    const { width, height } = canvas;
    this.renderer = new WebGLRenderer({ canvas, context });
    this.renderer.setSize(width, height, false);
    this.camera = new PerspectiveCamera(40, width / height, .1, 40);
    this.emission = new WebGLRenderTarget(width, height, {
      depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
    });
    this.setDesign(design);
    this.createLights();
    const markers = geometryFrom([0, 0, 0, 0, 0, 0]);
    this.markers = new Points(markers, new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: `uniform float pulse, pixelScale, clockTime, flowLevel;
        uniform vec3 region;
        varying float intensity;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          float hit = 1. - smoothstep(.01, .1, distance(position, region));
          float activePulse = pulse * mix(1., hit, min(1., flowLevel*2.));
          intensity = mix(1., .48 + .32*activePulse, min(1., flowLevel*2.));
          gl_PointSize = pixelScale * (.35 + .105 * activePulse + .026 * sin(clockTime * 1.4))
            * mix(1., .68 + .12*activePulse, min(1., flowLevel*2.));
        }`,
      fragmentShader: `uniform vec3 highlight;
        varying float intensity;
        void main() {
          float r = length(gl_PointCoord - .5);
          float ring = exp(-150. * abs(r - .32));
          vec3 core = mix(vec3(1., .45, .08), highlight, exp(-12. * r));
          vec3 light = core * (1.5 * exp(-9. * r) + ring);
          gl_FragColor = vec4(light, intensity * (1. - smoothstep(.25, .5, r)));
        }`,
    }));
    this.markers.frustumCulled = false;
    this.markers.renderOrder = 1;
    this.form.add(this.markers);
    this.screen.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      uniforms: { ...this.uniforms, resolution: { value: new Vector2(width, height) },
        emission: { value: this.emission.texture }, center: { value: this.center },
        scale: this.uniforms.pixelScale },
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: finishShader, depthWrite: false, depthTest: false,
    })));
  }

  setDesign(design: VisualDesign) {
    this.design = design;
    const [primary, secondary, highlight] = visualColors(this.id, design);
    this.uniforms.primary.value.set(primary).convertLinearToSRGB();
    this.uniforms.secondary.value.set(secondary).convertLinearToSRGB();
    this.uniforms.highlight.value.set(highlight).convertLinearToSRGB();
    this.uniforms.movement.value = design.movement;
    this.uniforms.depth.value = design.depth;
  }

  private createLights() {
    const { design, id } = this;
    const light = design.detail === 'light';
    const body = id === 'cinematic-body';
    const strands = body ? 18 : 54;
    this.scene.add(this.form, this.field);
    this.addLight(this.scene, particles(light ? 1300 : 3800, true), 'STARS', false);
    this.addLight(this.field, filaments(light ? strands / 2 : strands, light ? 240 : 480), modes[id], true);
    this.addLight(this.field, particles(light ? 550 : 1600, false), modes[id], false);
    if (body) {
      const mesh = energyBodyGeometry(light);
      this.addLight(this.form, mesh.geometry, 'BODY', false);
      this.addLight(this.form, mesh.lines, 'BODY', true);
    }
  }

  private addLight(parent: Group | Scene, geometry: BufferGeometry, mode: string, lines: boolean) {
    const material = new ShaderMaterial({
      uniforms: this.uniforms, defines: { [mode]: 1, ...(lines ? { STRANDS: 1 } : {}) },
      vertexShader, fragmentShader: lightShader,
      blending: AdditiveBlending, transparent: true, depthWrite: false, depthTest: false,
    });
    const object = lines ? new LineSegments(geometry, material) : new Points(geometry, material);
    object.frustumCulled = false;
    parent.add(object);
  }

  render(time: number, waveform: Uint8Array, frame?: CinematicFrame) {
    let power = 0;
    for (const sample of waveform) power += ((sample - 128) / 128) ** 2;
    this.draw(time, Math.min(1, Math.sqrt(power / waveform.length) * 4), frame);
  }

  draw(time: number, level: number, frame?: CinematicFrame) {
    const { width, height } = this.canvas;
    const t = time * this.design.speed;
    const motion = this.design.movement;
    const x = frame?.x ?? width / 2, y = frame?.y ?? height / 2;
    const scale = frame?.scale ?? Math.min(width, height) * .436;
    this.uniforms.clockTime.value = t;
    this.uniforms.drive.value = level * this.design.response;
    this.uniforms.pulse.value = frame?.pulse ?? 0;
    this.uniforms.pixelScale.value = scale;
    this.center.set(x, height - y);
    this.camera.position.z = height / (2 * Math.tan(this.camera.fov * Math.PI / 360) * scale);
    this.camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    const spin = this.id === 'cinematic-body' ? .08 * Math.sin(t * .18) : .041 * t;
    this.field.rotation.set(.062 * Math.cos(.34 * t) * motion, .1 * Math.sin(.23 * t) * motion, spin);
    this.form.rotation.y = .165 * Math.sin(t * .31) * motion;
    const focus = frame?.focus ?? 'none';
    const points = ATTENTION_POINTS[focus];
    const flow = this.id === 'cinematic-body' ? frame?.flow : undefined;
    const strength = flow?.level === 'radiant' ? 1 : flow?.level === 'soft' ? .46 : 0;
    this.uniforms.flowLevel.value = strength;
    if (strength && flow) {
      if (!this.channels) {
        this.channels = new Group();
        const paths = bodyChannels(this.design.detail === 'light');
        this.addLight(this.channels, paths.lines, 'CHANNEL', true);
        this.addLight(this.channels, paths.points, 'CHANNEL', false);
        this.form.add(this.channels);
      }
      const target = flowTarget(focus, flow.index);
      if (target) this.uniforms.region.value.fromArray(target);
      else this.uniforms.region.value.set(0, 5, 0);
      this.uniforms.wavefront.value = flow.progress;
      this.uniforms.digitColor.value.setHSL(.46 + (flow.digit ?? 0) * .034, .91, .57);
    }
    if (this.channels) this.channels.visible = !!strength;
    this.markers.visible = this.id === 'cinematic-body' && points.length > 0;
    if (this.markers.visible) {
      const attribute = this.markers.geometry.getAttribute('position');
      points.forEach(([px, py, pz], i) => attribute.setXYZ(i, px, py, pz));
      attribute.needsUpdate = true;
      this.markers.geometry.setDrawRange(0, points.length);
    }
    this.renderer.setRenderTarget(this.emission);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.screen, this.flatCamera);
    if (this.id === 'cinematic-body' && frame?.orbit) {
      this.orbit ??= new NumberOrbit();
      this.orbit.update(frame.orbit, t, frame.focus, this.form.rotation.y, frame.pulse);
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(this.orbit.scene, this.camera);
      this.renderer.autoClear = true;
    }
    return this.canvas;
  }

  dispose() {
    for (const scene of [this.scene, this.screen]) {
      scene.traverse(object => {
        if (object instanceof Mesh || object instanceof Points || object instanceof LineSegments) {
          object.geometry.dispose();
          object.material.dispose();
        }
      });
    }
    this.orbit?.dispose();
    this.emission.dispose();
    this.renderer.dispose();
  }
}
