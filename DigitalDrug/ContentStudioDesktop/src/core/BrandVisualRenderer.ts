import { AmbientLight, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, MeshPhysicalMaterial, Box3, Group, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer } from 'three';
import { cloneBrandModel } from './branding';
export class BrandVisualRenderer {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private group = new Group();
  private material: MeshPhysicalMaterial;
  private background: ShaderMaterial;
  private plane = new PlaneGeometry(200,200);
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.renderer = new WebGLRenderer({canvas,context}); this.renderer.setSize(canvas.width,canvas.height,false);
    this.camera = new PerspectiveCamera(40,canvas.width/canvas.height,.1,100);this.camera.position.z=6;
    this.material = new MeshPhysicalMaterial({vertexColors:true,metalness:.3,roughness:.3,clearcoat:1,clearcoatRoughness:.18,emissive:0x082331,emissiveIntensity:.3,side:DoubleSide});
    this.scene.add(new AmbientLight(0xc3dbff,.8));
    const key=new DirectionalLight(0xe1fbff,2.5);key.position.set(-3,4,5);this.scene.add(key);
    const rear=new DirectionalLight(0xbca4ff,1.8);rear.position.set(4,1,-5);this.scene.add(rear);
    const model=cloneBrandModel();const box=new Box3().setFromObject(model), center=box.getCenter(new Vector3()),size=box.getSize(new Vector3());
    model.position.sub(center);const fit=2.0/Math.max(size.x,size.y,size.z);this.group.scale.setScalar(fit);
    model.traverse(object=>{if(object instanceof Mesh) {object.geometry=object.geometry.clone();
      const positions=object.geometry.getAttribute('position'),colors=new Float32Array(positions.count*3),cyan=new Color('#34e7ff'),violet=new Color('#9863ff'),color=new Color();
      for(let i=0;i<positions.count;i++){color.copy(cyan).lerp(violet,Math.max(0,Math.min(1,.5-positions.getY(i)*.09)));colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;}
      object.geometry.setAttribute('color',new Float32BufferAttribute(colors,3));object.material=this.material;}});
    this.group.add(model);this.scene.add(this.group);
    this.background=new ShaderMaterial({uniforms:{t:{value:0},resolution:{value:new Vector2(canvas.width,canvas.height)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
    uniform float t;uniform vec2 resolution;void main(){vec2 p=(gl_FragCoord.xy*2.-resolution)/min(resolution.x,resolution.y);float r=length(p),a=atan(p.y,p.x);
    float wave=pow(.5+.5*sin(a*3.+r*5.-t*.13),8.);float rings=pow(.5+.5*sin(r*18.-t*.35),24.);
    vec3 color=vec3(.004,.008,.025)+vec3(.02,.12,.16)*wave/(1.+r)+vec3(.09,.025,.13)*rings*.4;
    float stars=step(.998,fract(sin(dot(floor(p*110.),vec2(12.9898,78.233)))*43758.5453));
    gl_FragColor=vec4(color+stars*.4,1.);}`});
    const backdrop=new Mesh(this.plane,this.background);backdrop.position.z=-20;this.scene.add(backdrop);
  }
  render(time:number,waveform:Uint8Array){let sum=0;for(const x of waveform)sum+=((x-128)/128)**2;const energy=Math.min(1,3*Math.sqrt(sum/waveform.length));
    this.material.emissiveIntensity=.3+energy*.3;this.background.uniforms.t.value=time;
    this.group.rotation.y=time*Math.PI/16;this.group.rotation.x=Math.sin(time*.11)*.12;
    this.group.position.y=Math.sin(time*.18)*.055;this.renderer.render(this.scene,this.camera);
  }
  dispose(){this.group.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose();});this.material.dispose();this.background.dispose();this.plane.dispose();this.renderer.dispose();}
}
