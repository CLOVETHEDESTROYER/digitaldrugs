// Original ZenWave journey fields. Bounded loops, no wall clock or remote textures.
uniform vec2 resolution;
uniform float clockTime, drive, depth, movement;
uniform vec3 colorA, colorB, colorC;
const float PI = 3.14159265359;
mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
float hash21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
}
float mist(vec2 p) {
  float v=0., a=.5;
  for(int i=0;i<OCTAVES;i++) { v+=noise2(p)*a; p=turn(.61)*p*2.03+3.7; a*=.5; }
  return v;
}
vec3 pigment(float x) {
  return mix(mix(colorA,colorB,.5+.5*sin(x*2.1)),colorC,pow(.5+.5*cos(x*1.3),6.)*.65);
}
vec3 stars(vec2 p, float t) {
  vec3 result=vec3(0);
  for(int j=0;j<3;j++) {
    float k=float(j); vec2 q=p*(35.+k*24.)+vec2(t*(.07+k*.04),t*.018);
    vec2 cell=floor(q), f=fract(q)-.5;
    float h=hash21(cell+17.*k);
    float light=exp(-dot(f,f)*(800.+k*300.))*step(.975,h);
    result+=mix(colorA,colorC,h)*light*(.45+.12*sin(h*30.+t*.1));
  }
  return result;
}
vec3 paint(vec2 p) {
  float t=clockTime;
  float breath=sin(t*.17)*.5+sin(t*.071+1.3)*.5;
  vec3 c=vec3(.003,.005,.014);
#if SCENE == 0
  // Perspective rib vault: a gently bending camera travelling through a luminous tunnel.
  vec2 q=p*(1.-drive*.035)+vec2(sin(t*.093),cos(t*.071))*(.12*movement+drive*.045);
  float r=max(length(q),.008), a=atan(q.y,q.x);
  float z=-log(r)*depth*1.65+t*.29;
  float twist=a+z*.16+sin(z*.31+t*.08)*.17*movement;
  float ribs=pow(.5+.5*cos(z*12.+sin(a*5.+t*.08)*.48),30.);
  float arches=pow(.5+.5*cos(twist*12.),38.);
  float lattice=ribs*.55+arches*.42+pow(ribs*arches,.55)*.65;
  float fade=smoothstep(.015,.14,r)*exp(-r*.55);
  c+=pigment(z*.19+a*.35)*(lattice*(.58+drive*.23))*fade;
  c+=colorB*.06/(.12+r)*fade+colorC*.10*exp(-r*r*85.);
  float tracery=pow(.5+.5*cos(twist*24.+sin(z*3.)*.3),48.)*pow(.5+.5*sin(z*6.),6.);
  c+=pigment(z*.11+1.5)*tracery*.25*fade;
  c+=stars(p,t)*.55;
#elif SCENE == 1
  // Layered curtains: fine vertical striations suspended over a soft reflected river.
  vec2 q=p/(.7+.3*depth); q.y+=.14;
  for(int j=0;j<LAYERS;j++) {
    float k=float(j), z=k/float(LAYERS);
    float wave=sin(q.x*(2.1+z*2.)+t*.12+k*.7)*(.18+movement*.08+drive*.035);
    wave+=sin(q.x*5.4-t*.08+k)*.065*movement;
    float y=q.y-wave-(z-.5)*.62;
    float veil=exp(-abs(y)*mix(5.,11.,z));
    float folds=pow(.5+.5*sin(q.x*(42.+z*35.)+mist(vec2(q.x*3.+k,t*.045))*9.+k),3.);
    float feather=smoothstep(-.9,-.2,y)*(1.-smoothstep(.05,.9,y));
    c+=pigment(z*3.+q.x*.22+t*.012)*veil*(.025+folds*.075)*feather*(.9+drive*.4);
  }
  c+=stars(p,t)*smoothstep(.05,.8,p.y)*.5;
  float river=exp(-abs(p.y+.55)*3.)*(.5+.5*sin(p.x*22.+p.y*38.+t*.15));
  c+=colorA*river*.075;
#elif SCENE == 3
  // Advected multi-octave cloud volumes sampled in several parallax planes.
  vec2 q=turn(.12*sin(t*.025))*p/depth;
  for(int j=0;j<LAYERS;j++) {
    float k=float(j), z=k/float(LAYERS);
    vec2 v=q*(1.25+z*1.7)+vec2(t*.014*(z+.3),-t*.009)+k*2.1;
    vec2 warp=vec2(mist(v*1.7+t*.008),mist(v*1.7-9.-t*.007));
    float n=mist(v+warp*(1.+movement+drive*.22));
    float cloud=pow(max(0.,n-.23),2.8)*(1.-smoothstep(.2,2.8,length(q)));
    c+=pigment(n*4.+k*.37+t*.008)*cloud*.6;
    c+=colorC*pow(max(0.,n-.52),3.)*.8;
  }
  c+=stars(p*(1.+.04*breath*movement),t)*(.7+drive*.3);
  c+=colorC*.07*exp(-length(p-vec2(.22,.1))*5.);
#elif SCENE == 6
  // Inclined galactic light sheets with broad silk bodies and narrow luminous edges.
  vec2 q=turn(.36+sin(t*.027)*.09*movement)*p;
  q.y*=1.65;
  float r=length(q), a=atan(q.y,q.x);
  for(int j=0;j<LAYERS;j++) {
    float k=float(j), z=k/float(LAYERS);
    float fold=a*2.+log(r+.12)*(3.4+depth*.5)-t*.16+k*.62;
    float offset=sin(fold+sin(r*4.-t*.12)*.38*movement);
    float sheet=exp(-offset*offset*(24.+k*2.)/(1.+drive*.18));
    float edge=pow(.5+.5*cos(fold*2.+r*15.-t*.11),18.);
    c+=pigment(z*3.+r*.6+t*.014)*(sheet*.11+sheet*edge*.14)*exp(-r*.8)*(1.+drive*.25);
  }
  c+=colorC*.24*exp(-r*7.)+stars(p,t)*.55;
#endif
  return 1.-exp(-c*2.5);
}
void main() {
  vec2 p=(gl_FragCoord.xy*2.-resolution)/min(resolution.x,resolution.y);
  vec3 c=paint(p);
  float vignette=1.-smoothstep(.5,2.3,length(p))*.32;
  gl_FragColor=vec4(pow(max(c*vignette,0.),vec3(.68)),1.);
}
