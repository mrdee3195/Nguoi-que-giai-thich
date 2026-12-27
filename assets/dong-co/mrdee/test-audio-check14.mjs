import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {atomic,digest} from './catalog.mjs';
import {soundReview,useMix} from './audio-check14.mjs';

const root=path.resolve('luu-tam');
fs.mkdirSync(root,{recursive:true});
const dir=fs.mkdtempSync(path.join(root,'mix14-'));
try{
 const plan={series:'giai-thich',frames:30};
 const file=path.join(dir,'am-thanh/ban-phoi14.wav');
 const timeline=path.join(dir,'timeline-v9.json');
 const meta=path.join(dir,'am-thanh/ban-phoi14.json');
 atomic(timeline,plan);
 assert.equal(soundReview(dir,plan).warnings.length,1);
 assert.equal(soundReview(dir,{...plan,sounds11:[{sound:{file:'tap.wav'}}]}).warnings.length,0);
 atomic(meta,{});
 assert.throws(()=>soundReview(dir,plan),/Thiếu/);
 execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','1',file],{windowsHide:true});
 assert.throws(()=>soundReview(dir,plan),/không khớp/);
 const hash=f=>digest(fs.readFileSync(f));
 atomic(meta,{timeline_sha256:hash(timeline),mix_sha256:hash(file)});
 assert.throws(()=>soundReview(dir,{...plan,frames:31}),/PCM/);
 assert(useMix(dir,plan,dir));
 assert.equal(hash(file),hash(path.join(dir,'mix.wav')));
 atomic(timeline,{...plan,frames:31});
 assert.throws(()=>soundReview(dir,plan),/không khớp/);
 console.log('PASS audio V14');
}finally{
 assert.equal(path.dirname(dir),root);
 assert.match(path.basename(dir),/^mix14-[a-z0-9]+$/i);
 fs.rmSync(dir,{recursive:true});
}
