import {prefix,localSound} from './sfx14.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {digest,within,readJSON} from './catalog.mjs';
import {checkCamera} from './camera.js';
import {detailed} from './tailoring.js';
import {empty,renderState,visual} from './state.js';
import {validate} from './sound-state14.js';
export const sidecar='mrdee.json';

export function compile11(p,folder){
 if(p.v11.version!==11||!p.v10)throw Error('V11 cần V10 trên nền V9');
 const file=path.join(folder,sidecar),root=path.resolve(folder,'../..');
 const state=fs.existsSync(file)?readJSON(file):empty();
 validate(p,state);
 const entries=renderState(state);
 if(state.voice){
   const sha=digest(fs.readFileSync(within(folder,state.voice)));
   if(state.voice!=='voice/ban-doc/'+sha+'.wav')throw Error('Bản đọc đã thay đổi');
   p.voice12={file:state.voice,sha256:sha};entries.push(['@voice',p.voice12]);
 }
 if(state.music){
   const {file,db,duck}=state.music;
   const sha=digest(fs.readFileSync(within(root,file)));
   p.music11={file:'../../'+file,sha256:sha,muc_db:db,ha_duoi_giong_db:duck};
   entries.push(['@music',p.music11]);
 }
 p.studioRevision=entries.length?digest(JSON.stringify(entries)):null;
 if(p.studioRevision&&p.approved.studio!==p.studioRevision){
   p.ready=false;p.warnings.push('Đang chờ duyệt bản chỉnh Studio · '+p.studioRevision.slice(0,10));
 }
 if(Object.values(state.shots).some(e=>e.status==='fix')){
   p.ready=false;p.warnings.push('Còn cảnh đã đánh dấu cần sửa');
 }
 const hashes=new Map();
 p.sounds11=[];
 function add(file){
   const name='../../'+file;
   if(!hashes.has(name))hashes.set(name,digest(fs.readFileSync(within(root,file))));
   return [name,hashes.get(name)];
 }
 if(p.khop14!==undefined&&![0,1].includes(p.khop14))throw Error('khop14 chỉ nhận 0 hoặc 1');
 if(p.dang14!==undefined&&![0,1].includes(p.dang14))throw Error('dang14 chỉ nhận 0 hoặc 1');
 if(p.dang14===1&&p.khop14!==1)throw Error('dang14 cần khop14:1 trong ke-hoach-v9.json');
 if(p.khop14===1&&!fs.readFileSync(within(folder,'video.html'),'utf8').includes('mrdee/runtime14.js'))throw Error('Khớp tay V14 cần runtime14');
 for(const s of p.shots){
   const edit=state.shots[s.id]||{};
   s.studio=visual(edit);s.inputs11={};
   if(p.khop14===1)for(const f of ['runtime14.js','khop14.js','khop14-canh.js','nhip14.js',...(p.dang14===1?['dang14.js','ong14.js','may14.js','giay14/giay.json']:[])]){
     const [k,v]=add('dong-co/mrdee/'+f);s.inputs11[k]=v;
   }
   for(const [id,actor] of Object.entries(s.actors||{})){
     if(p.v11.softSpeech===true)actor.softSpeech??=true;
     if(actor.softSpeech!==undefined && typeof actor.softSpeech!=='boolean')
       throw Error('softSpeech phải là boolean ở '+s.id+' / '+id);
   }
   if(Object.values(s.actors||{}).some(a=>a.softSpeech)){
     if(!fs.readFileSync(within(folder,'video.html'),'utf8').includes('mrdee/runtime14.js'))throw Error('Khẩu hình nhỏ cần runtime14');
     const [k,v]=add('dong-co/mrdee/runtime14.js');s.inputs11[k]=v;
   }
   for(const item of Object.values(edit.actors||{})){
     if(!item.action14)continue;
     if(!fs.readFileSync(within(folder,'video.html'),'utf8').includes('mrdee/runtime14.js'))throw Error('Động tác dùng chung cần V14');
     const ma=item.action14.code;
     if(ma[0]==='N'&&p.khop14!==1)throw Error('Động tác '+ma+' cần khop14:1 trong ke-hoach-v9.json');
     for(const file of ['dong-co.js','character.js','mrdee/runtime14.js','mrdee/actions14/catalog.js','mrdee/actions14/player.js',...(ma[0]==='N'?['mrdee/dong-tac14.js','mrdee/khop14.js','mrdee/nhip14.js']:['mrdee/actions14/'+ma+'.js'])]){
       const [k,v]=add('dong-co/'+file);s.inputs11[k]=v;
     }
   }
   if(edit.water14){
     if(!fs.readFileSync(within(folder,'video.html'),'utf8').includes('mrdee/runtime14.js'))throw Error('Cần mẫu có thư viện nước V14');
     s.water14=s.studio.water14;delete s.studio.water14;
     for(const f of ['runtime14.js','water14.js','state14.js']){
       const [k,v]=add('dong-co/mrdee/'+f);s.inputs11[k]=v;
     }
   }
   if(Object.values(edit.actors||{}).some(e=>detailed(p,e))){
     const files=['runtime.js','state.js','tailoring.js','garments.js','tailor-detail.js','fit.js','bottoms.js','tailor.js','office.js','ong14.js'];
     Object.assign(s.inputs11,Object.fromEntries(files.map(f=>add('dong-co/mrdee/'+f))));
   }
   for(const o of edit.decor||[]){
     const relative='tai-nguyen/'+o.file;
     const refs=[relative];
     if(relative.endsWith('.gltf')){
       const asset=readJSON(within(root,relative));
       for(const r of [...(asset.images||[]),...(asset.buffers||[])]){
         if(!r.uri||r.uri.startsWith('data:'))continue;
         const ref=path.posix.join(path.posix.dirname(relative),decodeURIComponent(r.uri));
         if(!ref.startsWith('tai-nguyen/'))throw Error('Đường dẫn mô hình ngoài kho');
         refs.push(ref);
       }
     }
     if(o.material)for(const res of ['polyhaven','v6/'+(o.material==='wood_floor_deck'?'4k':'2k')]){
       const dir='tai-nguyen/'+res+'/textures_pbr/'+o.material;
       for(const name of fs.readdirSync(within(root,dir)))if(name.endsWith('.jpg'))refs.push(dir+'/'+name);
     }
     Object.assign(s.inputs11,Object.fromEntries(refs.map(add)));
   }
   for(const [i,a] of (edit.sounds||[]).entries()){
     const [name,sha]=a.file.startsWith(prefix)?localSound(root,folder,a.file,within):add(a.file);
     const f=a.event?p.events.find(e=>e.id===a.event).f:s.a+Math.round(a.offset*30);
     p.sounds11.push({id:'mrdee-'+s.id+'-'+i,kind:'foley',f,at:f/30,mrdee:true,sound:{file:name,sha,db:a.db,pan:a.pan||0}});
   }
 }
 p.sounds11.sort((a,b)=>a.f-b.f);
 p.warnings.push(...checkCamera(p));
}
