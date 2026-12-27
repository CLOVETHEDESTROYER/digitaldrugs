// Filaments live in a perspective scene. Their coordinates encode the strand
// angle, cross-section and distance from the surface, respectively.
uniform float clockTime, movement, depth, pulse, drive, pixelScale;
uniform vec3 primary, secondary, highlight, region, digitColor;
uniform float flowLevel, wavefront;
#ifdef CHANNEL
  attribute vec3 channel;
#endif
varying vec3 lightColor;
varying float brightness;
const float TAU = 6.28318530718;
void main() {
  float t = clockTime;
  float a = position.x;
  float f = position.y;
  float offset = position.z;
  float breath = sin(.69 * t);
  float accent = pulse * .7 + drive * .3;
  vec3 p;
  #ifdef STARS
    p = position;
    p.xy += .028 * vec2(sin(t * .13 + p.z * 7.), cos(t * .17 + p.x * 9.)) * movement;
    p.z *= depth;
    lightColor = mix(primary, highlight, .5 + .5 * sin(p.x * 264.));
    brightness = (.42 + .26 * sin(t * .55 + p.y * 322.)) * (.4 + .6 * fract(p.x * 12.));
    gl_PointSize = max(1.3, pixelScale * (.003 + .009 * pow(fract(p.y * 86.), 6.)));
  #elif defined(CHANNEL)
    p = position;
    float chest = exp(-pow(abs(p.y - .46) * 5., 2.));
    p.x *= 1. + .022 * breath * chest * movement;
    p.z += .021 * breath * chest * movement;
    float u = channel.x;
    float branch = channel.y;
    float thread = channel.z;
    // Opposing streams braid around the spine and continue into each limb.
    float route = (thread < 0. ? 1.-u : u) + abs(branch)*.27 + thread*.15;
    float travel = fract(route*2. - t*.55);
    float spark = exp(-pow(abs(travel-.5)*16.,2.));
    float flash = exp(-pow(abs(u-wavefront)*6.,2.))*pulse;
    float hub = exp(-pow(length(position-region)*6.,2.))*pulse;
    vec3 base = mix(vec3(.03,.93,.89),vec3(.57,.22,1.),abs(thread));
    lightColor = mix(base,digitColor,pulse*.65);
    lightColor = mix(lightColor,vec3(1.,.68,.15),hub);
    brightness = flowLevel*(1.-.38*abs(thread));
    #ifdef STRANDS
      brightness *= .46 + .39*flash + .14*spark;
    #else
      gl_PointSize = max(1.5,pixelScale*(.009+.027*spark+.03*flash+.01*hub));
      brightness *= (.48*spark+.27*flash+.28*hub);
      lightColor += vec3(.3,.35,.32)*spark;
    #endif
  #elif defined(BODY)
    p = position;
    float chest = exp(-pow(abs(p.y - .46) * 5., 2.));
    p.x *= 1. + .022 * breath * chest * movement;
    p.z += .021 * breath * chest * movement;
    float wave = pow(.5 + .5 * cos(9. * p.y - 2. * t + 4. * p.z), 9.);
    lightColor = mix(secondary, primary, .55 + 2. * p.z);
    lightColor = mix(lightColor, highlight, wave * .65);
    brightness = (.38 + .64 * wave + .3 * accent) * (.7 + p.z * 2.);
    if (flowLevel > 0.) {
      float hot = exp(-pow(length((position-region)*vec3(1.,.82,.55))*5.6,2.))*pulse;
      float halo = exp(-pow(abs(length(position-region)-wavefront*.48)*10.,2.))*pulse;
      lightColor = mix(lightColor, vec3(.08,.38,.65),flowLevel*.72);
      lightColor = mix(lightColor,digitColor,halo*flowLevel);
      lightColor = mix(lightColor,vec3(1.,.47,.09),min(1.,hot*1.7*flowLevel));
      brightness *= 1.+flowLevel*(-.49+1.46*hot+.43*halo);
    }
    #ifdef STRANDS
      brightness *= .21 * clamp(pixelScale / 220., .23, 1.);
    #else
      brightness *= clamp(pixelScale / 240., .1, .86) * (.4 + .6 * fract(sin(dot(p, vec3(13.5, 21.9, 65.1))) * 7924.));
      gl_PointSize = max(1.3, pixelScale * (.005 + .005 * wave));
    #endif
  #else
    float m = min(1.4, movement);
    float r = .79;
    float theta = a;
    float z = .11 * sin(a * 3. + f * 5. + t * .25);
    #ifdef SOLAR
      r += .11 * f + .064 * cos(3. * a + t * .24 + f * 4.);
      r += .043 * sin(21. * a - t * .53 + f * 8.) + .022 * cos(49. * a + t * .7 - f * 4.);
      theta += .015 * cos(13. * a + t * .25 + f * 6.);
    #elif defined(TIDAL)
      r += .083 + .145 * sin(2. * a + t * .31 + f * 4.) + .084 * cos(4. * a - t * .29 + f * 3.);
      theta += .22 * sin(2. * a + f * 3. + t * .24);
      z += .12 * sin(3. * a - t * .26 + f * 4.);
    #elif defined(LOTUS)
      float petal = 12. * a + t * .34 + f * 4.;
      r += -.088 + .144 * f + (.215 + .04 * breath) * pow(.5 + .5 * cos(petal), 2.);
      theta += .085 * sin(petal);
      z += .08 * cos(6. * a - t * .43);
    #else
      r = .77 + .18 * f + .06 * sin(a * 3. + t * .39 + f * 4.);
      theta += .054 * sin(a * 5. - t * .18);
    #endif
    r += offset + .018 * m * breath + .025 * accent;
    p = vec3(r * cos(theta), r * sin(theta), z * depth);
    #ifdef AURA
      p.x *= .77;
      p.y *= 1.22;
      p.z -= .34;
      if (flowLevel > 0.) {
        float bloom = pulse*wavefront*flowLevel;
        float fold = sin(7.*a + t*.61 + f*3.) + .4*cos(14.*a-t+6.*f);
        p.x *= 1. + flowLevel*(.25*f+.082*fold)+.58*bloom;
        p.y *= 1. + flowLevel*(.025*fold-.065*f)+.086*bloom;
        p.z += .14*flowLevel*fold;
      }
    #endif
    float flare = pow(.5 + .5 * cos(3. * a + f * 3. - t * .54), 8.);
    lightColor = mix(secondary, primary, smoothstep(.04, .8, f));
    lightColor = mix(lightColor, highlight, .63 * flare);
    brightness = (.18 + .25 * flare + .09 * accent) * (.92 + p.z * .58);
    #ifdef STRANDS
      if (fract(f * 6.) < .06) brightness *= 2.2;
      #ifdef AURA
        brightness *= .38;
      #endif
    #else
      gl_PointSize = max(1.4, pixelScale * (.005 + .011 * flare));
      brightness *= 2.4;
      #ifdef AURA
        brightness *= .42;
      #endif
    #endif
  #endif
  #ifdef AURA
    if (flowLevel > 0.) {
      vec3 curtain = mix(vec3(.025,.95,.78),vec3(.52,.09,1.),smoothstep(.08,.89,f));
      lightColor = mix(lightColor,mix(curtain,digitColor,pulse*.52),flowLevel);
      brightness *= 1.+flowLevel*(1.+1.8*flare+1.2*pulse);
    }
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
