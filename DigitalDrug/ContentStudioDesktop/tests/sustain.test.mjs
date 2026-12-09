import test from 'node:test';
import assert from 'node:assert/strict';
import { sustainPCM } from '../src/live/sustain.ts';
test('sustain extends a recorded tone, preserves its attack, bounds seams and releases to silence',()=>{
 const rate=8000, input=Float32Array.from({length:rate*13},(_,i)=>.2*Math.sin(2*Math.PI*396*i/rate)*Math.min(1,i/(rate*.02)));
 const original=new Float32Array(input), output=sustainPCM(input,rate,45);
 assert.deepEqual(input,original);assert.equal(output.length,rate*45);
 assert.deepEqual(output.slice(0,rate*2),input.slice(0,rate*2));
 assert.equal(Math.abs(output.at(-1)),0);
 let energy=0,peak=0,step=0;
 for(let i=rate*20;i<rate*30;i++){energy+=output[i]**2;peak=Math.max(peak,Math.abs(output[i]));step=Math.max(step,Math.abs(output[i]-output[i-1]));}
 assert.ok(Math.sqrt(energy/(rate*10))>.1);assert.ok(peak<=.201);assert.ok(step<.07);
 assert.deepEqual(sustainPCM(input,rate,0),input);
});
