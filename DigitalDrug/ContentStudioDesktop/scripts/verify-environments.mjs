import { build } from 'vite';
import { _electron } from 'playwright';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';
import { ENVIRONMENTS } from '../src/core/visualDesign.ts';

const dir = await mkdtemp(path.join(tmpdir(), 'zenwave-scenes-'));
const output = path.resolve('output/playwright/environments');
await mkdir(output, { recursive:true });
await build({ configFile:false, publicDir:false, logLevel:'error', build:{ outDir:path.join(dir,'bundle'),
  lib:{ entry:path.resolve('scripts/immersive-review-entry.ts'), name:'Review', formats:['iife'], fileName:()=>'review.js' } } });
const code = await readFile(path.join(dir,'bundle/review.js'),'utf8');
const app = await _electron.launch({ args:[process.cwd(),'--user-data-dir='+path.join(dir,'profile')] });
const errors = [];
try {
  const page = await app.firstWindow();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  await page.getByRole('button',{ name:'Export MP4',exact:true }).waitFor();
  await page.evaluate(js => { window.review = new Function(js+'\nreturn Review;')(); }, code);
  console.log('Catalog',await page.evaluate(()=>window.ZenWavePresets.length));
  for (const {id} of ENVIRONMENTS) {
    for (const [shape,w,h,detail] of [['portrait',720,1280,'balanced'],['square',480,480,'light'],['landscape',640,360,'balanced']]) {
      const data = await page.evaluate(({ id,shape,w,h,detail }) => {
        const {StudioRenderer,DEFAULT_SETTINGS,DEFAULT_VISUAL_DESIGN} = window.review;
        const settings = {...DEFAULT_SETTINGS,shape,visual:id,visualDesign:{...DEFAULT_VISUAL_DESIGN,detail}};
        const renderer = new StudioRenderer(w,h,{cues:[]},settings);
        function draw(time,level=128) {
          const wave = new Uint8Array(1024).fill(level);
          return renderer.render(time,null,{drawText:false,levels:{ timeByteArray:wave,timeByteArrayL:wave,timeByteArrayR:wave }});
        }
        try {
          const canvas = draw(4);
          const image = canvas.toDataURL();
          const pixels = canvas.getContext('2d').getImageData(0,0,w,h).data;
          const moves = draw(7).toDataURL()!==image;
          const reacts = draw(4,169).toDataURL()!==image;
          const stable = draw(4).toDataURL()===image;
          return {image, moves, reacts, stable, lit:pixels.some((x,i)=>i%4!==3&&x>130)};
        } finally {renderer.dispose();}
      },{id,shape,w,h,detail});
      await writeFile(path.join(output,id+'-'+shape+'.png'),Buffer.from(data.image.split(',')[1],'base64'));
      delete data.image;
      console.log(id,shape,data);
      assert.deepEqual(errors,[]);
      assert.ok(data.moves && data.reacts && data.stable && data.lit);
    }
  }
  const click = name => page.getByRole('button',{name,exact:true}).click();
  const field = name => page.getByLabel(name,{exact:true});
  page.setDefaultTimeout(8000);
  await page.setViewportSize({ width:1510, height:1040 });
  await click('Shorts studio');
  await page.getByRole('button',{name:/7 Chakra Bija Sounds/}).first().click();
  await field('Playback position').fill('11.45');
  const preview = page.locator('canvas[aria-label="Shorts preview"]');
  for (const {id} of ENVIRONMENTS) {
    await field('Chakra background').selectOption(id);
    await page.waitForTimeout(450);
    await preview.screenshot({path:path.join(output,id+'-chakra.png')});
  }
  await click('Create repeat-along');
  for (const {id} of ENVIRONMENTS) {
    await field('Practice visual').selectOption(id);
    await page.waitForTimeout(500);
    await preview.screenshot({path:path.join(output,id+'-quantum.png')});
  }
  await click('Live sessions');
  const visuals = ENVIRONMENTS.map(v=>v.id);
  const session = {...starterSession(), narration:false, beatInfo:false, loop:true, blocks:[newBlock('ambient',undefined,visuals[0])]};
  session.settings = {...session.settings, visual:visuals[0],beat:'off',nature:'',branding:false,captions:false,
    rotation:{enabled:true, interval:5, fade:1, visuals:visuals.slice(1)}};
  const file = path.join(dir,'tour.json');
  await writeFile(file,JSON.stringify(session));
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},file);
  await page.evaluate(()=>window.studio.onLiveState(s=>{window.latest=s;}));
  await click('Open session');
  await click('Prepare session');
  await page.waitForFunction(()=>window.latest?.status==='ready');
  const clean = app.windows().find(p=>p.url().includes('view=live-output'));
  clean.on('pageerror',e=>errors.push(e.message));
  await click('Play session');
  for (const [i,id] of [...visuals,...visuals].entries()) {
    await page.waitForFunction(t=>window.latest?.time>=t && window.latest.fps>0,3+5*i);
    console.log(id,'LIVE fps',await page.evaluate(()=>window.latest.fps));
    if (i<3) await clean.locator('canvas').screenshot({path:path.join(output,id+'-live.png')});
  }
  assert.deepEqual(errors,[]);
} finally { await app.close(); }
