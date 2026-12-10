import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { build } from 'vite';
import { IMMERSIVE_VISUALS } from '../src/core/visualDesign.ts';
const require=createRequire(import.meta.url),{_electron}=require('playwright');
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const temp=await mkdtemp(path.join(os.tmpdir(),'zenwave-journey-export-'));
const sampler=process.argv.includes('--sampler');
const output=process.env.ZENWAVE_QA_DIR??path.join(root,sampler?'output/playwright/immersive-sampler':'output/playwright/immersive-exports');await mkdir(output,{recursive:true});
await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:path.join(temp,'bundle'),lib:{entry:path.join(root,'scripts/immersive-review-entry.ts'),name:'ZenWaveReview',formats:['iife'],fileName:()=>'review.js'},minify:false}});
const code=await readFile(path.join(temp,'bundle/review.js'),'utf8');
const packaged=!!(process.env.ZENWAVE_WINDOWS_EXE||process.env.ZENWAVE_PACKAGED_APP);
const executablePath=process.env.ZENWAVE_WINDOWS_EXE??(process.env.ZENWAVE_PACKAGED_APP?path.join(process.env.ZENWAVE_PACKAGED_APP,'Contents/MacOS/ZenWave Studio'):require('electron'));
const app=await _electron.launch({executablePath,args:[...(packaged?[]:[root]),'--user-data-dir='+path.join(temp,'profile')],cwd:root});
const runtime=await app.evaluate(()=>({platform:process.platform,arch:process.arch}));
const errors=[],exports=[];
try{
  const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.getByRole('button',{name:'Export MP4',exact:true}).waitFor();
  await app.evaluate(({dialog},output)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[output]});},output);
  await page.evaluate(async code=>{window.review=new Function(code+'\nreturn ZenWaveReview;')();await window.review.loadBrandAssets();},code);
  for(const [index,spec] of IMMERSIVE_VISUALS.entries()){
    const shape=sampler?'portrait':['portrait','square','landscape'][index%3],fps=sampler?30:index%2===0?30:60;
    const result=await page.evaluate(async({spec,shape,fps,duration})=>{
      const {StudioRenderer,DEFAULT_SETTINGS,wavBytes}=window.review;
      const [width,height]=shape==='portrait'?[720,1280]:shape==='square'?[720,720]:[1280,720];
      const rate=44100;
      const channels=[200,207].map(hz=>Float32Array.from({length:duration*rate},(_,i)=>Math.sin(i/rate*hz*Math.PI*2)*.035));
      const audio={duration,rate,background:channels,full:channels};
      const recording={id:spec.id,title:spec.title,subtitle:'Immersive journeys',category:'Review',fileName:'',timing:'',cues:[]};
      const settings={...DEFAULT_SETTINGS,visual:spec.id,shape,quality:720,captions:false,branding:false};
      const job=await window.studio.beginExport({recording,settings,duration,width,height,fps,audio:wavBytes(channels,rate),srt:''});
      if(!job.id)throw new Error('Export destination missing');
      const renderer=new StudioRenderer(width,height,recording,settings);
      try{
        for(let frame=0;frame<duration*fps;frame++){
          const canvas=renderer.render(frame/fps,audio,{drawText:false});
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
          await window.studio.writeFrame(job.id,await blob.arrayBuffer(),frame);
        }
        const result=await window.studio.finishExport(job.id);return{...result,width,height,fps,frames:duration*fps};
      }catch(error){await window.studio.cancelExport(job.id);throw error;}finally{renderer.dispose();}
    },{spec,shape,fps,duration:sampler?6:3});
    const decode=spawnSync(require('ffmpeg-static'),['-v','error','-i',result.path,'-f','null','-'],{encoding:'utf8',timeout:120000});
    assert.equal(decode.status,0,decode.stderr);
    const receipt=JSON.parse(await readFile(path.join(path.dirname(result.path),'project.json'),'utf8'));
    assert.equal(receipt.width,result.width);assert.equal(receipt.height,result.height);assert.equal(receipt.fps,fps);assert.equal(receipt.frames,result.frames);assert.equal(receipt.settings.visual,spec.id);
    exports.push({...spec,shape,...result});console.log('Encoded and decoded '+spec.title+' · '+shape+' · '+fps+' fps');
  }
  assert.deepEqual(errors,[]);
  await writeFile(path.join(output,'export-results.json'),JSON.stringify({...runtime,hostArch:process.arch,exports,errors},null,2));
  console.log((sampler?'Eight six-second portrait samples encoded. ':'Eight real H.264/AAC exports pass, including all shapes and 30/60 fps. ')+output);
}finally{await app.close();}
