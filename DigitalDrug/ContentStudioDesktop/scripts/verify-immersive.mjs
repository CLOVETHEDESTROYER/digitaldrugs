import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { build } from 'vite';
import { IMMERSIVE_VISUALS } from '../src/core/visualDesign.ts';
import { starterSession, newBlock } from '../src/live/model.ts';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url))); 
const folder = await mkdtemp(path.join(os.tmpdir(), 'zenwave-immersive-'));
const output = process.env.ZENWAVE_QA_DIR ?? path.join(root, 'output/playwright/immersive');
await mkdir(output, { recursive: true });
await build({ configFile: false, publicDir: false, logLevel: 'error', build: { outDir: path.join(folder, 'bundle'), lib: { entry: path.join(root, 'scripts/immersive-review-entry.ts'), name: 'ZenWaveReview', formats: ['iife'], fileName: () => 'review.js' }, minify: false } });
const code = await readFile(path.join(folder, 'bundle/review.js'), 'utf8');
const executablePath = process.env.ZENWAVE_WINDOWS_EXE ?? (process.env.ZENWAVE_PACKAGED_APP ? path.join(process.env.ZENWAVE_PACKAGED_APP, 'Contents/MacOS/ZenWave Studio') : require('electron'));
const packaged = !!(process.env.ZENWAVE_WINDOWS_EXE || process.env.ZENWAVE_PACKAGED_APP);
const app = await _electron.launch({ executablePath, args: [...(packaged ? [] : [root]), '--user-data-dir=' + path.join(folder, 'profile')], cwd: root });
const runtime = await app.evaluate(() => ({platform: process.platform, arch: process.arch}));
const errors = [], results = [];
try {
  const page = await app.firstWindow();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.getByRole('button', { name: 'Export MP4', exact: true }).waitFor();
  assert.equal(await page.getByRole('combobox', { name: 'Visual', exact: true }).locator('option').count(), 35);
  await page.evaluate(async code => {
    window.review = new Function(code + '\nreturn ZenWaveReview;')();
    await window.review.loadBrandAssets();
    window.pixelStats = canvas => {
      const bytes = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 2166136261, lit = 0, total = 0;
      for (let i = 0; i < bytes.length; i += 4) {
        const max = Math.max(bytes[i], bytes[i+1], bytes[i+2]);
        hash = Math.imul(hash ^ bytes[i] ^ (bytes[i+1] << 8) ^ (bytes[i+2] << 16), 16777619);
        if (max > 35) lit++; total += max;
      }
      return { hash, lit: lit / (bytes.length/4), brightness: total / (bytes.length/4) };
    };
    window.reviewRecording = { id: 'review', title: 'Immersive journeys', subtitle: '', category: 'Review', fileName: '', timing: '', cues: [] };
    window.reviewLevels = on => {
      const wave = Uint8Array.from({ length: 1024 }, (_, i) => on ? 128 + Math.round(Math.sin(i*.17)*36) : 128);
      return { timeByteArray: wave, timeByteArrayL: wave, timeByteArrayR: wave };
    };
  }, code);
  for (const spec of IMMERSIVE_VISUALS) {
    const frames = [];
    for (const [shape, width, height] of [['portrait',360,640], ['square',400,400], ['landscape',640,360]]) {
      const data = await page.evaluate(({ id, shape, width, height }) => {
        const { StudioRenderer, DEFAULT_SETTINGS } = window.review;
        const settings = { ...DEFAULT_SETTINGS, visual: id, shape, captions: false, branding: false };
        const renderer = new StudioRenderer(width, height, window.reviewRecording, settings);
        try {
          for(let i=0;i<90;i++) renderer.render(i/30,null,{drawText:false,levels:window.reviewLevels(false)});
          const before=window.pixelStats(renderer.output), image=renderer.output.toDataURL();
          for(let i=90;i<120;i++) renderer.render(i/30,null,{drawText:false,levels:window.reviewLevels(false)});
          const after=window.pixelStats(renderer.output);
          renderer.render(119/30,null,{drawText:false,levels:window.reviewLevels(false)});
          const paused=window.pixelStats(renderer.output);
          const start=performance.now();for(let i=120;i<150;i++)renderer.render(i/30,null,{drawText:false,levels:window.reviewLevels(true)});
          const ms=(performance.now()-start)/30;
          const late=[];
          for(const t of [900,900.5,1200,1200.5]){renderer.render(t,null,{drawText:false,delta:1/30,levels:window.reviewLevels(false)});late.push(window.pixelStats(renderer.output));}
          return {before,after,paused,late,ms,image};
        } finally { renderer.dispose(); }
      }, { ...spec, shape, width, height });
      assert.ok(data.before.lit > .008, spec.title+' visible '+shape+' '+JSON.stringify(data.before));
      assert.notEqual(data.before.hash, data.after.hash, spec.title+' moves without sound');
      assert.equal(data.after.hash, data.paused.hash, spec.title+' frozen at same time');
      assert.notEqual(data.late[0].hash, data.late[1].hash, spec.title+' moves after 15 minutes');
      assert.notEqual(data.late[2].hash, data.late[3].hash, spec.title+' moves after 20 minutes');
      await writeFile(path.join(output, spec.id+'-'+shape+'.png'), Buffer.from(data.image.split(',')[1], 'base64'));
      delete data.image; frames.push({shape,...data});
    }
    results.push({...spec,frames}); console.log('Rendered '+spec.title+' in all three shapes.');
  }
  assert.equal(new Set(results.map(r=>r.frames[0].before.hash)).size,8);
  const controls = await page.evaluate(() => {
    const { StudioRenderer, DEFAULT_SETTINGS, DEFAULT_VISUAL_DESIGN, IMMERSIVE_VISUALS } = window.review;
    const probe = (id, design, sound, voice = 0) => {
      const renderer = new StudioRenderer(160,284,window.reviewRecording,{...DEFAULT_SETTINGS,visual:id,visualDesign:design,captions:false,branding:false});
      try {
        // Only the mixed voice changes: the isolated background stays silent.
        const channel=new Float32Array(44100*2),full=new Float32Array(44100*2).fill(voice);
        const audio={rate:44100,duration:2,background:[channel,channel],full:[full,full]};
        for(let i=0;i<45;i++)renderer.render(i/30,audio,sound===undefined?{drawText:false}:{drawText:false,levels:window.reviewLevels(sound)});
        return window.pixelStats(renderer.output);
      } finally {renderer.dispose();}
    };
    return IMMERSIVE_VISUALS.map(spec=>{
      const base=probe(spec.id,DEFAULT_VISUAL_DESIGN,false);
      const palette=['aurora','cosmic','ember','ocean','rose'].map(palette=>probe(spec.id,{...DEFAULT_VISUAL_DESIGN,palette},false));
      const changed=['speed','depth','movement'].map(key=>probe(spec.id,{...DEFAULT_VISUAL_DESIGN,[key]:.3},false));
      const zero={...DEFAULT_VISUAL_DESIGN,response:0};
      return {id:spec.id,base,palette,changed,light:probe(spec.id,{...DEFAULT_VISUAL_DESIGN,detail:'light'},false),silent:probe(spec.id,zero,false),ignored:probe(spec.id,zero,true),reactive:probe(spec.id,{...DEFAULT_VISUAL_DESIGN,response:2},true),voiceOff:probe(spec.id,DEFAULT_VISUAL_DESIGN,undefined,0),voiceOn:probe(spec.id,DEFAULT_VISUAL_DESIGN,undefined,.8)};
    });
  });
  for(const item of controls){
    assert.equal(new Set(item.palette.map(p=>p.hash)).size,5,item.id+' palettes differ');
    for(const frame of item.changed) assert.notEqual(frame.hash,item.base.hash,item.id+' speed/depth/movement changes');
    assert.ok(item.light.lit>.008,item.id+' light detail visible');
    assert.equal(item.silent.hash,item.ignored.hash,item.id+' response off ignores sound');
    assert.notEqual(item.reactive.hash,item.base.hash,item.id+' sound response changes');
    assert.equal(item.voiceOff.hash,item.voiceOn.hash,item.id+' narration excluded');
  }
  await writeFile(path.join(output,'control-results.json'),JSON.stringify(controls,null,2));
  console.log('Six palettes, bounded scene controls, Light detail and narration isolation verified for every scene.');
  if(process.argv.includes('--soak')){
    const session=starterSession();
    session.name='Immersive collection · 20 minute rehearsal';session.loop=false;session.narration=false;session.beatInfo=false;
    session.settings={...session.settings,visual:IMMERSIVE_VISUALS[0].id,beat:'theta',nature:'forest',branding:false,captions:false,visualDesign:{palette:'original',speed:1,depth:1,movement:1,response:.65,detail:'light'},rotation:{enabled:true,interval:150,fade:12,visuals:IMMERSIVE_VISUALS.slice(1).map(v=>v.id)}};
    session.blocks=[{...newBlock('ambient'),seconds:1200,visual:session.settings.visual}];
    const file=path.join(folder,'soak.json');await writeFile(file,JSON.stringify(session));
    await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},file);
    await page.getByRole('button',{name:'Live sessions',exact:true}).click();
    await page.evaluate(()=>{window.studio.onLiveState(s=>{window.immersiveLiveState=s;});});
    await page.getByRole('button',{name:'Open session',exact:true}).click();
    await page.getByRole('button',{name:'Prepare session',exact:true}).click();
    await page.getByRole('button',{name:'Play session',exact:true}).waitFor();
    await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent==='Play session'&&!b.disabled));
    const clean=(await app.windows()).find(p=>p.url().includes('view=live-output'));
    clean.on('pageerror',e=>errors.push(e.message));
    await clean.evaluate(()=>{
      window.journeyFrames=0;
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas===document.querySelector('canvas'))window.journeyFrames++;return draw.apply(this,args);};
    });
    await page.getByRole('button',{name:'Play session',exact:true}).click();
    const soak=[];const started=Date.now();
    for(;;){
      await page.waitForTimeout(30000);
      const state=await page.evaluate(()=>window.immersiveLiveState);
      const frame=await clean.locator('canvas').evaluate(c=>{
        const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let lit=0,hash=0;
        for(let i=0;i<d.length;i+=16){if(Math.max(d[i],d[i+1],d[i+2])>35)lit++;hash=(hash*31+d[i]+d[i+1])>>>0;}
        const frames=window.journeyFrames;window.journeyFrames=0;
        return {lit:lit/(d.length/16),hash,frames,heapBytes:performance.memory?.usedJSHeapSize};
      });
      soak.push({wallSeconds:(Date.now()-started)/1000,state,frame});
      await writeFile(path.join(output,'soak-progress.json'),JSON.stringify({...runtime,hostArch:process.arch,samples:soak,errors},null,2));
      assert.notEqual(state.status,'error');assert.ok(frame.lit>.005);
      console.log('LIVE rehearsal '+Math.round(state.time)+'/1200s · '+state.status+' · visible '+frame.lit.toFixed(3));
      if(state.status==='finished')break;
      assert.ok(Date.now()-started<1260000,'LIVE should finish within 21 minutes');
    }
    assert.ok(soak.at(-1).wallSeconds>=1195,'Real wall-clock rehearsal, not accelerated');
    assert.equal(soak.at(-1).state.time,1200);
    console.log('Actual 20-minute LIVE rehearsal finished with all eight scenes.');
  }
  await writeFile(path.join(output,'render-results.json'),JSON.stringify({...runtime,hostArch:process.arch,results,errors},null,2));
  assert.deepEqual(errors,[]);
  console.log('Eight distinct scenes, all shapes, silence movement, pause determinism and 15/20-minute timeline samples passed. '+output);
} finally { await app.close(); }
