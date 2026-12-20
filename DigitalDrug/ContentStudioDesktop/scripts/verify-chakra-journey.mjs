import { build } from 'vite';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { CHAKRAS } from '../src/live/soundPlan.ts';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-chakra-journey-'));
const output = process.env.ZENWAVE_QA_DIR ?? folder; await mkdir(output, { recursive: true });
const packaged = !!process.env.ZENWAVE_WINDOWS_EXE;
const app = await _electron.launch({ executablePath: process.env.ZENWAVE_WINDOWS_EXE ?? require('electron'), args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')], cwd: root });
const errors = [];
const watch = p => { p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); };
try {
  const page = await app.firstWindow(); watch(page);
  await page.getByRole('button', { name: 'Live sessions', exact: true }).click();
  await page.evaluate(() => window.studio.onLiveState(state => { window.journeyQaState = state; }));
  const beforeJourney = await page.getByLabel('Session name', { exact: true }).inputValue();
  await page.getByRole('button', { name: 'Chakra Journey LIVE', exact: true }).click();
  await page.waitForFunction(() => window.journeyQaState?.status === 'ready', null, { timeout: 30000 });
  assert.equal(await page.getByLabel('Chakra session mode').inputValue(), 'guided');
  assert.equal(await page.getByLabel('Spoken ritual guidance').isChecked(), true);
  assert.equal(await page.getByLabel('Repeat the session', { exact: true }).isChecked(), false);
  assert.equal(await page.evaluate(() => window.journeyQaState.duration),1200);
  let cleanGuided = (await app.windows()).find(p => p.url().includes('view=live-output')); watch(cleanGuided);
  const guideAudit = await cleanGuided.evaluate(async () => {
    const ctx=new AudioContext(); const result=[];
    for(const id of ['opening','root','sacral','solar','heart','throat','thirdEye','crown','integration','closing']) {
      const r=await fetch('./studio/Ritual/'+id+'.wav'); const b=await ctx.decodeAudioData(await r.arrayBuffer());
      const data=b.getChannelData(0); result.push({id,duration:b.duration,rms:Math.sqrt(data.reduce((sum,x)=>sum+x*x,0)/data.length)});
    }
    await ctx.close(); return result;
  });
  const narration = await cleanGuided.evaluate(async () => (await fetch('./studio/Ritual/narration.json')).json());
  assert.equal(narration.provider,'ElevenLabs'); assert.equal(narration.clips.length,10);
  for(const clip of narration.clips) {
    const actual=guideAudit.find(g=>g.id===clip.id); assert.ok(actual); assert.ok(Math.abs(actual.duration-clip.duration)<.01);
  }
  assert.equal(guideAudit.length,10); for(const clip of guideAudit) { assert.ok(clip.duration < 25); assert.ok(clip.rms > .005); }
  await cleanGuided.evaluate(() => { window.guidanceStarts=[]; const original=AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start=function(...args){if(!this.loop)window.guidanceStarts.push({duration:this.buffer.duration,offset:args[1]??0});return original.apply(this,args);}; });
  await page.getByRole('button',{name:'Play session',exact:true}).click();
  await page.waitForFunction(()=>window.journeyQaState.status==='playing');
  await cleanGuided.waitForTimeout(1200);
  assert.ok((await cleanGuided.evaluate(()=>window.guidanceStarts)).some(s=>s.duration>10));
  await cleanGuided.screenshot({path:path.join(output,'ritual-opening.png')});
  await page.getByRole('button',{name:'Pause session',exact:true}).click();
  await page.waitForFunction(()=>window.journeyQaState.status==='paused');
  await page.getByRole('button',{name:'Play session',exact:true}).click();
  await cleanGuided.waitForTimeout(300);
  assert.ok((await cleanGuided.evaluate(()=>window.guidanceStarts)).at(-1).offset>1);
  await page.getByRole('button',{name:'Pause session',exact:true}).click();
  await page.waitForFunction(()=>window.journeyQaState.status==='paused');
  await page.getByRole('button',{name:'Next block',exact:true}).click();
  await page.waitForFunction(()=>window.journeyQaState.status==='finished');
  assert.equal(await page.evaluate(()=>window.journeyQaState.time),1200);
  await cleanGuided.screenshot({path:path.join(output,'ritual-complete.png')});
  await page.getByLabel('Chakra session mode').selectOption('focus');
  await page.getByLabel('Focus chakra').selectOption('heart');
  await page.getByLabel('Chakra visual background').selectOption('cinematic-nebula');
  await page.getByLabel('Sound repetition').selectOption('180');
  await page.getByRole('button',{name:'Prepare session',exact:true}).click();
  await page.waitForFunction(()=>window.journeyQaState.status==='ready' && window.journeyQaState.chakra==='heart');
  await page.getByLabel('Chakra visual background').selectOption('wormhole');
  await page.getByLabel('Chakra session mode').selectOption('ambient');
  await page.getByLabel('Journey direction', { exact: true }).selectOption('up-down');
  assert.equal(await page.getByLabel('Seconds per chakra', { exact: true }).inputValue(), '30');
  assert.equal(await page.getByLabel('Journey direction', { exact: true }).inputValue(), 'up-down');
  await page.getByLabel('Seconds per chakra', { exact: true }).fill('20');
  await page.evaluate(() => { window.journeyQaState = null; });
  await page.getByRole('button', { name: 'Prepare session', exact: true }).click();
  await page.waitForFunction(() => window.journeyQaState?.status === 'ready');
  const clean = (await app.windows()).find(p => p.url().includes('view=live-output')); watch(clean);
  await clean.evaluate(() => {
    window.journeyAudio = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (!this.loop) {
        const samples = this.buffer.getChannelData(0), offset = Math.floor(samples.length / 3);
        let fingerprint = 0; for (let i = 0; i < 1024; i++) fingerprint += samples[offset + i] * (i + 1);
        window.journeyAudio.push({ at: args[0] ?? 0, duration: this.buffer.duration, fingerprint });
      }
      return start.apply(this, args);
    };
  });
  const saved = path.join(output, 'chakra-journey.json');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, saved);
  await page.getByRole('button', { name: 'Save session', exact: true }).click();
  await page.getByText('Session saved.', { exact: true }).waitFor();
  const session = JSON.parse(await readFile(saved)); assert.equal(session.chakraJourney.enabled, true);
  await page.getByRole('button', { name: 'Play session', exact: true }).click();
  await page.waitForFunction(() => window.journeyQaState.chakra === 'root' && window.journeyQaState.status === 'playing');
  await clean.waitForTimeout(700);
  await clean.screenshot({ path: path.join(output, 'journey-root-live.png') });
  await page.screenshot({ path: path.join(output, 'journey-editor.png') });
  await page.waitForFunction(() => window.journeyQaState.chakra === 'sacral', null, { timeout: 25000 });
  const cues = await clean.evaluate(() => window.journeyAudio);
  assert.equal(cues.length, 2); assert.ok(Math.abs(cues[1].at - cues[0].at - 20) < .15);
  assert.notEqual(cues[0].fingerprint, cues[1].fingerprint);
  await clean.screenshot({ path: path.join(output, 'journey-sacral-live.png') });
  await page.getByRole('button', { name: 'Pause session', exact: true }).click();
  await page.waitForFunction(() => window.journeyQaState.status === 'paused');
  const frozen = await clean.locator('canvas').evaluate(c => c.toDataURL());
  await clean.waitForTimeout(1000);
  assert.equal(await clean.locator('canvas').evaluate(c => c.toDataURL()), frozen);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await page.waitForFunction(() => window.journeyQaState.chakra === 'root');
  // Render all seven lighting states without waiting several minutes. This QA-only
  // renderer uses the real production drawing code and the bundled artwork.
  await build({ configFile: false, publicDir: false, logLevel: 'error', build: { outDir: path.join(folder, 'bundle'), lib: { entry: path.join(root, 'scripts/immersive-review-entry.ts'), name: 'ZenWaveReview', formats: ['iife'], fileName: () => 'review.js' } } });
  const code = await readFile(path.join(folder,'bundle/review.js'), 'utf8');
  await clean.evaluate(async ({ code, session }) => {
    const qa = new Function(code + '\nreturn ZenWaveReview;')();
    await qa.loadBrandAssets();
    window.qaJourneyRenderer = await qa.ChakraJourneyRenderer.load();
    window.qaJourneySession = session;
  }, { code, session });
  for (let i = 0; i < 7; i++) {
    await clean.evaluate(i => window.qaJourneyRenderer.draw(document.querySelector('canvas'), i * 20, window.qaJourneySession, true, () => 16), i);
    await clean.locator('canvas').screenshot({ path: path.join(output, 'chakra-' + CHAKRAS[i].id + '.png') });
  }
  for (const [label,time] of [['opening',0],['root',145],['heart',505],['crown',865],['integration',1000],['closing',1100]]) {
    await clean.evaluate(({time}) => {
      const s=structuredClone(window.qaJourneySession); s.chakraJourney={...s.chakraJourney,mode:'guided',voice:true,focus:'root',repeat:120};
      window.qaJourneyRenderer.draw(document.querySelector('canvas'),time,s,true,()=>16);
    },{time});
    await clean.locator('canvas').screenshot({path:path.join(output,'ritual-'+label+'.png')});
  }
  const animationAudit = await clean.evaluate(() => {
    const canvas = document.createElement('canvas'), renderer = window.qaJourneyRenderer;
    canvas.width=720;canvas.height=1280;canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const s=structuredClone(window.qaJourneySession); s.chakraJourney={...s.chakraJourney,form:'classic',mode:'guided',voice:true,focus:'root',repeat:60,sustain:45,motion:.65,background:'wormhole'};
    const draw=CanvasRenderingContext2D.prototype.drawImage, sprites=[];
    CanvasRenderingContext2D.prototype.drawImage=function(...args){if(args[0]?.width===192&&args[0]?.height===192&&args.length===5){sprites.push({size:args[3],y:this.getTransform().f});}return draw.apply(this,args);};
    let hit,settled,from,to;
    try {
      renderer.draw(canvas,.1,s,true,()=>45);hit=sprites.at(-1);
      renderer.draw(canvas,10,s,true,()=>45);settled=sprites.at(-1);
      renderer.draw(canvas,242.05,s,true,()=>45);from=sprites.at(-1);
      renderer.draw(canvas,243.4,s,true,()=>45);to=sprites.at(-1);
    }finally {CanvasRenderingContext2D.prototype.drawImage=draw;}
    const ctx=canvas.getContext('2d');
    const hash=()=>{const pixels=ctx.getImageData(10,250,70,350).data;let h=0;for(let i=0;i<pixels.length;i+=4)h=(h*31+pixels[i]+pixels[i+1])>>>0;return h;};
    renderer.draw(canvas,30,s,true,()=>45);const first=hash();renderer.draw(canvas,31,s,true,()=>45);const second=hash();
    renderer.draw(canvas,31,s,false,()=>45);const paused=canvas.toDataURL();renderer.draw(canvas,31,s,false,()=>45);const frozen=paused===canvas.toDataURL();
    // The Classic sprite measurements above are independent of the Radiant vector layers.
    s.chakraJourney = { ...s.chakraJourney, form:'radiant', mode:'focus', focus:'heart', background:'still', captions:false };
    const sample = (time, motion) => {
      s.chakraJourney.motion = motion;
      renderer.draw(canvas,time,s,true,()=>45);
      return canvas.toDataURL();
    };
    const held = sample(10,.8);
    const trailsMove = held !== sample(11,.8);
    const seekStable = held === sample(10,.8);
    const noMotion = sample(10,0) === sample(11,0);
    s.chakraJourney.motion = .65;
    const start=performance.now();for(let i=0;i<60;i++)renderer.draw(canvas,30+i/30,s,true,()=>45);const averageMs=(performance.now()-start)/60;
    renderer.draw(canvas,.15,s,true,()=>45);
    document.querySelector('canvas').getContext('2d').drawImage(canvas,0,0);
    return {hit,settled,from,to,trailsMove,seekStable,noMotion,backgroundMoves:first!==second,frozen,averageMs};
  });
  await writeFile(path.join(output,'animation-result.json'),JSON.stringify(animationAudit,null,2));
  assert.ok(animationAudit.trailsMove && animationAudit.seekStable && animationAudit.noMotion);
  assert.ok(animationAudit.hit.size>animationAudit.settled.size*1.2);
  assert.ok(Math.abs(animationAudit.from.y-animationAudit.to.y)>15);
  assert.equal(animationAudit.backgroundMoves,true);assert.equal(animationAudit.frozen,true);
  await clean.locator('canvas').screenshot({path:path.join(output,'animated-chakra-hit.png')});
  await writeFile(path.join(output,'animation-result.json'),JSON.stringify(animationAudit,null,2));
  if (process.env.ZENWAVE_CAPTURE_ANIMATION === '1') {
    const frames=path.join(output,'frames'); await mkdir(frames,{recursive:true});
    for(let i=0;i<60;i++) {
      const png=await clean.evaluate(i=>{
        const canvas=document.createElement('canvas');canvas.width=480;canvas.height=854;
        const s=structuredClone(window.qaJourneySession);s.chakraJourney={...s.chakraJourney,mode:'guided',voice:true,focus:'root',repeat:60,sustain:45,motion:.65,background:'wormhole'};
        window.qaJourneyRenderer.draw(canvas,240.8+i/12,s,true,()=>45);
        return canvas.toDataURL('image/png').split(',')[1];
      },i);
      await writeFile(path.join(frames,String(i).padStart(3,'0')+'.png'),Buffer.from(png,'base64'));
    }
    const {spawnSync}=require('node:child_process');
    const encoded=spawnSync(require('ffmpeg-static'),['-hide_banner','-y','-framerate','12','-i',path.join(frames,'%03d.png'),'-filter_complex','split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a','-loop','0',path.join(output,'chakra-motion-preview.gif')],{encoding:'utf8'});
    if(encoded.status!==0)throw new Error(encoded.stderr);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: path.join(output, 'journey-narrow.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await page.getByRole('button', { name: 'Return to previous session', exact: true }).click();
  assert.equal(await page.getByLabel('Session name', { exact: true }).inputValue(), beforeJourney);
  await writeFile(path.join(output, 'journey-result.json'), JSON.stringify({ cueSpacing: cues[1].at - cues[0].at, guideAudit, snapshotChakras: CHAKRAS.map(c => c.id), errors }, null, 2));
  console.log('Guided ritual, ten audible guidance clips, speech pause/resume, single focus, ambient synchronization, saved settings, seven lit states, six ritual stages and narrow layout pass. ' + output);
} finally { await app.close(); }
