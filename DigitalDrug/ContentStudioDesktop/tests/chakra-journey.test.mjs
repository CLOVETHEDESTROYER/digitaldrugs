import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { cueEvents } from '../src/live/soundPlan.ts';
const schedulerCode = ts.transpileModule(readFileSync(new URL('../src/live/timedClips.ts',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,''), {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/\bexport /g,'');
const TimedClips = new Function('cueEvents', schedulerCode + '\nreturn TimedClips;')(cueEvents);
import test from 'node:test';
import assert from 'node:assert/strict';
import { chakraToneEvents, chakraJourneyMoment, chakraOrder, defaultChakraJourney } from '../src/live/chakraJourney.ts';
import { chakraJourneySession } from '../src/live/chakraSession.ts';
import { parseSession, starterSession } from '../src/live/model.ts';

test('chakra ascent and descent share exact cue boundaries without duplicate endpoints', () => {
  const config = { enabled: true, direction: 'up-down', captions: true };
  const order = chakraOrder(config, []);
  assert.deepEqual(order, ['root', 'sacral', 'solar', 'heart', 'throat', 'thirdEye', 'crown', 'thirdEye', 'throat', 'heart', 'solar', 'sacral']);
  for (let i = 0; i < 12; i++) assert.equal(chakraJourneyMoment(i * 30, 30, config).id, order[i]);
  assert.equal(chakraJourneyMoment(29.999, 30, config).id, 'root');
  assert.equal(chakraJourneyMoment(30, 30, config).id, 'sacral');
  assert.equal(chakraJourneyMoment(180, 30, config).id, 'crown');
  assert.equal(chakraJourneyMoment(210, 30, config).upward, false);
  assert.equal(chakraJourneyMoment(360, 30, config).cycle, 2);
  assert.ok(chakraJourneyMoment(29, 30, config).travel > .5);
});
test('guided preset is a twenty-minute single pass with all seven cues and an independent column view', () => {
  const session = chakraJourneySession();
  assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))), session);
  assert.equal(session.blocks[0].seconds, 1200); assert.equal(session.loop, false);
  assert.equal(session.chakraCues.interval, 120); assert.equal(session.chakraCues.atStart, true);
  assert.equal(session.narration, false); assert.equal(session.settings.rotation.enabled, false);
  assert.equal(chakraOrder({ ...session.chakraJourney, mode: 'ambient', direction: 'down' }, [])[0], 'crown');
  const legacy = starterSession(); delete legacy.chakraJourney;
  assert.deepEqual(parseSession(legacy).chakraJourney, defaultChakraJourney());
  assert.throws(() => parseSession({ ...session, chakraCues: { ...session.chakraCues, interval: 5 } }));
  assert.throws(() => parseSession({ ...session, chakraCues: { ...session.chakraCues, sounds: ['root'] } }));
});

test('guided ritual starts with a tone and repeats sustained notes without leaking into quiet phases', () => {
 const j = chakraJourneySession().chakraJourney;
 assert.equal(chakraJourneyMoment(119.99,120,j).stage,'opening');
 assert.equal(chakraToneEvents(0,120,j)[0].at,0);
 assert.equal(chakraToneEvents(30,120,j)[0].duration,45);
 for(let i=0;i<7;i++) {
   assert.equal(chakraJourneyMoment(120+i*120,120,j).index,i);
   assert.equal(chakraToneEvents(122+i*120,120,j)[0].index,i);
   assert.equal(chakraToneEvents(182+i*120,120,j)[0].index,i);
   assert.equal(chakraToneEvents(230+i*120,120,j).length,0);
 }
 assert.equal(chakraJourneyMoment(960,120,j).stage,'integration');
 assert.equal(chakraJourneyMoment(1080,120,j).stage,'closing');
 assert.equal(chakraToneEvents(1000,120,j).length,0);
 assert.equal(chakraToneEvents(1200,120,j)[0].at,1200);
 const afterVoice={...j,entryDelay:25,openingTone:false,repeat:120};
 assert.equal(chakraToneEvents(0,120,afterVoice).length,0);
 assert.equal(chakraToneEvents(145,120,afterVoice)[0].at,145);
 const long={...j,sustain:90,repeat:30};
 for(let t=0;t<1200;t++)for(const e of chakraToneEvents(t,120,long))assert.ok(e.duration<=29.95 && (e.at%1200)+e.duration<=960);
 assert.throws(()=>parseSession({...chakraJourneySession(),chakraJourney:{...j,sustain:Infinity}}));
});
test('single focus holds selected chakra while its sound repeats independently; imports preserve legacy mode',()=>{
 const session=chakraJourneySession('focus'); session.chakraJourney.focus='heart'; session.chakraJourney.repeat=180;
 assert.deepEqual(parseSession(JSON.parse(JSON.stringify(session))),session);
 assert.equal(chakraJourneyMoment(999,30,session.chakraJourney).id,'heart');
 assert.deepEqual(chakraToneEvents(180,30,session.chakraJourney).map(e=>[e.index,e.at]),[[0,180]]);
 assert.throws(()=>parseSession({...session,chakraJourney:{...session.chakraJourney,focus:'missing'}}));
 const legacy={enabled:true,direction:'up-down',captions:true};
 assert.deepEqual(parseSession({...chakraJourneySession('ambient'),chakraJourney:legacy}).chakraJourney,legacy);
});

test('full ritual audio transport schedules all sustained tones, stays bounded, and resumes within a clip',()=>{
 const starts=[]; const context={currentTime:0,createBufferSource(){return {connect(){},disconnect(){},stop(){},start(at,offset,duration){starts.push({at,offset,duration,id:this.buffer.id});}};},createGain(){return {connect(){},disconnect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){}}};}};
 const journey=chakraJourneySession().chakraJourney;
 const player=new TimedClips(context,{},Array.from({length:7},(_,id)=>({id,duration:45})),120,true,.2,true,time=>chakraToneEvents(time,120,journey));
 for(let time=0;time<1200;time++){context.currentTime=time; player.sync(time,true);assert.ok(player.sources.size<=1);}
 assert.deepEqual(starts.filter(s=>s.at<1200).map(s=>s.id),[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6]);
 assert.deepEqual(starts.filter(s=>s.at<1200).map(s=>s.at),[0,60,122,182,242,302,362,422,482,542,602,662,722,782,842,902]);
 player.sync(1200,false);assert.equal(player.sources.size,0);
 context.currentTime=1400;player.sync(150,true);assert.equal(starts.at(-1).offset,28);
 player.sync(150,false);assert.equal(player.sources.size,0);
 context.currentTime=1500;player.sync(1345,true);assert.equal(starts.at(-1).id,0);
 player.stop();
});
