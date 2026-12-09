import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('brand model is a dimensional mesh with bounded geometry and finite bounds',()=>{
 const bytes=readFileSync(new URL('../resources/Brand/zenwave-signal.glb',import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];let vertices=0;
 for(const mesh of json.meshes)for(const primitive of mesh.primitives){const a=json.accessors[primitive.attributes.POSITION];vertices+=a.count;for(let i=0;i<3;i++){assert.ok(Number.isFinite(a.min[i])&&Number.isFinite(a.max[i]));min[i]=Math.min(min[i],a.min[i]);max[i]=Math.max(max[i],a.max[i]);}}
 const size=max.map((x,i)=>x-min[i]);assert.ok(size[2]/Math.max(size[0],size[1])>.1,'Model needs visible sidewalls, not a flat silhouette.');
 assert.ok(vertices>1000&&vertices<1000000);assert.ok(bytes.length<25*1024*1024);
});

test('clean extrusion has parallel caps and a small set of smooth rim depth levels',()=>{
 const bytes=readFileSync(new URL('../resources/Brand/zenwave-signal.glb',import.meta.url)),jsonLength=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+jsonLength).toString()),levels=new Set();
 for(const mesh of json.meshes)for(const primitive of mesh.primitives){const a=json.accessors[primitive.attributes.POSITION],view=json.bufferViews[a.bufferView],base=28+jsonLength+(view.byteOffset??0)+(a.byteOffset??0),stride=view.byteStride??12;
   for(let i=0;i<a.count;i++)levels.add(Math.round(bytes.readFloatLE(base+i*stride+8)*1e5));
 }
 assert.ok(levels.size<=12,'Sidewalls must use clean extruded rings, without noisy remeshed depths.');
 const values=[...levels].sort((a,b)=>a-b);assert.ok((values.at(-1)-values[0])/1e5>=1.6);assert.ok(Math.abs(values[0]+values.at(-1))<2);
});
