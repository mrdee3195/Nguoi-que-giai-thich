// V12 owns the document and edit history. Source media stay in the production folders.
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {atomic,digest,readJSON,within,files} from './catalog.mjs';
export const documentName='project.mrdee';
const plan='ke-hoach-v9.json',timeline='timeline-v9.json';
const media=/^(?:voice\/voice-sach\.wav|am-thanh\/(?:nhac|sfx)\/[^/\\]+[.](?:mp3|ogg|wav)|(?:[\p{L}\p{N}_ .-]+\/)*[\p{L}\p{N}_ .-]+\.(?:glb|png|jpg|webp|bin|gltf))$/iu;
const episode=/^VIDEO\/[\p{L}\p{N}_ -]+$/u;
export function documentOf(dir){
 const file=within(dir,documentName);
 if(!fs.existsSync(file))return null;
 const m=readJSON(file);
 if(m.version!==12||typeof m.title!=='string'||!m.title.trim()||!episode.test(m.mediaRoot))throw Error('Hồ sơ .mrdee không hợp lệ');
 return m;
}
export function mediaFile(dir,name){
 const f=within(dir,name);
 if(fs.existsSync(f)||!media.test(name))return f;
 const m=documentOf(dir);
 if(!m||!Object.hasOwn(m.media||{},name))return f;
 const source=within(path.resolve(dir,'../..'),m.mediaRoot);
 const ref=within(source,name);
 if(!fs.existsSync(ref))throw Error('Thiếu tài nguyên gốc '+m.mediaRoot+'/'+name);
 return ref;
}
export function describe(dir,id,config){
 const m=documentOf(dir),demo=id.startsWith('luu-tam/');
 const title=m?.title||config.title||path.basename(dir);
 const t=fs.existsSync(path.join(dir,timeline))?readJSON(within(dir,timeline)):null;
 const modified=Math.max(...[plan,'mrdee.json',documentName].map(f=>fs.statSync(path.join(dir,f),{throwIfNoEntry:false})?.mtimeMs||0));
 const missing=Object.keys(m?.media||{}).filter(name=>{try{return !fs.existsSync(mediaFile(dir,name))}catch{return true}});
 return {id,name:demo?'Dự án mẫu · 4 cảnh':title,chapter:m?.chapter,format:m?.version||11,source:m?.engine||11,demo,
   frames:t?.frames||0,shots:t?.shots?.length||0,modified,missing,
   cover:fs.existsSync(path.join(dir,'bia-studio.jpg')),final:!!m?.movie,
   sealed:!!m?.sealed,copy:!!m?.copy,revision:!!t?.studioRevision,ready:t?.ready};
}
export function originalMovie(root,dir){
 const m=documentOf(dir);
 if(!m?.movie||!/^VIDEO\/[^/\\]+\/(?:BAN-CUOI\/)?[^/\\]+\.mp4$/iu.test(m.movie))throw Error('Chưa có bản chốt');
 return within(root,m.movie);
}
export function nativeDocument(dir,config){
 const id='VIDEO/'+path.basename(dir);
 if(!config.v11||config.demo||!episode.test(id))throw Error('Cần tập Studio');
 return {version:12,title:config.title||path.basename(dir),engine:11,mediaRoot:id,media:{},created:new Date().toISOString()};
}
export async function verifyMovie(dir,name,sha){
 if(!name&&!sha)return null;
 if(!name||!(/^(?:BAN-CUOI\/)?[^/\\:]+\.mp4$/iu.test(name))||!(/^[a-f0-9]{64}$/i.test(sha)))throw Error('Cần MP4 trong tập và mã SHA-256 của bản chốt');
 const h=createHash('sha256');
 for await(const buf of fs.createReadStream(within(dir,name)))h.update(buf);
 if(h.digest('hex')!==sha.toLowerCase())throw Error('MP4 chưa khớp bản chốt');
 return {movie:'VIDEO/'+path.basename(dir)+'/'+name,sha:sha.toLowerCase()};
}
export function seal(dir,config,approved){
 const m=documentOf(dir)||nativeDocument(dir,config);
 if(approved){
   m.movie=approved.movie;m.sha=approved.sha;delete m.copy;
   const cover=within(dir,'bia-studio.jpg');
   const shot=within(dir,'_tmp_frames/mrdee/f0000.jpg');
   if(!fs.existsSync(cover)&&fs.existsSync(shot))fs.copyFileSync(shot,cover);
 }
 m.sealed=true;
 atomic(within(dir,documentName),m);
}
function copyInput(src,dst,name){
 const file=within(src,name);
 if(!fs.existsSync(file))return;
 const to=within(dst,name);
 fs.mkdirSync(path.dirname(to),{recursive:true});
 fs.copyFileSync(file,to,fs.constants.COPYFILE_EXCL);
}
// A partial copy has no plan until the last step, and is never listed as editable.
export function makeProject(root,src,dst,m,adapt){
 if(fs.existsSync(dst))throw Error('Thư mục đã tồn tại');
 const config=readJSON(within(src,plan)),p=readJSON(within(src,timeline));
 const list=new Set(['kich-ban.md','cast.js','canh.js','video.html','mrdee.json','bia-studio.jpg',
  'voice/loi-doc.txt','voice/moc-chu.json','voice/ngat-phu-de.json','voice/doan.json','voice/thoai.json','voice/voice-sach.wav',
  'am-thanh/tron-am.json','phu-de.ass','phu-de.srt','phu-de.ass.json',...Object.keys(p.inputs),...(config.assets||[]),
  ...config.shots.flatMap(s=>s.assets||[])]);
 list.delete(plan);
 for(const folder of ['am-thanh/nhac','am-thanh/sfx','voice/ban-doc']){
   for(const f of files(within(src,folder)))if(f.isFile())list.add(folder+'/'+f.name);
 }
 fs.mkdirSync(dst);
 for(const name of list){
   if(media.test(name)){
     const file=mediaFile(src,name);
     if(!fs.existsSync(file))continue;
     if(path.resolve(file)===path.resolve(within(root,m.mediaRoot),name)){
       m.media[name]=fs.statSync(file).size;
       continue;
     }
   }
   copyInput(src,dst,name);
 }
 if(!fs.existsSync(path.join(dst,'mrdee.json')))atomic(within(dst,'mrdee.json'),{version:11,shots:{}});
 adapt?.(dst,config,m);
 atomic(within(dst,documentName),m);
 atomic(within(dst,plan),config);
}
export function duplicate(root,src,title,compile){
 if(typeof title!=='string'||!title.trim()||title.length>90||/[\x00-\x1f]/.test(title))throw Error('Nhập tên dự án từ 1 đến 90 ký tự');
 const original=documentOf(src)||nativeDocument(src,readJSON(within(src,plan)));
 const id='VIDEO/mrdee-'+randomUUID().replaceAll('-','').slice(0,12),dst=within(root,id);
 const m={...original,title:title.trim(),copy:true,sealed:false,created:new Date().toISOString(),parent:path.basename(src)};
 makeProject(root,src,dst,m);
 compile(dst);
 return {id};
}
export function checkSource(dir){
 const p=readJSON(within(dir,timeline));
 for(const [name,sha] of Object.entries(p.inputs)){
   if(digest(fs.readFileSync(within(dir,name)))!==sha)throw Error('Nguồn đã đổi '+name);
 }
}
