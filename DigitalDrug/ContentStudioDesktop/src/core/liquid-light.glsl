// Adapted from TikTokDownloader, AudioReactiveVisualizer.tsx.
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  float n = hash21(p);
  return vec2(n, hash21(p + n + 19.19));
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * valueNoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    amplitude *= 0.5;
  }
  return value;
}

vec3 liquidLight(vec2 p, float time, float bass, float mid, float treble, float energy) {
  float impact = pow(clamp(bass * 1.25, 0.0, 1.0), 0.70);
  vec2 drift = vec2(time * 0.060, -time * 0.035);
  vec2 q = vec2(
    fbm(p * 1.10 + drift + vec2(0.0, bass * 0.70)),
    fbm(p * 1.10 - drift + vec2(4.7, mid * 0.55))
  );
  vec2 flow = p * 1.85 + (q - 0.5) * (2.4 + impact * 1.7);
  float field = fbm(flow + time * 0.10);
  float ribbons = sin(flow.x * 3.0 + flow.y * 2.1 + field * 7.0 - time * (0.72 + bass * 0.55));
  float folds = sin((flow.y - field * 1.8) * 5.4 + time * 0.48);
  float light = smoothstep(-0.50, 0.86, ribbons * 0.60 + folds * 0.26 + field * 0.95 - 0.38);
  float lace = pow(clamp(1.0 - abs(ribbons), 0.0, 1.0), 7.0) * (0.20 + treble * 0.95);
  float cloud = smoothstep(0.34, 0.80, field);
  vec3 color = mix(u_deep * 0.22, u_mid, cloud);
  color = mix(color, u_hot, light * (0.48 + impact * 0.36));
  color = mix(color, u_accent, lace * 0.65);
  color += u_hot * exp(-dot(p - vec2(sin(time * 0.13) * 0.25, cos(time * 0.09) * 0.18), p - vec2(sin(time * 0.13) * 0.25, cos(time * 0.09) * 0.18)) * 4.0) * (0.12 + energy * 0.55);
  return color * (0.90 + energy * 0.38);
}

