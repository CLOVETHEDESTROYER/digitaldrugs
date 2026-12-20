import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveQuality } from '../src/live/adaptive.ts';
import { transitionLook } from '../src/core/liveTransition.ts';
import { parseSession, starterSession } from '../src/live/model.ts';

test('startup and isolated drops do not rebuild layers, and fades defer changes',()=>{
  const quality=new LiveQuality();
  for(const fps of [12,20,30,23]) quality.sample(fps,false);
  assert.equal(quality.scale,1);
  quality.sample(18,true);
  assert.equal(quality.scale,1);
  quality.sample(18,false);
  assert.equal(quality.scale,.75);
  quality.resume();
  quality.sample(13,false);
  quality.sample(13,false);
  assert.equal(quality.scale,.75);
});

test('render resolution stays bounded and recovery requires sustained headroom',()=>{
  const quality=new LiveQuality();
  for(let i=0;i<12;i++) quality.sample(19,false);
  assert.equal(quality.scale,.6);
  for(let i=0;i<5;i++) quality.sample(30,false);
  assert.equal(quality.scale,.6);
  quality.sample(30,false);
  assert.equal(quality.scale,.75);
  for(let i=0;i<12;i++) quality.sample(30,false);
  assert.equal(quality.scale,.75);
  quality.sample(29,false);
  assert.equal(quality.scale,1);
});

test('flow has neutral endpoints and bounded audio response',()=>{
  for(const p of [0,1]) assert.deepEqual(transitionLook(p,1),{zoom:1,glow:0});
  assert.ok(transitionLook(.5,1).glow>transitionLook(.5,0).glow);
  assert.deepEqual(transitionLook(.5,4),transitionLook(.5,1));
});

test('saved rendering choices round trip and legacy sessions remain unchanged',()=>{
  for(const settings of [{},{adaptive:false,transition:'dissolve'},{adaptive:true,transition:'flow'}]){
    const session={...starterSession(),...settings};
    assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))),session);
  }
});
