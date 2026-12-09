import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import ffmpeg from 'ffmpeg-static';
import { RITUAL_GUIDES } from '../src/live/chakraJourney.ts';
const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const input = process.argv[2];
if (!input) throw new Error('Pass the ElevenLabs recording path.');
const run = args => {
 const result=spawnSync(ffmpeg,['-hide_banner','-nostdin',...args],{maxBuffer:128*1024*1024});
 if(result.error || result.status!==0)throw result.error??new Error(result.stderr.toString());
 return result;
};
const source=await readFile(input),hash=createHash('sha256').update(source).digest('hex');
const detected=run(['-i',input,'-af','silencedetect=noise=-38dB:d=1.1','-f','null','-']).stderr.toString();
const pauses=[...detected.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map(m=>({start:Number(m[1]),end:Number(m[2])}));
if(pauses.length!==RITUAL_GUIDES.length-1)throw new Error(`Expected 9 section pauses; found ${pauses.length}. Review boundaries before importing.`);
const rate=48000;
const normalization='loudnorm=I=-20:TP=-3:LRA=11';
const pcm=run(['-i',input,'-af',normalization,'-ar',String(rate),'-ac','1','-f','f32le','pipe:1']).stdout;
const duration=pcm.length/4/rate;
const original=run(['-i',input,'-ar',String(rate),'-ac','1','-f','f32le','pipe:1']).stdout;
if(Math.abs(duration-original.length/4/rate)>.05)throw new Error('Normalization changed the recording length; review before cutting.');
const destination=path.join(root,'resources/Ritual');
const backup=path.join(root,'output','ritual-backup-'+hash.slice(0,12));
await mkdir(backup,{recursive:true});
for(const guide of RITUAL_GUIDES)await cp(path.join(destination,guide.id+'.wav'),path.join(backup,guide.id+'.wav'),{force:false,errorOnExist:false});
const clips=[], pending=[];
for(let i=0;i<RITUAL_GUIDES.length;i++){
 const guide=RITUAL_GUIDES[i];
 const start=i===0?0:Math.max(0,pauses[i-1].end-.12);
 const end=i===pauses.length?duration:Math.min(duration,pauses[i].start+.22);
 const first=Math.round(start*rate),count=Math.round(end*rate)-first;
 if(count/rate<5||count/rate>=25)throw new Error(`Review ${guide.id}: clip duration must be 5–25 seconds.`);
 const wav=Buffer.alloc(44+count*2);wav.write('RIFF');wav.writeUInt32LE(36+count*2,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(count*2,40);
 let peak=0,energy=0;
 for(let n=0;n<count;n++){
   const fade=Math.min(1,n/(rate*.012),(count-1-n)/(rate*.03));
   const value=pcm.readFloatLE((first+n)*4)*Math.max(0,fade);
   peak=Math.max(peak,Math.abs(value));energy+=value*value;
   wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,value))*32767),44+n*2);
 }
 if(peak>.72||Math.sqrt(energy/count)<.005)throw new Error(`Review ${guide.id}: unexpected audio level.`);
 pending.push({file:guide.id+'.wav',wav});
 clips.push({id:guide.id,file:guide.id+'.wav',ritualAt:guide.at,sourceStart:start,sourceEnd:end,duration:count/rate,peak,rms:Math.sqrt(energy/count),text:guide.text,sha256:createHash('sha256').update(wav).digest('hex')});
}
for(const {file,wav} of pending) await writeFile(path.join(destination,file),wav);
const manifest={narrator:'Kyana Cook - Whispery and Calm',provider:'ElevenLabs',sourceFile:path.basename(input),sourceSha256:hash,sourceDuration:duration,normalization,sampleRate:rate,channels:1,sectionPauses:pauses,clips};
await writeFile(path.join(destination,'narration.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({narrator:manifest.narrator,sourceDuration:duration,clips:clips.map(({id,duration,peak,rms})=>({id,duration,peak,rms})),backup},null,2));
