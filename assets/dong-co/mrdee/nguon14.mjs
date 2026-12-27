// Phim đã xuất mà sửa vài đoạn thì chỉ dựng lại cảnh thật sự đổi.
// Khóa cảnh gộp mọi tệp chung, nên sửa một dòng lịch vai là cả phim đổi khóa. Tệp này tìm bằng chứng cảnh nào
// vẫn vẽ y như cũ: dựng lại đúng nguồn của lượt trước, so vân tay lệnh vẽ từng khung với nguồn hiện tại.
// Thiếu nguồn cũ, gặp lệnh lạ hoặc lệch một khung thì cảnh đó dựng lại. Không bao giờ đoán.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {digest,atomic,within,files,readJSON} from './catalog.mjs';
import {moTrinhDuyet} from '../trinh-duyet.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),frameName=f=>'f'+String(f).padStart(4,'0')+'.jpg';
const NHAN='dong-co/dong-co.js',SHA=/^[0-9a-f]{64}$/;

// ---------- Kho nguồn ----------
// tep/<sha> là nội dung, ban/<id>.json là danh sách tệp của một lượt, khoa.jsonl nối khóa cảnh với lượt đã dựng nó.
export function khoNguon(folder){
 const dir=within(path.resolve(folder,'../..'),'.mrdee/cache/nguon');
 for(const d of ['tep','ban'])fs.mkdirSync(path.join(dir,d),{recursive:true});
 return dir;
}
function soKhoa(kho){
 const file=path.join(kho,'khoa.jsonl'),map=new Map();
 if(fs.existsSync(file))for(const line of fs.readFileSync(file,'utf8').split('\n')){
   try{const r=JSON.parse(line);map.set(r.key,r.ban)}catch{/* dòng cuối bị ngắt */}
 }
 return map;
}
function moBan(kho,id){
 const file=path.join(kho,'ban',id+'.json');
 if(!SHA.test(id)||!fs.existsSync(file))return null;
 const tep=readJSON(file).tep;
 const doc=name=>{
   const f=path.join(kho,'tep',tep[name]);
   const data=SHA.test(tep[name])&&fs.existsSync(f)?fs.readFileSync(f):null;
   if(!data||digest(data)!==tep[name])throw Error('Kho nguồn hỏng '+name);
   return data;
 };
 return {id,tep,doc,du:()=>{try{for(const n of Object.keys(tep))doc(n);return true}catch{return false}}};
}
export function banCuaKhoa(kho,key){
 const id=soKhoa(kho).get(key);
 return id?moBan(kho,id):null;
}
const hop=(a,b)=>Object.keys(a).every(k=>!Object.hasOwn(b,k)||a[k]===b[k]);
// Ghi đúng những byte trang dựng đã nhận. Tên thư mục tập đổi thành @ để bản nhân bản vẫn tra được.
export class BanChup{
 tep={};lech=null;
 constructor(folder,id){this.folder=folder;this.goc=id+'/'}
 ten(key){return key.startsWith(this.goc)?'@/'+key.slice(this.goc.length):key}
 ghi(key,data){
   const name=this.ten(key),sha=digest(data);
   if(this.tep[name]&&this.tep[name]!==sha){this.lech??=name;return}
   if(this.tep[name])return;
   const file=path.join(khoNguon(this.folder),'tep',sha),now=new Date();
   if(fs.existsSync(file)&&fs.statSync(file).size===data.length)fs.utimesSync(file,now,now);
   else{fs.writeFileSync(file+'.'+process.pid,data);fs.renameSync(file+'.'+process.pid,file)}
   this.tep[name]=sha;
 }
 // canh: cảnh có khung dựng từ lượt này. tron: cảnh có toàn bộ khung dựng từ lượt này.
 gan(canh,tron){
   const kho=khoNguon(this.folder);
   if(!Object.keys(this.tep).length)return false;
   if(this.lech){ // nguồn đổi giữa lượt: khung vừa dựng không còn nguồn nào để đối chiếu
     const cu=soKhoa(kho);
     fs.appendFileSync(path.join(kho,'khoa.jsonl'),canh.filter(s=>cu.get(s.cacheKey)).map(s=>JSON.stringify({key:s.cacheKey,ban:null})+'\n').join(''));
     return false;
   }
   const tep=Object.fromEntries(Object.entries(this.tep).sort()),id=digest(JSON.stringify(tep)),so=soKhoa(kho);
   if(!fs.existsSync(path.join(kho,'ban',id+'.json')))atomic(path.join(kho,'ban',id+'.json'),{tap:this.goc,luc:new Date().toISOString(),tep});
   const rows=[];
   for(const s of canh){
     const cu=so.get(s.cacheKey);let ban=id;
     // Cảnh ghép từ hai lượt chỉ có một nguồn khi hai bản chụp không mâu thuẫn.
     if(!tron.includes(s)&&cu!==id){const m=cu&&moBan(kho,cu);ban=m&&hop(m.tep,tep)?id:null}
     if(so.has(s.cacheKey)?cu!==ban:ban)rows.push(JSON.stringify({key:s.cacheKey,ban})+'\n');
   }
   if(rows.length)fs.appendFileSync(path.join(kho,'khoa.jsonl'),rows.join(''));
   don(path.join(kho,'tep'));return true;
 }
}
function don(dir,limit=1024**3){
 let bytes=0;
 for(const e of files(dir).filter(e=>SHA.test(e.name)).map(e=>({file:path.join(dir,e.name),...fs.statSync(path.join(dir,e.name))})).sort((a,b)=>b.mtimeMs-a.mtimeMs))
   if((bytes+=e.size)>limit)fs.unlinkSync(e.file);
}

// ---------- Chọn cảnh và luật ----------
export function soKhung(out){
 const journal=path.join(out,'verified.jsonl'),records=new Map();
 if(fs.existsSync(journal))for(const line of fs.readFileSync(journal,'utf8').split('\n')){
   try{const r=JSON.parse(line);records.set(r.f,r)}catch{/* interrupted last record */}
 }
 return records;
}
export function ungVien(p,out){
 const records=soKhung(out),list=[];
 for(const s of p.shots){
   const khung=[];let khoa=null,ok=true;
   for(let f=s.a;f<s.b&&ok;f++){
     const r=records.get(f),file=path.join(out,frameName(f)),lanh=r&&fs.existsSync(file)&&digest(fs.readFileSync(file))===r.sha;
     if(lanh&&r.key===s.cacheKey)continue;
     ok=lanh&&(khoa===null||khoa===r.key);khoa??=r?.key;khung.push(f);
   }
   if(ok&&khung.length)list.push({s,khoa,khung,sha:khung.map(f=>records.get(f).sha)});
 }
 return list;
}
// Vân tay chỉ thấy lệnh vẽ. Phông chữ, CSS và khâu nén ảnh trong nen.js nằm ngoài tầm nhìn của nó.
const MU=name=>/\.(ttf|otf|woff2?|css)$/i.test(name)||name==='dong-co/nen.js';
export function khacNguon(a,b){
 const doi=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]).sort();
 return {doi:doi.filter(k=>Object.hasOwn(a,k)&&Object.hasOwn(b,k)),mu:doi.filter(MU)};
}
export const demKhung=ranges=>ranges.reduce((n,[a,b])=>n+b-a+1,0);
export const canHoi=(p,ranges,daXuat)=>{const n=demKhung(ranges);return daXuat&&n>=300&&n*2>=p.frames};
export const daXuat=(folder,out)=>fs.existsSync(path.join(out,'complete.json'))||files(folder).some(e=>e.isFile()&&/^nhap-v14-.*\.mp4$/.test(e.name));
// Chỉ động cơ gọi hàm này, sau khi hai khóa kiểm cùng đạt. Ảnh giữ nguyên, dòng mới dẫn tới tệp bằng chứng.
export function ghiGiu(out,giu,them={}){
 if(!giu.length)return null;
 const luc=new Date().toISOString(),ten='bang-chung-'+luc.replaceAll(':','-')+'.json';
 atomic(path.join(out,ten),{luc,...them,canh:giu.map(v=>({id:v.s.id,khung:[v.khung[0],v.khung.at(-1)],so:v.khung.length,tu:v.khoa,key:v.s.cacheKey,ban:v.ban,vanTay:v.vanTay,lech:v.lech}))});
 fs.appendFileSync(path.join(out,'verified.jsonl'),giu.flatMap(v=>v.khung.map((f,i)=>JSON.stringify({f,key:v.s.cacheKey,sha:v.sha[i],tu:v.khoa,bangChung:ten})+'\n')).join(''));
 return ten;
}

// ---------- So nguồn cũ với nguồn mới ----------
const LOAI={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp'};
// Bản đồ pháp tuyến của nhân vật tính lại từng điểm ảnh, chiếm hơn một phần ba thời gian. Nó là hàm thuần của ảnh nguồn
// nên thoát sớm được, với điều kiện mã dong-co.js đi vào vân tay. Không thấy đúng mẫu thì để nguyên, chỉ chậm hơn.
const MAU='  const d = img.data;\n  const n = nw * nh;',THOAT='  if (window.__vanTay14?.bo) { nctx.putImageData(img, 0, 0); normTex.needsUpdate = true; return; }\n';
async function mayChu(doc){
 const srv=http.createServer((req,res)=>{
   try{
     if(req.method!=='GET')throw Error('Chỉ đọc');
     const name=decodeURIComponent(new URL(req.url,'http://x').pathname.slice(1));let data=doc(name);
     if(name===NHAN){const s=data.toString('utf8').replace(/\r\n/g,'\n');if(s.split(MAU).length===2)data=Buffer.from(s.replace(MAU,THOAT+MAU))}
     res.writeHead(200,{'Content-Type':LOAI[path.extname(name).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
   }catch{res.writeHead(404);res.end()}
 });
 await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
 return {url:'http://127.0.0.1:'+srv.address().port+'/',dong:()=>{srv.closeAllConnections();srv.close()}};
}
async function moTrang(browser,may,id,vanTay,muoi){
 const page=await (await browser.createBrowserContext()).newPage();
 if(vanTay){await page.evaluateOnNewDocument(vanTay);await page.evaluateOnNewDocument(n=>{window.__vanTay14.muoi=n},muoi)}
 await page.goto(may.url+id.split('/').map(encodeURIComponent).join('/')+'/video.html?quality=final');
 await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:150000,polling:150});
 if(await page.title()!=='ready')throw Error(await page.title());
 // Trang mở không có ?render tự vẽ khung 0. Thiếu lần vẽ này thì trạng thái đầu phim có thể khác, xem render.mjs.
 if(await page.evaluate(()=>window.__v9Frame?.frame)!==0)throw Error('trang chưa vẽ khung 0');
 return page;
}
// Khung đầu cảnh vẽ thừa một lần để gạt trạng thái còn sót của cảnh trước.
const bam=(page,khung,moi)=>page.evaluate((khung,moi)=>{
 const G=window.__vanTay14,cv=window.mrdee.canvas,ma=[];G.bo=true;
 if(moi)window.renderAt(khung[0]/30);
 for(const f of khung){G.quen(cv);window.renderAt(f/30);if(window.__v9Frame?.frame!==f)throw Error('Sai số khung '+f);ma.push(G.ma(cv))}
 const la=G.la();if(la)throw Error('Lệnh chưa biết: '+la);
 return ma;
},khung,moi);
const soTrang=khung=>Math.max(1,Math.min(5,Math.ceil(khung/150),Math.floor(os.cpus().length/3),Math.floor((os.freemem()/1024**3-4)/TRANG_GB/2)));
const TRANG_GB=1.2;
// Khóa kiểm thứ hai: dựng thật một khung giữa cảnh rồi so với ảnh cũ theo ô 16 điểm ảnh. Khóa này bắt lỗi thô như
// sai cảnh, sai khung, thiếu vật. Hai lượt dựng cùng nguồn đã lệch tới 37,5 ở mép vật vì lớp bóng khuất dùng hạt
// ngẫu nhiên, còn lệch 9 khung hình thì từ 65 trở lên (đo trên 48 cảnh của tập 20).
export const NGUONG=50;
export const soAnh=(page,f,jpg)=>page.evaluate(async(f,b64)=>{
 window.renderAt(f/30);
 const cu=await createImageBitmap(await (await fetch('data:image/jpeg;base64,'+b64)).blob()),cv=window.mrdee.canvas;
 if(cu.width!==cv.width||cu.height!==cv.height)return 255;
 const c=document.createElement('canvas');c.width=cu.width;c.height=cu.height;const x=c.getContext('2d',{willReadFrequently:true});
 const lay=src=>{x.drawImage(src,0,0);return x.getImageData(0,0,c.width,c.height).data},a=lay(cu),b=lay(cv);let max=0;
 for(let Y=0;Y+16<=c.height;Y+=16)for(let X=0;X+16<=c.width;X+=16){
  let d=0;for(let y=Y;y<Y+16;y++)for(let i=(y*c.width+X)*4,z=i+64;i<z;i+=4)d+=a[i]-b[i]+a[i+1]-b[i+1]+a[i+2]-b[i+2];
  max=Math.max(max,Math.abs(d)/768);
 }
 return Math.round(max*10)/10;
},f,jpg.toString('base64'));

// Trả về các cảnh giữ được cùng lý do của cảnh không giữ. dich(key) cho đường dẫn tệp thật của nguồn hiện tại.
export async function giuKhung({p,out,folder,id,dich,chup,bao=()=>{}}){
 const kho=khoNguon(folder),so=soKhoa(kho),nhom=new Map(),ket={giu:[],lyDo:{},doiTep:[]};
 for(const v of ungVien(p,out)){
   const ban=so.get(v.khoa);
   if(!ban)ket.lyDo[v.s.id]='chưa có bản chụp nguồn của lượt trước';
   else nhom.set(ban,[...nhom.get(ban)||[],{...v,ban}]);
 }
 const tra=(v,ly)=>{ket.lyDo[v.s.id]=ly};
 for(const [maBan,list] of nhom){
   const cu=moBan(kho,maBan);
   if(!cu?.du()){list.forEach(v=>tra(v,'kho nguồn thiếu hoặc hỏng'));continue}
   let qua=[];
   try{qua=await soNhom(cu,list)}catch(e){list.forEach(v=>tra(v,'không so được · '+e.message.slice(0,160)))}
   ket.giu.push(...qua);
 }
 return ket;

 async function soNhom(cu,list){
   const vanTay=fs.readFileSync(path.join(here,'van-tay14.js'),'utf8');
   const docMoi=name=>{const data=fs.readFileSync(dich(name));chup.ghi(name,data);return data};
   const muoi=data=>parseInt(digest(data).slice(0,12),16);
   const mc=await mayChu(name=>cu.doc(chup.ten(name))),mm=await mayChu(docMoi),br=[];
   const viec=[...list],giong=[],tong=list.reduce((n,v)=>n+v.khung.length,0),n=soTrang(tong);let xong=0;
   try{
     br.push(...await Promise.all([moTrinhDuyet(),moTrinhDuyet()]));
     await Promise.all(Array.from({length:n},async()=>{
       const [a,b]=await Promise.all([moTrang(br[0],mc,id,vanTay,muoi(cu.doc(NHAN))),moTrang(br[1],mm,id,vanTay,muoi(docMoi(NHAN)))]);
       const khac=khacNguon(cu.tep,chup.tep);
       if(khac.mu.length)throw Error('tệp nằm ngoài tầm nhìn đã đổi: '+khac.mu.join(', '));
       for(let v;v=viec.shift();){
         let lech=null;const ma=[];
         for(let i=0;i<v.khung.length&&lech===null;i+=30){
           const doan=v.khung.slice(i,i+30),[x,y]=await Promise.all([bam(a,doan,!i),bam(b,doan,!i)]);
           const k=x.findIndex((m,j)=>m!==y[j]);if(k>=0)lech=doan[k];ma.push(...y);
         }
         xong+=v.khung.length;bao('So nguồn cũ và mới · '+xong+'/'+tong+' khung');
         if(lech===null)giong.push({...v,vanTay:digest(ma.join())});else tra(v,'hình đổi từ khung '+lech);
       }
     }));
     ket.doiTep=[...new Set([...ket.doiTep,...khacNguon(cu.tep,chup.tep).doi])];
     await Promise.all(br.splice(0).map(x=>x.close()));
     if(!giong.length)return [];
     bao('Kiểm một khung thật ở '+giong.length+' cảnh định giữ');
     br.push(await moTrinhDuyet());
     const qua=[],cho=[...giong];
     await Promise.all(Array.from({length:Math.min(2,n)},async()=>{
       const page=await moTrang(br[0],mm,id);
       for(let v;v=cho.shift();){
         const f=v.khung[v.khung.length>>1];v.lech=await soAnh(page,f,fs.readFileSync(path.join(out,frameName(f))));
         if(v.lech<=NGUONG)qua.push(v);else tra(v,'khung thật lệch '+v.lech+' tại '+f);
       }
     }));
     if(chup.lech)throw Error('nguồn đổi trong lúc đang so: '+chup.lech);
     return qua.sort((x,y)=>x.s.a-y.s.a);
   }finally{await Promise.all(br.map(x=>x.close().catch(()=>{})));mc.dong();mm.dong()}
 }
}
