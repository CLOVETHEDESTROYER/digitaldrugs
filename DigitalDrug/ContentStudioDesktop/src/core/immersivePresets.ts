import { IMMERSIVE_VISUALS, visualColors, type VisualDesign } from './visualDesign.ts';

/** Original Butterchurn feedback presets; scoped constants allow portable settings. */
export function immersivePreset(id: string, design: VisualDesign) {
  const spec = IMMERSIVE_VISUALS.find(v => v.id === id)!;
  const vec = (hex: string) => `vec3(${[1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(6)).join(',')})`;
  const colors = visualColors(id, design).map(vec);
  const common = `
    const float ZDEPTH=${design.depth.toFixed(5)}, ZMOVE=${design.movement.toFixed(5)}, ZRESPONSE=${design.response.toFixed(5)};
    vec3 za=${colors[0]}, zb=${colors[1]}, zc=${colors[2]};
    mat2 zr(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
    float zh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float zn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(zh(i),zh(i+vec2(1,0)),f.x),mix(zh(i+vec2(0,1)),zh(i+1.0),f.x),f.y);}
    float zf(vec2 p){float v=0.0,a=.5;for(int i=0;i<${design.detail === 'light' ? 3 : 5};i++){v+=zn(p)*a;p=zr(.58)*p*2.04+3.1;a*=.5;}return v;}
    vec3 zp(float x){return mix(mix(za,zb,.5+.5*sin(x*3.0)),zc,pow(.5+.5*cos(x*2.0),5.0)*.65);}
    vec3 zs(vec2 p,float t,float energy){
      vec3 c=vec3(.003,.004,.008); float r=length(p),a=atan(p.y,p.x);
      ${spec.scene === 4 ? `
        vec2 q=p*(3.0+ZDEPTH)+vec2(t*.035,-t*.022);
        vec2 w=vec2(zf(q+t*.012),zf(q+7.0-t*.009));
        float n=zf(q+w*(1.0+ZMOVE*1.3+energy*.28));
        float contour=pow(.5+.5*sin(n*36.0+t*.12),12.0);
        float sheen=pow(.5+.5*cos(n*18.0+p.x*2.0),6.0);
        c+=zp(n*2.4+t*.008)*(.055+contour*.20+sheen*.09);
        c+=zc*pow(contour,3.0)*.075;
      ` : spec.scene === 5 ? `
        float segments=6.0;float angle=abs(mod(a+t*.025,6.2831853/segments)-3.14159265/segments);
        vec2 q=vec2(cos(angle),sin(angle))*r*(4.0+ZDEPTH);
        q+=vec2(sin(t*.09),cos(t*.07))*.22*ZMOVE;
        vec2 tile=abs(fract(q+.5)-.5);
        float seam=exp(-min(tile.x,tile.y)*55.0);
        float diamond=exp(-abs(tile.x+tile.y-.36-(.06+energy*.025)*sin(t*.13))*55.0);
        float bloom=pow(.5+.5*cos(r*26.0-t*.23+sin(angle*12.0)),10.0);
        c+=zp(floor(q.x)*.23+floor(q.y)*.37+r*.25+t*.01)*(seam*.16+diamond*.18+bloom*.08);
      ` : `
        vec2 q=zr(t*.016)*p*(3.0+ZDEPTH);
        float n=cos(q.x*3.14159)*cos(q.y*6.28318)-cos(q.y*3.14159)*cos(q.x*6.28318);
        n+=sin(t*.09)*(.22*ZMOVE+energy*.07);
        float nodes=exp(-abs(n)*35.0);
        float rings=pow(.5+.5*cos(r*27.0+sin(a*8.0+t*.11)*.8-t*.18),14.0);
        float petals=pow(.5+.5*cos(a*8.0+t*.08+sin(r*8.0)),10.0)*exp(-pow(r-.34-.07*sin(t*.12),2.0)*75.0);
        c+=zp(r*1.8+n*.24+t*.008)*(nodes*.16+rings*.09+petals*.24)*exp(-r*.75);
      `}
      return c*(.9+energy*.35);
    }
  `;
  const warp = common + `shader_body {
    vec2 p=(uv-.5)*aspect.xy/max(min(aspect.x,aspect.y),.25);
    float energy=clamp(vol*.4,0.0,1.0)*ZRESPONSE;
    vec2 q=(uv-.5)*(1.0-energy*.002);
    ${spec.scene === 4 ? 'q+=vec2(zf(p*4.0+time*.025)-.5,zf(p*4.0+7.0-time*.02)-.5)*.007*ZMOVE;' : spec.scene === 5 ? 'q=zr(.002*ZMOVE)*q*.998;' : 'q=zr(.0015*ZMOVE)*q*(1.0-.001*ZMOVE);'}
    vec3 memory=texture(sampler_main,clamp(q+.5,vec2(.001),vec2(.999))).rgb;
    // Exponential persistence makes brightness/trails consistent at 30 and 60 fps.
    float keep=pow(.965,30.0/max(fps,1.0));
    ret=memory*keep+zs(p,time,energy)*(1.0-keep)*1.65;
  }`;
  const comp = common + `shader_body {
    vec2 p=(uv-.5)*aspect.xy/max(min(aspect.x,aspect.y),.25);
    vec3 memory=texture(sampler_main,uv).rgb;
    vec3 seed=zs(p,time,clamp(vol*.4,0.0,1.0)*ZRESPONSE);
    ret=1.0-exp(-(memory*.68+seed*.52)*2.8);
  }`;
  return { baseVals: { decay: .965, gammaadj: 1, zoom: 1, rot: 0, warp: 0, wave_a: 0, ob_a: 0, ib_a: 0, mv_a: 0, bmotionvectorson: 0, echo_alpha: 0, darken_center: 0, fshader: 0 }, shapes: [], waves: [], init_eqs_str: '', frame_eqs_str: '', pixel_eqs_str: '', warp, comp };
}
