// One pack per shot. Exact JPEGs, no generational loss. Keep only a bounded working set.
import fs from 'node:fs';
import path from 'node:path';
import {digest,within,files} from './catalog.mjs';
const name=f=>'f'+String(f).padStart(4,'0')+'.jpg';
const packName=(dir,s)=>{
 if(!/^[0-9a-f]{64}$/.test(s.cacheKey))throw Error('Khóa cảnh sai');
 return within(dir,s.cacheKey+'.m13');
};
export function cacheRoot(folder){
 const dir=within(path.resolve(folder,'../..'),'.mrdee/cache/shots');
 fs.mkdirSync(dir,{recursive:true});return dir;
}
export function archive(dir,out,p,limit=3*1024**3){
 const journal=within(out,'verified.jsonl');
 if(!fs.existsSync(journal))return 0;
 const records=new Map();
 for(const line of fs.readFileSync(journal,'utf8').split('\n')){
   try{const r=JSON.parse(line);records.set(r.f,r)}catch{}
 }
 let saved=0;
 for(const s of p.shots){
   const target=packName(dir,s),part=target+'.'+process.pid+'.part';
   const rows=[];
   for(let f=s.a;f<s.b;f++){
     const r=records.get(f);
     if(r?.key!==s.cacheKey||!fs.existsSync(within(out,name(f))))break;
     rows.push([f,r.sha,fs.statSync(path.join(out,name(f))).size]);
   }
   if(rows.length!==s.b-s.a)continue;
   const header=Buffer.from(JSON.stringify({key:s.cacheKey,rows})+'\n');
   if(header.length>1024*1024)continue;
   const fd=fs.openSync(part,'w');let ok=true;
   try{
     fs.writeFileSync(fd,header);
     for(const [f,sha] of rows){
       const data=fs.readFileSync(within(out,name(f)));
       if(digest(data)!==sha){ok=false;break}
       fs.writeFileSync(fd,data);
     }
   }finally{fs.closeSync(fd)}
   if(!ok){fs.unlinkSync(part);continue}
   fs.renameSync(part,target);saved++;
 }
 const list=files(dir).filter(e=>e.isFile()&&/^[a-f0-9]{64}\.m13$/.test(e.name)).map(e=>{
   const file=within(dir,e.name);return {file,...fs.statSync(file)};
 }).sort((a,b)=>b.mtimeMs-a.mtimeMs);
 let bytes=0;
 for(const entry of list)if((bytes+=entry.size)>limit)fs.unlinkSync(entry.file);
 return saved;
}
export function recover(dir,p,ranges,receive){
 let count=0;
 for(const s of p.shots){
   const need=f=>ranges.some(([a,b])=>a<=f&&b>=f);
   if(!ranges.some(([a,b])=>a<s.b&&b>=s.a))continue;
   const file=packName(dir,s);
   if(!fs.existsSync(file))continue;
   let fd;
   try{
     fd=fs.openSync(file,'r');
     const head=Buffer.alloc(Math.min(1024*1024,512+(s.b-s.a)*120));
     const n=fs.readSync(fd,head,0,head.length,0);
     let offset=head.subarray(0,n).indexOf(10);
     if(offset<0)continue;
     const {key,rows}=JSON.parse(head.toString('utf8',0,offset++));
     if(key!==s.cacheKey||rows.length!==s.b-s.a)continue;
     for(let i=0;i<rows.length;i++){
       const [f,sha,len]=rows[i];
       if(f!==s.a+i||!Number.isSafeInteger(len)||len<4||len>16*1024*1024)break;
       if(need(f)){
         const data=Buffer.alloc(len);
         if(fs.readSync(fd,data,0,len,offset)===len&&digest(data)===sha){receive(f,data);count++}
       }
       offset+=len;
     }
   }catch(e){console.warn('Bỏ qua bộ nhớ tạm',s.id,e.code||'sai dữ liệu')}
   finally{if(fd!=null)fs.closeSync(fd)}
 }
 return count;
}
