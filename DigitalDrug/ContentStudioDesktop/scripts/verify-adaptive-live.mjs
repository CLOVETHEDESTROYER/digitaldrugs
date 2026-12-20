import { _electron } from 'playwright';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { starterSession, newBlock } from '../src/live/model.ts';

const dir = await mkdtemp(path.join(tmpdir(), 'zenwave-adaptive-'));
const app = await _electron.launch({ args: [process.cwd(), '--user-data-dir=' + path.join(dir, 'profile')] });
const session = starterSession();
session.blocks = ['cinematic-passage','cinematic-sanctum'].map((visual,i) => ({
  ...newBlock('ambient',undefined,visual), seconds:i ? 60 : 5,
}));
session.beatInfo = session.narration = false;
session.settings = { ...session.settings, beat:'off', nature:'', captions:false, branding:false,
  rotation:{enabled:false,interval:5,fade:2,visuals:['cinematic-nebula']} };
const file = path.join(dir,'session.json');
const errors = [];
try {
  const page = await app.firstWindow();
  const click = name => page.getByRole('button',{name,exact:true}).click();
  await click('Live sessions');
  await page.evaluate(()=>window.studio.onLiveState(s=>{ window.latest=s; }));
  await app.evaluate(({dialog},file)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]});},file);
  async function prepare() {
    await writeFile(file,JSON.stringify(session));
    await click('Open session');
    await page.evaluate(()=>{window.latest=null;});
    await click('Prepare session');
    await page.waitForFunction(()=>window.latest?.status==='ready');
    const clean = app.windows().find(p=>p.url().includes('view=live-output'));
    clean.on('pageerror',e=>errors.push(e.message));
    return clean;
  }
  const clean = await prepare();
  assert.ok(await page.getByLabel('Adaptive rendering',{exact:true}).isChecked());
  // Slow only the clean output display callbacks. Preserve the audio and IPC clocks.
  await clean.evaluate(()=>{
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = fn => window.simulateLoad
      ? raf(()=>setTimeout(()=>fn(performance.now()),55)) : raf(fn);
    window.simulateLoad = true;
  });
  await click('Play session');
  await page.waitForFunction(()=>window.latest?.visualStatus==='Blending visuals' && window.latest.block===1);
  await click('Pause session');
  await page.waitForFunction(()=>window.latest.status==='paused');
  assert.equal(await page.evaluate(()=>window.latest.visualStatus),'Blending visuals');
  const paused = await clean.locator('canvas').evaluate(c=>c.toDataURL());
  await page.waitForTimeout(350);
  assert.ok(await clean.locator('canvas').evaluate(c=>c.toDataURL())===paused);
  await click('Play session');
  console.log('Queue fade paused and resumed');
  await page.waitForFunction(()=>window.latest?.renderScale===.75);
  await clean.evaluate(()=>{ window.simulateLoad=false; });
  console.log('Reduced',await page.evaluate(()=>[window.latest.time,window.latest.fps]));
  assert.deepEqual(await clean.locator('canvas').evaluate(c=>[c.width,c.height]),[720,1280]);
  await page.waitForFunction(()=>window.latest?.renderScale===1 && window.latest.fps>=29,null,{timeout:40000});
  console.log('Recovered',await page.evaluate(()=>[window.latest.time,window.latest.fps]));
  await click('Pause session');
  await page.waitForFunction(()=>window.latest.status==='paused');
  session.settings.rotation.enabled = true;
  session.settings.visual = 'cinematic-passage';
  session.blocks[0].seconds=60;
  session.adaptive=false;
  session.transition='dissolve';
  const rotated=await prepare();
  assert.equal(await page.getByLabel('Adaptive rendering',{exact:true}).isChecked(),false);
  assert.equal(await page.getByLabel('Visual transition',{exact:true}).inputValue(),'dissolve');
  await rotated.evaluate(()=>{ window.simulateLoad=true; });
  await click('Play session');
  await page.waitForFunction(()=>window.latest?.visualStatus?.includes('→'));
  await click('Pause session');
  await page.waitForFunction(()=>window.latest.status==='paused');
  const frozen=await rotated.locator('canvas').evaluate(c=>c.toDataURL());
  await page.waitForTimeout(450);
  assert.ok(await rotated.locator('canvas').evaluate(c=>c.toDataURL())===frozen);
  await click('Play session');
  await page.waitForFunction(()=>window.latest?.visualStatus==='Nebula Drift');
  assert.equal(await page.evaluate(()=>window.latest.renderScale),1);
  assert.deepEqual(errors,[]);
  console.log('Fixed quality, pause and scheduled rotation passed');
} finally { await app.close(); }
