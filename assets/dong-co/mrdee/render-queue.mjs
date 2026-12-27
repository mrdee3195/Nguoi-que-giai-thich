import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {digest,atomic,readJSON,within} from './catalog.mjs';
import {checkpoint} from './context.mjs';
import {recover,cacheRoot} from './clean.mjs';
import {previewMotion} from './motion14.mjs';
import {preflight} from '../phien-ban.mjs';
import {BanChup,soKhung,giuKhung,ghiGiu,demKhung,canHoi,daXuat} from './nguon14.mjs';
const frameName=i=>'f'+String(i).padStart(4,'0')+'.jpg';
export function scan(p,out){
 const records=soKhung(out),ranges=[];let reuse=0;
 for(const s of p.shots)for(let f=s.a;f<s.b;f++){
   const r=records.get(f),file=path.join(out,frameName(f));
   if(r?.key===s.cacheKey&&fs.existsSync(file)&&r.sha===digest(fs.readFileSync(file))){reuse++;continue}
   if(ranges.at(-1)?.[1]===f-1)ranges.at(-1)[1]=f;
   else ranges.push([f,f]);
 }
 return {reuse,ranges};
}
export function saveFrame(out,p,i,body){
 const s=p.shots.find(s=>s.a<=i&&i<s.b);
 if(!s||!body.length||body[0]!==255||body[1]!==216||body.at(-2)!==255||body.at(-1)!==217)throw Error('JPG lỗi');
 const file=within(out,frameName(i));
 fs.writeFileSync(file+'.part',body);fs.renameSync(file+'.part',file);
 fs.appendFileSync(path.join(out,'verified.jsonl'),JSON.stringify({f:i,key:s.cacheKey,sha:digest(body)})+'\n');
}
export class Queue{
 job=null;
 reports=new Map();
 // dich(key) trả đường dẫn tệp thật mà máy chủ cho trang dựng đọc. Thiếu nó thì không so được nguồn, chỉ dựng lại.
 constructor(dich){this.dich=dich}
 status(folder){
   return this.reports.get(folder)||{running:false,message:'Đợi lệnh xuất. Bản dựng được kiểm lại trước mỗi lần chạy.'};
 }
 accept(token,name,body){
   const j=this.job;
   if(!j||token!==j.key||j.frame>j.end||frameName(j.frame)!==name)throw Error('Không khớp lượt xuất');
   saveFrame(j.out,j.p,j.frame,body);
   if(!j.daGan){j.daGan=true;j.gan?.()}
   const done=j.p.shots.find(s=>s.b===j.frame+1);
   if(done&&j.folder)checkpoint(j.folder,'group',{shot:done.id,ordinal:j.p.shots.indexOf(done)+1,frame:j.frame,pid:j.renderPID||process.pid});
   j.frame=j.jump.get(j.frame)??j.frame+1;
   j.progress.message='Đã có '+(++j.done)+' / '+j.p.frames+' khung · '+j.out;
 }
 begin(folder,url,movie=false,preview=false,dongY=false){
   if(this.job)throw Error('Đang có lượt xuất khác');
   const p=preflight(url,true);
   if(!p?.v11||p.demo)throw Error('Cần bản V11 đã duyệt');
   const out=within(folder,'_tmp_frames/mrdee');
   fs.mkdirSync(out,{recursive:true});
   let {ranges,reuse}=preview?{ranges:[],reuse:0}:scan(p,out);
   const restored=preview?0:recover(cacheRoot(folder),p,ranges,(f,data)=>saveFrame(out,p,f,data));
   if(restored)({ranges,reuse}=scan(p,out));
   checkpoint(folder,'render',{reuse,restored,ranges:ranges.length});
   const progress={running:true,bao:[],message:'Dùng lại '+reuse+' / '+p.frames+' khung'};
   const job=this.job={p,out,folder,progress,key:randomUUID(),done:reuse};
   this.reports.set(folder,progress);
   const log=path.join(out,'render.log');
   const chup=job.chup=new BanChup(folder,decodeURIComponent(new URL(url).pathname).split('/').slice(1,3).join('/'));
   const run=async()=>{
     const xuat=daXuat(folder,out),noi=line=>{progress.bao.push(line);fs.appendFileSync(log,line+'\n')};
     const canDung=()=>p.shots.filter(s=>ranges.some(([a,b])=>a<s.b&&b>=s.a));
     if(ranges.length){
       let ket={giu:[],lyDo:{},doiTep:[]};
       // So nguồn hỏng ở đâu cũng chỉ dẫn tới dựng lại, không bao giờ chặn lượt xuất.
       if(this.dich)ket=await giuKhung({p,out,folder,id:chup.goc.slice(0,-1),dich:this.dich,chup,bao:m=>{progress.message=m}})
         .catch(e=>{noi('Không so được nguồn · '+e.message);return ket});
       if(ket.giu.length){
         if(JSON.stringify(preflight(url,true))!==JSON.stringify(p))throw Error('Đầu vào thay đổi khi đang so nguồn. Chạy lại để tiếp tục.');
         ghiGiu(out,ket.giu,{doiTep:ket.doiTep});
         chup.gan(ket.giu.map(v=>v.s),ket.giu.filter(v=>v.khung.length===v.s.b-v.s.a).map(v=>v.s));
         ({ranges,reuse}=scan(p,out));job.done=reuse;
       }
       const canh=canDung(),khung=demKhung(ranges),tom=canh.length+'/'+p.shots.length+' cảnh, '+khung+'/'+p.frames+' khung';
       noi('Sẽ dựng lại '+tom+(canh.length?' · '+canh.map(s=>s.id).join(', '):''));
       if(ket.giu.length)noi('Giữ '+ket.giu.length+' cảnh đổi khóa nhưng hình vẫn y như cũ');
       if(ket.doiTep.length)noi('Tệp đã đổi từ lượt trước · '+ket.doiTep.map(n=>n.replace('@/','')).join(', '));
       const ly={};
       for(const s of canh)if(ket.lyDo[s.id]){const l=ket.lyDo[s.id].replace(/ từ khung \d+$/,'');ly[l]=(ly[l]||0)+1}
       for(const [l,n] of Object.entries(ly))noi('Lý do · '+l+' · '+n+' cảnh');
       checkpoint(folder,'so-nguon',{canh:canh.length,khung,giu:ket.giu.length});
       if(canHoi(p,ranges,xuat)&&!dongY){
         progress.hoi={movie,canh:canh.length,tong:p.shots.length,khung,khungTong:p.frames};
         progress.message='Dừng · phim đã xuất mà sắp dựng lại '+tom+'. Đồng ý thì chạy lại với --dung-lai-het.';
         checkpoint(folder,'cho-dong-y',{canh:canh.length,khung});return;
       }
     }
     // Gắn bản chụp nguồn từ khung đầu tiên, để lượt bị ngắt giữa chừng vẫn còn bằng chứng cho phần đã dựng.
     const dung=canDung(),tron=dung.filter(s=>ranges.some(([a,b])=>a<=s.a&&b>=s.b-1));
     job.gan=()=>dung.length&&chup.gan(dung,tron);
     if(preview||ranges.length){
       progress.message='Đang rà chuyển động V14 trước khi render';
       const review=await previewMotion(url,p,preview?[[0,p.frames-1]]:ranges,folder,r=>{
         progress.message='Rà chuyển động · '+r.shots.length+'/'+r.total+' cảnh';
       });
       checkpoint(folder,'motion-ok',{tested:review.total,review:review.review});
       if(preview){progress.message='Đủ '+review.total+' cảnh đã rà · cần xem '+(review.review.join(', ')||'0');return}
     }
     if(ranges.length){
       const a=ranges[0][0],b=ranges.at(-1)[1];
       job.jump=new Map(ranges.slice(1).map(([start],i)=>[ranges[i][1],start]));
       job.frame=a;job.end=b;
       const child=spawn(process.execPath,[path.resolve(folder,'../../dong-co/render.mjs'),url,String(a),String(b)],{
         windowsHide:true,env:{...process.env,MRDEE_JOB:job.key,MRDEE_RANGES:JSON.stringify(ranges)},stdio:['ignore','pipe','pipe']});
       job.renderPID=child.pid;
       fs.appendFileSync(log,JSON.stringify({time:new Date().toISOString(),pid:child.pid,range:[a,b],ranges})+'\n');
       const write=buf=>fs.appendFileSync(log,buf);
       child.stdout.on('data',write);child.stderr.on('data',write);
       await new Promise((ok,fail)=>{
         child.once('error',fail);
         child.once('close',code=>code||job.frame!==b+1?fail(Error('Gián đoạn · '+log)):ok())
       });
     }
     const verified=preflight(url,true);
     if(JSON.stringify(verified)!==JSON.stringify(p)||scan(p,out).ranges.length)throw Error('Đầu vào thay đổi hoặc thiếu khung. Chạy lại để tiếp tục.');
     job.gan();
     atomic(path.join(out,'complete.json'),{frames:p.frames,keys:p.shots.map(s=>s.cacheKey),completed:new Date().toISOString()});
     checkpoint(folder,'frames-ok',{reuse,restored,frames:p.frames});
     if(movie){
       progress.message='Đang phối âm, ghép chữ và kiểm tra MP4';
       const worker=spawn(process.execPath,[path.resolve(folder,'../../dong-co/mrdee/finish.mjs'),folder,'--existing'],{windowsHide:true,stdio:['ignore','pipe','pipe']});
       fs.appendFileSync(log,JSON.stringify({pid:worker.pid,action:'movie'})+'\n');
       let text='';
       worker.stdout.on('data',buf=>{fs.appendFileSync(log,buf);text=(text+buf.toString()).slice(-800)});
       worker.stderr.on('data',buf=>fs.appendFileSync(log,buf));
       await new Promise((ok,fail)=>{
         worker.once('error',fail);worker.once('close',code=>code?fail(Error('Kiểm nhật ký ghép · '+log)):ok());
       });
       progress.message='Đã kiểm MP4 · '+(text.match(/MP4 (nhap-v14-.*)/)?.[1]||folder);return;
     }
     progress.message='Đủ '+p.frames+' khung · dùng lại '+reuse+' · '+out;
   };
   run().catch(e=>{progress.message=e.message;checkpoint(folder,'error')}).finally(()=>{progress.running=false;this.job=null});
   return progress;
 }
}
