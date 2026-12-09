import {createRequire} from 'node:module';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{_electron}=require('playwright'),root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const folder=await mkdtemp(path.join(os.tmpdir(),'zenwave-audition-qa-')),output=process.env.ZENWAVE_QA_DIR??folder;await mkdir(output,{recursive:true});
const packaged=!!process.env.ZENWAVE_WINDOWS_EXE;
const app=await _electron.launch({executablePath:process.env.ZENWAVE_WINDOWS_EXE??require('electron'),args:[...(packaged?[]:[root]),'--user-data-dir='+path.join(folder,'profile')],cwd:root});
const errors=[];try{
 const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Live sessions',exact:true}).click();
 await page.evaluate(()=>{window.qaPreview={events:[],active:new Set(),analysers:[]};const p=AudioContext.prototype;
 for(const method of ['createBufferSource','createOscillator']){const create=p[method];p[method]=function(){const n=create.call(this),start=n.start.bind(n),stop=n.stop.bind(n),id=crypto.randomUUID();n.start=(...a)=>{window.qaPreview.active.add(id);window.qaPreview.events.push({kind:method,frequency:n.frequency?.value,duration:n.buffer?.duration,loop:n.loop});n.addEventListener('ended',()=>window.qaPreview.active.delete(id));return start(...a);};n.stop=(...a)=>{window.qaPreview.active.delete(id);return stop(...a);};return n;};}
 const analyser=p.createAnalyser;p.createAnalyser=function(){const n=analyser.call(this);window.qaPreview.analysers.push(n);return n;};
 });
 const preview=page.getByRole('region',{name:'Audio preview'});
 const active=()=>page.evaluate(()=>window.qaPreview.active.size);
 async function listen(name){await preview.getByRole('button',{name,exact:true}).click();await preview.getByText(/Listening/).waitFor();await page.waitForTimeout(350);}
 async function stop(){await preview.getByRole('button',{name:'Stop audio preview',exact:true}).click();await page.waitForFunction(()=>window.qaPreview.active.size===0);}
 await listen('Preview binaural');assert.equal(await active(),2);assert.equal((await app.windows()).length,1);await stop();
 await page.getByRole('combobox',{name:/^Nature sound/}).selectOption('forest');await listen('Preview nature');assert.equal(await active(),1);
 const rms=await page.evaluate(()=>{const a=window.qaPreview.analysers.at(-2),v=new Float32Array(1024);a.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length);});assert.ok(rms>.0001);
 const before=await page.evaluate(()=>window.qaPreview.events.length);await page.getByRole('combobox',{name:/^Nature sound/}).selectOption('ocean');await page.waitForFunction(n=>window.qaPreview.events.length>n,before);await page.waitForTimeout(250);assert.equal(await active(),1);await stop();
 await preview.getByLabel('Preview chakra',{exact:true}).selectOption('heart');await listen('Preview chakra');assert.equal(await active(),1);await stop();
 await listen('Preview voice');assert.ok(await active()>=1);await stop();
 await listen('Preview mix');assert.equal(await active(),3);
 await page.getByRole('button',{name:'Prepare session',exact:true}).click();await page.waitForFunction(()=>window.qaPreview.active.size===0);
 await page.getByRole('button',{name:'Play session',exact:true}).waitFor({state:'visible'});await page.waitForTimeout(1500);
 assert.equal(await active(),0);
 await listen('Preview mix');await page.getByRole('button',{name:'Play session',exact:true}).click();await page.waitForFunction(()=>window.qaPreview.active.size===0);await page.waitForFunction(()=>document.querySelector('.audio-preview button').disabled);
 await page.getByRole('button',{name:'Pause session',exact:true}).click();await page.waitForTimeout(400);assert.equal(await active(),0);
 await page.getByRole('button',{name:'Chakra Journey LIVE',exact:true}).click();await page.waitForTimeout(1800);
 await preview.getByLabel('Preview guidance').selectOption('heart');await listen('Preview voice');assert.ok(await active()>=1);await stop();
 await listen('Preview chakra');await preview.getByText('Preview stopped.',{exact:true}).waitFor({timeout:33000});assert.equal(await active(),0);
 await page.screenshot({path:path.join(output,'audio-preview-desktop.png')});
 await listen('Preview mix');await page.getByRole('button',{name:'Recordings',exact:true}).click();await page.waitForFunction(()=>window.qaPreview.active.size===0);
 await page.getByRole('button',{name:'Live sessions',exact:true}).click();await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.screenshot({path:path.join(output,'audio-preview-narrow.png'),fullPage:true});
 assert.deepEqual(errors,[]);await writeFile(path.join(output,'preview-result.json'),JSON.stringify({natureRms:rms,errors},null,2));console.log('Individual and mixed preview audio, edit refresh, no output window, prepare/play handoff, guide selection, 30-second stop, navigation cleanup and narrow layout pass. '+output);
}finally{await app.close();}
