import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

export const prefix='thu-vien/sfx/mrdee-media/';
const hash=data=>createHash('sha256').update(data).digest('hex');
const cache=new Map();
function fields(line){
 return line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(x=>x.replace(/^"|"$/g,'').replaceAll('""','"'));
}
export function library(root,within){
 const dir=within(root,prefix);
 if(!fs.existsSync(dir))return [];
 const items=[],known=new Set();
 for(const category of fs.readdirSync(dir).sort()){
   const folder=prefix+category+'/';
   if(!/^\d\d [\w &-]+$/.test(category))continue;
   const files=fs.readdirSync(within(root,folder));
   const csv=files.filter(x=>x.endsWith('.csv'));
   if(csv.length!==1)throw Error('Kiểm tra CSV '+category);
   const lines=fs.readFileSync(within(root,folder+csv[0]),'utf8').split(/\r?\n/);
   const start=lines.findIndex(x=>x.startsWith('STT,'));
   if(start<0)throw Error('Thiếu tiêu đề '+category);
   const tip=fields(lines[3])[1],usage=fields(lines[1])[1];
   for(const line of lines.slice(start+1).filter(Boolean)){
     const [,name,seconds,when,peak,target,,note]=fields(line),file=folder+name;
     if(!files.includes(name)||!name.endsWith('.mp3')||known.has(file)||!when||!(+seconds>=0)||!peak||!target||!Number.isFinite(+target-peak))throw Error('Kiểm tra '+file);
     known.add(file);
     const src=within(root,file),stat=fs.statSync(src),key=stat.mtimeMs+'-'+stat.size;
     if(cache.get(src)?.key!==key)cache.set(src,{key,sha:hash(fs.readFileSync(src))});
     const db=Math.max(-50,Math.min(-5,Math.round(target-peak)));
     items.push({group:'sound',id:'sound:'+file,file,name:name.slice(0,-4),source:'MrDee Media',category,seconds:+seconds,when,usage,tip,note,peak:+peak,target:+target,db,sha:cache.get(src).sha});
   }
   if(files.some(x=>x.endsWith('.mp3')&&!known.has(folder+x)))throw Error('Thiếu dòng CSV '+category);
 }
 return items;
}
export function localSound(root,folder,file,within){
 const data=fs.readFileSync(within(root,file)),sha=hash(data);
 const name='am-thanh/sfx/'+path.basename(file),out=within(folder,name);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 if(!fs.existsSync(out))fs.writeFileSync(out,data,{flag:'wx'});
 else if(hash(fs.readFileSync(out))!==sha)throw Error('Trùng tên SFX khác nội dung '+name);
 return [name,sha];
}
