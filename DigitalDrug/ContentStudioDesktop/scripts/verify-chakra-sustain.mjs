import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-sustain-qa-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder; await mkdir(output, {recursive:true});
const packaged = !!process.env.ZENWAVE_WINDOWS_EXE;
const app = await _electron.launch({executablePath:process.env.ZENWAVE_WINDOWS_EXE ?? require('electron'),args:[...(packaged?[]:[root]),'--user-data-dir='+path.join(folder,'profile')],cwd:root});
const errors=[],audit=[];
const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});};
try {
 const page=await app.firstWindow();watch(page);
 await page.getByRole('button',{name:'Live sessions',exact:true}).click();
 await page.evaluate(()=>window.studio.onLiveState(s=>window.qaSustainState=s));
 await page.getByRole('button',{name:'Chakra Journey LIVE',exact:true}).click();
 await page.waitForFunction(()=>window.qaSustainState?.status==='ready',null,{timeout:45000});
 assert.equal(await page.getByLabel('Chakra tone sustain').inputValue(),'45');
 assert.equal(await page.getByLabel('Sound repetition').inputValue(),'60');
 const clean=(await app.windows()).find(p=>p.url().includes('view=live-output'));watch(clean);
 await clean.evaluate(()=>{
   window.qaSoundEvents=[];window.qaSoundAnalysers=[];
   const p=AudioContext.prototype,createSource=p.createBufferSource,createOsc=p.createOscillator,createAnalyser=p.createAnalyser;
   p.createBufferSource=function(){const node=createSource.call(this),start=node.start.bind(node),stop=node.stop.bind(node);node.start=(...args)=>{window.qaSoundEvents.push({kind:'sample',loop:node.loop,duration:node.buffer.duration,at:args[0]??0,offset:args[1]??0,length:args[2],now:this.currentTime});return start(...args);};node.stop=(...args)=>{window.qaSoundEvents.push({kind:'stop',now:this.currentTime});return stop(...args);};return node;};
   p.createOscillator=function(){const node=createOsc.call(this),start=node.start.bind(node);node.start=(...args)=>{window.qaSoundEvents.push({kind:'beat',frequency:node.frequency.value});return start(...args);};return node;};
   p.createAnalyser=function(){const node=createAnalyser.call(this);window.qaSoundAnalysers.push(node);return node;};
 });
 async function prepare(){await page.evaluate(()=>window.qaSustainState=null);await clean.evaluate(()=>window.qaSoundEvents=[]);await page.getByRole('button',{name:'Prepare session',exact:true}).click();await page.waitForFunction(()=>window.qaSustainState?.status==='ready',null,{timeout:45000});}
 async function play(){await page.getByRole('button',{name:'Play session',exact:true}).click();await page.waitForFunction(()=>window.qaSustainState.status==='playing');}
 async function pause(){await page.getByRole('button',{name:'Pause session',exact:true}).click();await page.waitForFunction(()=>window.qaSustainState.status==='paused');}
 const rms=()=>clean.evaluate(()=>{const a=window.qaSoundAnalysers.at(-2),v=new Float32Array(a.fftSize);a.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((sum,x)=>sum+x*x,0)/v.length);});
 await page.getByLabel('Ritual nature sound').selectOption('');await page.getByLabel('Ritual binaural beat').selectOption('off');await page.getByLabel('Spoken ritual guidance').uncheck();
 await prepare();await play();await clean.waitForTimeout(1000);
 const opening=await clean.evaluate(()=>window.qaSoundEvents.filter(e=>e.kind==='sample'&&!e.loop));
 assert.equal(opening.length,1);assert.equal(opening[0].duration,45);assert.equal(opening[0].length,45);assert.ok(opening[0].at-opening[0].now<.15);
 await page.waitForFunction(()=>window.qaSustainState.time>=23,null,{timeout:28000});
 const heldRms=await rms();assert.ok(heldRms>.0001,'Only the sustained chakra tone should still be audible after 23 seconds.');
 await clean.screenshot({path:path.join(output,'opening-sustained.png')});
 await pause();await play();await clean.waitForTimeout(300);
 const resumed=await clean.evaluate(()=>window.qaSoundEvents.filter(e=>e.kind==='sample'&&!e.loop).at(-1));assert.ok(resumed.offset>=23 && resumed.length>20);await pause();
 await page.getByLabel('Ritual nature sound').selectOption('forest');await page.getByLabel('Ritual binaural beat').selectOption('alpha');
 await page.getByRole('button',{name:'Chakra Journey LIVE',exact:true}).click();await page.waitForFunction(()=>window.qaSustainState.status==='ready');
 assert.equal(await page.getByLabel('Ritual nature sound').inputValue(),'forest');assert.equal(await page.getByLabel('Ritual binaural beat').inputValue(),'alpha');
 for(const [beat,frequencies] of [['delta',[100,103]],['theta',[200,207]],['alpha',[400,410]]]){
   await page.getByLabel('Ritual binaural beat').selectOption(beat);await prepare();await play();await clean.waitForTimeout(500);
   const events=await clean.evaluate(()=>window.qaSoundEvents);
   assert.deepEqual(events.filter(e=>e.kind==='beat').map(e=>e.frequency),frequencies);
   assert.ok(events.some(e=>e.kind==='sample'&&e.loop));assert.ok(events.some(e=>e.kind==='sample'&&!e.loop&&e.duration===45));assert.ok(events.some(e=>e.kind==='sample'&&!e.loop&&e.duration>10&&e.duration<25));
   audit.push({beat,frequencies,rms:await rms()});await pause();
 }
 const save=path.join(output,'sustained-ritual.json');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},save);
 await page.getByRole('button',{name:'Save session',exact:true}).click();await page.getByText('Session saved.',{exact:true}).waitFor();
 const saved=JSON.parse(await readFile(save));assert.equal(saved.chakraJourney.sustain,45);assert.equal(saved.chakraJourney.repeat,60);assert.equal(saved.settings.nature,'forest');assert.equal(saved.settings.beat,'alpha');
 await page.screenshot({path:path.join(output,'ritual-mix-controls.png')});await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);await writeFile(path.join(output,'sustain-result.json'),JSON.stringify({opening,heldRms,resumed,audit,errors},null,2));
 console.log('Immediate tone, real 23-second sustained audio, pause/resume, all three binaural layers with nature and guidance, preserved mix, saved settings and narrow layout pass. '+output);
} finally {await app.close();}
