import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer } from 'three';

/** Maps iconic frequencies (174–963 Hz) to distinct Chladni standing-wave mode pairs (n, m). */
export function chladniModesForHz(hz: number): [number, number] {
  if (hz <= 0) return [3, 5];
  const table: [number, [number, number]][] = [
    [174, [2, 3]],
    [285, [2, 5]],
    [396, [3, 4]],
    [417, [3, 5]],
    [432, [3, 7]],
    [528, [4, 7]],
    [639, [5, 7]],
    [741, [5, 8]],
    [777, [5, 9]],
    [852, [6, 9]],
    [888, [7, 10]],
    [963, [8, 11]],
  ];
  let best = table[0];
  let bestDiff = Math.abs(hz - best[0]);
  for (const entry of table) {
    const diff = Math.abs(hz - entry[0]);
    if (diff < bestDiff) {
      best = entry;
      bestDiff = diff;
    }
  }
  return best[1];
}

function hexToVec3(hex: string): Vector3 {
  const clean = hex.replace('#', '');
  const v = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  return new Vector3(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
}

const VERT = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_level;
uniform vec2 u_modes;
uniform vec3 u_primary;
uniform vec3 u_secondary;

float chladni(vec2 p, float n, float m) {
  const float PI = 3.14159265;
  return cos(n * PI * p.x) * cos(m * PI * p.y) - cos(m * PI * p.x) * cos(n * PI * p.y);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  float r = length(uv);
  float ang = atan(uv.y, uv.x);

  // Slow rotation & subtle harmonic breathing
  float rot = u_time * 0.14;
  mat2 R = mat2(cos(rot), -sin(rot), sin(rot), cos(rot));
  vec2 p = R * uv * (1.72 + 0.06 * sin(u_time * 1.1) - u_level * 0.08);

  // Morph smoothly between primary (n, m) and a harmonically related overtone
  float morph = 0.5 + 0.5 * sin(u_time * 0.35);
  float c1 = chladni(p, u_modes.x, u_modes.y);
  float c2 = chladni(p, u_modes.x + 1.0, u_modes.y + 2.0);
  float field = mix(c1, c2, morph * 0.38);

  // Radial cymatic water-ripple standing waves
  float ripple = sin(r * (22.0 + u_modes.y * 2.2) - u_time * 2.4 + cos(ang * u_modes.x) * 1.5);
  float nodal = exp(-abs(field) * (13.0 - u_level * 3.5));
  float fine = exp(-abs(field) * 34.0);
  float ring = exp(-abs(r - 0.44) * 45.0) * 0.55;

  // Circular resonance plate mask
  float plate = smoothstep(0.50, 0.34, r);
  float glow = nodal * plate;

  vec3 col = vec3(0.012, 0.016, 0.032);
  col += u_primary * glow * (0.85 + 0.55 * u_level);
  col += u_secondary * fine * plate * (0.9 + 0.6 * u_level);
  col += mix(u_primary, u_secondary, 0.5) * max(0.0, ripple) * 0.14 * plate * (0.6 + u_level);
  col += u_primary * ring * (0.7 + 0.4 * sin(u_time * 2.0));
  col += vec3(1.0, 0.97, 0.9) * fine * fine * plate * 0.65;

  // Soft vignette
  col *= smoothstep(0.85, 0.15, r);
  gl_FragColor = vec4(col, 1.0);
}
`;

export class CymaticsRenderer {
  readonly canvas = document.createElement('canvas');
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private geometry = new PlaneGeometry(2, 2);

  constructor(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
    const gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) throw new Error('WebGL 2 is unavailable for Cymatics.');
    this.renderer = new WebGLRenderer({ canvas: this.canvas, context: gl, alpha: false, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height, false);
    this.material = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        u_res: { value: new Vector2(width, height) },
        u_time: { value: 0 },
        u_level: { value: 0 },
        u_modes: { value: new Vector2(4, 7) },
        u_primary: { value: hexToVec3('#ffd859') },
        u_secondary: { value: hexToVec3('#34e7ff') },
      },
    });
    this.scene.add(new Mesh(this.geometry, this.material));
  }

  render(time: number, level: number, hz: number, primaryHex: string, secondaryHex: string) {
    const [n, m] = chladniModesForHz(hz);
    this.material.uniforms.u_time.value = time;
    this.material.uniforms.u_level.value = level;
    this.material.uniforms.u_modes.value.set(n, m);
    this.material.uniforms.u_primary.value.copy(hexToVec3(primaryHex));
    this.material.uniforms.u_secondary.value.copy(hexToVec3(secondaryHex));
    this.renderer.render(this.scene, this.camera);
    return this.canvas;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.renderer.dispose();
    this.canvas.width = this.canvas.height = 1;
  }
}
