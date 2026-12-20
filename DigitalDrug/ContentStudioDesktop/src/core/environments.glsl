uniform highp sampler3D volume;
uniform vec2 center;
uniform float scale, time, drive, depth;
uniform vec3 a, b, c;
const float TAU = 6.283185307;
mat2 turn(float angle) {
  float x = cos(angle), y = sin(angle);
  return mat2(x,y,-y,x);
}
float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031,.11369,.13787));
  v += dot(v,v.yzx + 19.19);
  return fract((v.x + v.y) * v.z);
}
float mist(vec3 q) {
  q /= 64.;
  float n = texture(volume,q).r * .56 + texture(volume,q.yzx*2.13).r * .27;
  n += texture(volume,q.zxy*4.37).r * .12;
  #if STEPS > 12
    n += texture(volume,q*9.2).r * .05;
  #else
    n += .025;
  #endif
  return n;
}
float stars(vec2 p, float zoom) {
  vec2 grid = p*zoom;
  float h = hash(floor(grid));
  vec2 d = fract(grid)-.18-.64*fract(vec2(183.,247.)*h);
  float r = length(d);
  float glow = .65*exp(-r*19.) + 1.35*exp(-r*68.);
  return glow*smoothstep(.78,1.,h)*(.76+.24*sin(394.*h+time*.83));
}
float stroke(float d, float w) {
  return 1.-smoothstep(w, w+max(fwidth(d),.001),abs(d));
}
#ifdef PASSAGE
vec3 environment(vec2 p, float jitter) {
  p += .14*vec2(sin(.21*time),cos(.16*time));
  float r = length(p);
  float angle = atan(p.y,p.x+1e-7);
  vec3 light = vec3(.004,.007,.028);
  // Integrate along the camera ray through a rippling tube of luminous plasma.
  float start = .73/(r+.035);
  for(int i=0; i<STEPS; i++) {
    float z = start*(.57+.91*(float(i)+jitter)/float(STEPS));
    vec2 xy = p*z;
    float flow = z*depth+time*.38;
    float theta = angle+flow*.66+time*.09;
    float wall = r*z-.71+.077*sin(5.*theta+flow)+.055*cos(3.*theta-flow);
    vec3 sampleAt = vec3(xy*4.,flow*1.7)/64.;
    float gas = .7*texture(volume,sampleAt).r + .3*texture(volume,sampleAt.yzx*2.13).r;
    float density = exp(-14.*abs(wall+.22*(gas-.5)));
    vec3 tint = mix(a,b,.5+.5*cos(theta*2.+flow*.9));
    light += tint*density*gas*gas*(5.+drive)/float(STEPS);
  }
  float flight = depth*start + time*.38;
  float twist = angle+flight*.62;
  float wave = flight*2.5+.41*sin(5.*twist)+.16*sin(3.*twist+flight*2.);
  float rim = abs(fract(wave)-.5);
  float filament = abs(fract(twist*12./TAU + .22*sin(4.*angle+flight*3.))-.5);
  float fade = smoothstep(.07,.4,r)*(1.-smoothstep(1.3,3.,r));
  vec3 edge = mix(a,c,pow(.5+.5*sin(twist*3.+flight*4.),6.));
  light += fade*edge*(.63*exp(-rim*62.)+.18*exp(-rim*9.)+.32*exp(-filament*44.));
  float glints = pow(.5+.5*cos(46.*twist+flight*3.),20.);
  light += c*glints*fade*exp(-rim*40.);
  light *= smoothstep(.065,.24,r);
  light += c*.68*exp(-abs(r-.114)*57.) + b*.48*exp(-abs(r-.145)*8.);
  return light + stars(turn(time*.033)*p/(.8+r),53.)*c;
}
#elif defined(NEBULA)
vec3 environment(vec2 p, float jitter) {
  vec3 ray = normalize(vec3(p,1.85 / sqrt(depth)));
  vec3 origin = vec3(.4*sin(time*.082),.21*cos(time*.13),time*.086);
  vec3 sky = vec3(.005,.008,.036);
  float transmit = 1.;
  for (int i=0; i<STEPS; i++) {
    float z = 1.+(float(i)+jitter)*4.5/float(STEPS);
    vec3 q = origin + ray*z;
    q.xy = turn(.48+.21*sin(q.z*.83))*q.xy;
    float n = mist(q*2.85);
    #if STEPS > 12
      n += .32*(mist(q*10.+n)-.5);
    #endif
    float band = abs(q.y+.52*sin(q.x*1.65+q.z*.74)+1.45*(n-.5));
    float dust = smoothstep(.41,.72,n)*exp(-band*1.73);
    float extinction = exp(-dust*14./float(STEPS));
    float star = exp(-1.65*length(q.xy-vec2(.72,.19)));
    vec3 tint = mix(a,b,smoothstep(-1.,.85,q.x+.54*sin(q.z)));
    tint = mix(tint,c,min(.94,2.5*star));
    sky += transmit*(1.-extinction)*tint*(.09+2.8*star+1.92*smoothstep(.53,.77,n));
    transmit *= extinction;
  }
  sky += (.25+transmit)*vec3(.94,.94,1.)*stars(p+origin.xy*.1,24.);
  sky += vec3(.83,.91,1.)*stars(p+.038*vec2(cos(time*.15),sin(time*.12)),12.);
  // A foreground moon, with its illuminated limb facing the cloud core.
  vec2 v = (p-vec2(-.42+.09*cos(time*.16),.43+.06*sin(time*.11)))*3.6;
  float radius = length(v);
  vec3 normal = vec3(v,sqrt(max(0.,1.-dot(v,v))));
  float sun = max(0.,dot(normal,normalize(vec3(.82,-.52,-.62))));
  vec3 rock = vec3(.012,.013,.04)+mix(b,c,sun)*sun*(.36+mist(normal*6.+time*.045));
  sky = mix(rock,sky,smoothstep(.992,1.,radius));
  return sky + a*(.06+sun)*exp(-abs(radius-1.)*22.);
}
#else
vec3 environment(vec2 p, float jitter) {
  float r = length(p);
  float angle = atan(p.y,p.x+1e-7);
  vec3 light = b*(.035+.22*exp(-2.*r)) + vec3(.012,.008,.026);
  float clouds = mist(vec3(p*4.,time*.055));
  light += b*(stars(p,19.) + .32*clouds*clouds) + vec3(.003,.006,.04);
  light += a*.12*exp(-16.*abs(r-1.03));
  // Intersect the viewing ray with three independently tilted rosette planes.
  for (int i=0; i<(STEPS == 12 ? 2 : 3); i++) {
    float layer = float(i);
    vec2 q = turn(time*(.065-.077*layer)+layer*.52)*p;
    float tilt = .33*depth*sin(time*.29+layer*2.);
    q /= max(.55,1.+q.y*sin(tilt)*.36);
    q.y /= cos(tilt);
    q *= 1.+layer*.215+.024*cos(time*.73+layer);
    float d = length(q);
    float phi = atan(q.y,q.x+1e-7);
    float sector = mod(phi+TAU/12.,TAU/6.)-TAU/12.;
    vec2 folded = d*vec2(cos(sector),sin(sector));
    float petal = abs(length(folded-vec2(.425,0.))-.425);
    float leaf = abs(length(folded-vec2(.2125,sign(folded.y)*.36806))-.425);
    float curve = min(min(petal,leaf),abs(d-.425));
    float ring = min(abs(d-.876),abs(d-.916));
    float tick = abs(fract(phi*96./TAU)-.5);
    float wire = stroke(curve,.0015)+stroke(ring,.002)+stroke(d-.896,.009)*stroke(tick,.04);
    vec3 tint = i==1 ? b : mix(a,c,.35+.32*cos(6.*phi+time));
    float spark = pow(.5+.5*cos(6.*phi+time*(1.+layer)),24.);
    light += tint*(1.-.25*layer)*(wire*(.74+spark*1.6)+.2*exp(-78.*min(curve,ring)));
    light += c*spark*exp(-100.*ring);
  }
  float rays = pow(.5+.5*cos(12.*angle+time*.2),9.);
  light += a*(.1+rays*.17)*exp(-3.*abs(r-.82));
  return light + c*(1.+drive)*exp(-9.*r);
}
#endif
void main() {
  vec2 p = (gl_FragCoord.xy-center)/scale;
  float jitter = hash(gl_FragCoord.xy);
  vec3 color = environment(p*mix(1.,.95,drive*.5),jitter);
  #ifndef NEBULA
    color += vec3(.83,.91,1.)*stars(p+.038*vec2(cos(time*.15),sin(time*.12)),12.);
  #endif
  color = 1.-exp(-color*(1.46+.35*drive));
  gl_FragColor = vec4(color+(jitter-.5)*.012,1.);
}
