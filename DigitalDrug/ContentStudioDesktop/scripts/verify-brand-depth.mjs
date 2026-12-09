import {createRequire}from'node:module';import{fileURLToPath}from'node:url';import{mkdtemp,mkdir,writeFile}from'node:fs/promises';import path from'node:path';import os from'node:os';import assert from'node:assert/strict';
const require=createRequire(import.meta.url),{_electron}=require('playwright'),root=path.resolve(fileURLToPath(new URL('../',import.meta.url))),profile=await mkdtemp(path.join(os.tmpdir(),'zenwave-brand-depth-qa-')),output=process.env.ZENWAVE_QA_DIR??profile;await mkdir(output,{recursive:true});
const packaged=!!process.env.ZENWAVE_WINDOWS_EXE,app=await _electron.launch({executablePath:process.env.ZENWAVE_WINDOWS_EXE??require('electron'),args:[...(packaged?[]:[root]),'--user-data-dir='+profile],cwd:root});const errors=[],views=[];
try{const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.getByRole('button',{name:'Export MP4',exact:true}).waitFor();
await page.getByRole('combobox',{name:'Visual',exact:true}).selectOption('zenwave-brand-signal');await page.waitForFunction(()=>!document.querySelector('.export-button').disabled);
for(const [name,time]of[['front',0],['angle',4],['side',8],['rear',16],['reverse-side',24],['full-turn',32]]){
 await page.getByRole('slider',{name:'Playback position',exact:true}).evaluate((input,time)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,String(time));input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));},time);
 await page.waitForTimeout(250);
 assert.ok((await page.locator('.time').innerText()).startsWith('0:'+String(time).padStart(2,'0')));
 const stats=await page.locator('.stage canvas').evaluate(canvas=>{const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let columns=0;for(let x=0;x<canvas.width;x++){let lit=0;for(let y=Math.floor(canvas.height*.24);y<canvas.height*.73;y++){const at=(y*canvas.width+x)*4;if(Math.max(pixels[at],pixels[at+1],pixels[at+2])>90)lit++;}if(lit>10)columns++;}return{columns,width:canvas.width};});
 views.push({name,time,...stats});await page.locator('.stage canvas').screenshot({path:path.join(output,name+'.png')});}
 const front=views.find(v=>v.name==='front'),side=views.find(v=>v.name==='side'),rear=views.find(v=>v.name==='rear');
 assert.ok(side.columns>front.width*.035);assert.ok(side.columns<front.columns*.7);assert.ok(rear.columns>front.columns*.6);assert.deepEqual(errors,[]);
 await writeFile(path.join(output,'depth-result.json'),JSON.stringify({views,errors},null,2));console.log('Front, bevel angle, side, rear, reverse side and full-turn views pass. '+output);
}finally{await app.close();}
