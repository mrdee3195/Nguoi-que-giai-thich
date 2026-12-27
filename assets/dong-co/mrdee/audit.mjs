// Review geometry before paying the cost of a full render. Warnings require human judgement.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {service,compile} from './server.mjs';
import {atomic,within,readJSON,digest} from './catalog.mjs';
import {checkpoint} from './context.mjs';
import {checkCamera} from './camera.js';
import {moTrinhDuyet} from '../trinh-duyet.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
export async function audit(folder,filter=[]){
 const dir=within(root,folder),id=path.relative(root,dir).split(path.sep).join('/');
 if(!/^VIDEO\/[^/]+$/.test(id))throw Error('Chỉ kiểm dự án Studio');
 compile(dir,true);
 const src=within(dir,'timeline-v9.json'),plan=readJSON(src);
 if(!plan.v11)throw Error('Cần dự án Studio');
 const revision=digest(fs.readFileSync(src));
 const out=within(dir,'.mrdee/qa/'+revision.slice(0,12));
 fs.mkdirSync(out,{recursive:true});
 const shots=plan.shots.filter(s=>!filter.length||filter.includes(s.id));
 if(!shots.length)throw Error('Không tìm thấy cảnh');
 const server=service();await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const report={revision,ready:plan.ready,warnings:plan.warnings,camera:checkCamera(plan),samples:0,alerts:[],shots:[]};
 const log=msg=>{console.log(msg);fs.appendFileSync(path.join(out,'audit.log'),msg+'\n')};
 let browser;
 try{
   log('PID '+process.pid+' · '+id+' · '+out);
   browser=await moTrinhDuyet();
   const page=await browser.newPage();
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+encodeURI(id)+'/video.html?quality=proxy');
   await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:90000});
   if(await page.title()!=='ready')throw Error(await page.title());
   for(const s of shots){
     const frames=[...new Set([s.a,Math.floor((s.a+s.b-1)/2),s.b-1,...(plan.review||[]).map(r=>r.frame).filter(f=>f>=s.a&&f<s.b)])].sort((a,b)=>a-b);
     const row=await page.evaluate(({frames,id})=>{
       const m=window.mrdee,cv=document.createElement('canvas');cv.width=144;cv.height=256;
       const ctx=cv.getContext('2d',{willReadFrequently:true});
       const results=[];let last;
       for(const f of frames){
         m.seek(f/30);
         const proof=window.__v9Frame;
         if(!proof?.v13||proof.shot!==id||proof.frame!==f)throw Error('Sai khung kiểm '+f);
         const flags=m.inspect(true);
         ctx.drawImage(m.canvas,0,0,144,256);
         const src=ctx.getImageData(0,0,144,256).data;
         let y=0,dark=0,light=0,movement=0;
         for(let j=0;j<src.length;j+=4){
           const v=.213*src[j]+.715*src[j+1]+.072*src[j+2];
           y+=v;dark+=Number(v<12);light+=Number(v>248);
           if(last)movement+=Math.abs(src[j+1]-last[j+1]);
         }
         const count=src.length/4;
         if(light/count>.23||dark/count>.52)flags.push('Rà dải sáng');
         if(last&&movement/count<.25)flags.push('Hình gần đứng giữa hai mốc');
         last=src;
         results.push({f,luma:Math.round(y/count),flags,thumb:flags.length?cv.toDataURL('image/jpeg',.85):null});
       }
       return results;
     },{frames,id:s.id});
     for(const sample of row){
       const {f,thumb,flags}=sample;delete sample.thumb;
       if(thumb){
         const file='f'+f+'.jpg';fs.writeFileSync(path.join(out,file),Buffer.from(thumb.split(',')[1],'base64'));
         report.alerts.push({shot:s.id,f,flags,file});
       }
     }
     report.samples+=row.length;report.shots.push({id:s.id,row});
     if(report.shots.length%10===0)log(report.shots.length+'/'+shots.length+' · '+s.id);
   }
   compile(dir,true);
   if(digest(fs.readFileSync(src))!==revision)throw Error('Timeline đã đổi khi kiểm');
   const file=filter.length?'selection.json':'audit.json';atomic(path.join(out,file),report);
   checkpoint(dir,'audit',{samples:report.samples,flags:report.alerts.length});
   log('PASS scan '+report.samples+' · rà tay '+report.alerts.length+' · '+file);
   return report;
 }finally{await browser?.close();server.closeAllConnections();server.close()}
}
if(path.resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url))await audit(process.argv[2],process.argv.slice(3));
