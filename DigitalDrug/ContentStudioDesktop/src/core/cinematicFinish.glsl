uniform sampler2D emission;
uniform vec2 resolution, center;
uniform float scale, clockTime, pulse, drive;
uniform vec3 primary, secondary;
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  vec2 p = (gl_FragCoord.xy - center) / scale;
  float radius = length(p);
  float t = clockTime * .035;
  vec2 q = p * 1.7 + vec2(t, -t);
  float clouds = noise(q) * .54 + noise(q * 2.7 + t) * .28 + noise(q * 6.6) * .14;
  vec3 mist = mix(secondary, primary, smoothstep(-1., 1., p.x * .7 + p.y * .4 + clouds - .5));
  float halo = exp(-3.1 * abs(radius - .83));
  vec3 sky = vec3(.012, .015, .043) + mist * (.025 + clouds * clouds * .35) * (.34 + halo);
  float lod = max(1., log2(scale * .017));
  vec3 light = texture2D(emission, uv).rgb;
  // Use the emission mip pyramid only for luminous geometry. Text is composited later.
  vec3 glow = textureLod(emission, uv, lod).rgb;
  glow += textureLod(emission, uv, lod + 1.8).rgb * 1.15;
  glow += textureLod(emission, uv, lod + 3.4).rgb * 1.28;
  vec3 color = sky + light * 1.4 + glow * (.87 + pulse * .25 + drive * .16);
  color = 1. - exp(-color * 1.21);
  color += vec3(hash(gl_FragCoord.xy) - .5) * .021;
  gl_FragColor = vec4(color, 1.);
}
