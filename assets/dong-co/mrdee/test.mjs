import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {cameras,view,checkCamera} from './camera.js';
import {validate,empty,edited} from './state.js';
import {compileV9} from '../nhip-v9.js';
import {within,catalog,harvest} from './catalog.mjs';
import {service,compile,importTrack} from './server.mjs';
import {addVoice} from './voice.mjs';
import {scan} from './render-queue.mjs';

// Tự tạo một tập tạm rồi xóa.
const root=fileURLToPath(new URL('../../',import.meta.url)),dir=fs.mkdtempSync(path.join(root,'VIDEO/mrdee-test-')),id=path.basename(dir);
execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true});
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const s=service();await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+s.address().port;
const get=async(action,data,status=200)=>{
 const res=await fetch(base+'/api/'+action+'?id=VIDEO/'+id,data?{method:'POST',headers:{origin:base,'x-mrdee':'11','content-type':'application/json'},body:JSON.stringify(data)}:{});
 const body=await res.json();assert.equal(res.status,status,JSON.stringify(body).slice(0,180));return body
};
try{
 const p=compileV9(read('ke-hoach-v9.json')),first=p.shots[0];
 for(const preset of Object.keys(cameras))for(const f of [0,12,44]){
   const v=view(p,first,f,{camera:{preset}});assert.ok([...v.eye,...v.look,v.fov,v.roll,v.focus].every(Number.isFinite))
 }
 const dup=[0,1,2].map(i=>({...first,camera:{...first.camera,angle:'shot'+i}}));
 assert.ok(checkCamera({...p,shots:dup}).some(n=>n.includes('ba bố cục')));
 assert.throws(()=>within(root,'../test'));
 assert.throws(()=>validate(p,{version:11,shots:{cho:{camera:{fov:1000}}}}));
 assert.throws(()=>validate(p,{version:11,shots:{cho:{actors:{an:{color:'red'}}}}}));
 assert.equal(edited(first,{actors:{an:{shift:[1,0,0]}}}).actors.an.pos[0],first.actors.an.pos[0]+1);
 assert.equal((await fetch(base+'/cau-hinh.json')).status,400);
 assert.equal((await fetch(base+'/api/save',{method:'POST'})).status,403);
 // Mọi tệp timeline khai phải tải được, vì trang so lại SHA-256 khi xuất. Tệp không khai vẫn bị chặn.
 const local=async name=>(await fetch(base+'/VIDEO/'+id+'/'+name)).status;
 const listed=read('timeline-v9.json'),names=new Set([listed.inputs,...listed.shots.map(s=>s.inputs11||{})].flatMap(o=>Object.keys(o)).filter(n=>!n.startsWith('../')));
 assert.ok(names.has('arms14.js'));
 for(const name of names)assert.equal(await local(name),200,'Studio chặn '+name);
 fs.writeFileSync(path.join(dir,'ngoai-danh-sach.json'),'{}');
 for(const name of ['ngoai-danh-sach.json','mrdee.json','project.mrdee','.mrdee/history/a.json','..%2F..%2Fcau-hinh.json'])assert.equal(await local(name),400,name);
 const info=await get('open'),revision=info.revision;
 const audioFile=info.catalog.find(it=>it.group==='sound'&&it.file.endsWith('.wav'));
 if(audioFile){
   const body=fs.readFileSync(within(root,audioFile.file));
   const song=importTrack(body,'Nhạc cá nhân.wav',dir);
   assert.equal(importTrack(body,'Tên khác.wav',dir).file,song.file);
   assert.deepEqual(fs.readFileSync(within(dir,song.file)),body);
   assert.throws(()=>importTrack(body,'Nhạc giả.mp3',dir));
   validate(p,{version:11,shots:{},music:{file:song.file,db:-27,duck:-5}});
 }
 await get('render',{revision},400);
 const state={version:11,shots:{cho:{time:'sunset',camera:{preset:'arc'}}}};
 const a=await get('save',{state,revision});assert.equal(a.changed,1);
 await get('save',{state,revision},400);
 const b=await get('save',{state:{version:11,shots:{cho:{...state.shots.cho,note:'Rà tay'}}},revision:a.revision});
 assert.equal(b.changed,0);
 const bad={version:11,shots:{cho:{decor:[{id:'a',file:'glb/missing-fixture.glb',pos:[0,0,0],turn:0,size:1}]}}};
 await get('save',{state:bad,revision:b.revision},400);
 compile(dir,true);
 const cur=await get('open');
 const clip=cur.catalog.find(i=>i.group==='sound');
 if(clip){
   state.shots.dat={sounds:[{file:clip.file,offset:1,db:-17,event:'cham'}]};
   const res=await get('save',{state,revision:cur.revision});assert.equal(res.changed,0);
   assert.equal(read('timeline-v9.json').sounds11[0].f,75);
 }
 const songs=cur.catalog.filter(i=>i.group==='music');
 if(songs.length>1){
   const before=read('timeline-v9.json');
   const choice={file:songs[1].file,db:-24,duck:-5};
   const r=await get('save',{state:{...state,music:choice},revision:(await get('open')).revision});
   const after=read('timeline-v9.json');
   assert.equal(after.music11.file,'../../'+choice.file);
   assert.equal(after.music11.muc_db,-24);assert.equal(after.music11.sha256.length,64);
   assert.notEqual(before.studioRevision,after.studioRevision);assert.equal(r.changed,0);
   assert.throws(()=>validate(p,{...state,music:{...choice,file:'../other.wav'}}));
   assert.throws(()=>validate(p,{...state,music:{...choice,db:34}}));
 }
 const style={hair:'bob',hairColor:'#a57b5f',shirt:'tee',middle:'vest',outer:'blazer',outerColor:'#446699',hat:'cap',
   glasses:'square',earrings:'pearl',watch:'sport',bracelet:'jade',necklace:'star',pants:'suit'};
 const beforeStyle=await get('open');
 await get('save',{revision:beforeStyle.revision,state:{version:11,shots:{cho:{actors:{an:style}}}}});
 assert.deepEqual((await get('open')).state.shots.cho.actors.an,style);
 assert.deepEqual(read('timeline-v9.json').shots[0].studio.actors.an,style);
 for(const [k,value] of Object.entries(style)){
   const st={version:11,shots:{cho:{actors:{an:{[k]:value}}}}};
   assert.throws(()=>validate(p,{version:11,shots:{cho:{actors:{an:{[k]:'invalid-item'}}}}}));
 }
 validate(p,{version:11,shots:{cho:{actors:{an:style}}}});
 const history=await get('history');assert.ok(history.entries.length>=2);
 const latest=await get('open');await get('save',{state:empty(),revision:latest.revision});
 const p2=read('timeline-v9.json');
 assert.throws(()=>harvest(dir,p2));
 assert.equal(scan(p2,path.join(dir,'_tmp_frames')).ranges.length,1);
 const wav=Buffer.alloc(44+48000*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(48000,24);wav.writeUInt32LE(96000,28);
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(96000,40);
 assert.throws(()=>addVoice(dir,wav,{frames:60}));
 assert.throws(()=>addVoice(dir,Buffer.from('bad'),{frames:30}));
 const voice=addVoice(dir,wav,{frames:30});
 assert.deepEqual(addVoice(dir,wav,{frames:30}),voice);
 assert.throws(()=>validate(p,{version:11,shots:{},voice:'../voice.wav'}));
 console.log('PASS · V12 voice import, duration check and reuse');
 console.log('PASS · V11 templates, camera, validation, edit history, cache invalidation, SFX, local access and gates');
}finally{
 s.closeAllConnections();s.close();
 assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(path.join(root,'VIDEO')));fs.rmSync(dir,{recursive:true,maxRetries:3});
}
