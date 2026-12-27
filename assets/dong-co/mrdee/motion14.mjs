// Small readback before committing to full-quality frames. Never used for final pictures.
import {moTrinhDuyet} from '../trinh-duyet.mjs';
import path from 'node:path';
import fs from 'node:fs';
import {atomic,within,digest} from './catalog.mjs';
import {soiKhop} from './soi-khop14.mjs';
import {dong} from './khop14.js';
import {doVai,doCham,dongPhim,toMau} from './do-phim14.mjs';

// Mức sáng môi trường từng giờ đọc thẳng từ bảng times của v9.js, so với giờ ban ngày.
export const sangGio=(()=>{
 const src=fs.readFileSync(new URL('../v9.js',import.meta.url),'utf8'),bang=src.slice(src.indexOf('const times={'),src.indexOf('};',src.indexOf('const times={')));
 const ibl=Object.fromEntries([...bang.matchAll(/^\s*(\w+):\s*(\[.*\]),?\s*$/gm)].map(([,k,v])=>[k,JSON.parse(v.replace(/'/g,'"').replace(/([\[,])\./g,'$10.'))[5]]));
 if(!['dawn','day','sunset','night'].every(k=>ibl[k]>0))throw Error('Không đọc được bảng giờ trong v9.js');
 return Object.fromEntries(Object.entries(ibl).map(([k,v])=>[k,v/ibl.day]));
})();

export async function previewMotion(url,plan,ranges,folder,onShot=()=>{}){
 const shots=plan.shots.filter(s=>ranges.some(([lo,hi])=>lo<s.b&&hi>=s.a));
 const result={version:14,revision:digest(fs.readFileSync(within(folder,'timeline-v9.json'))),total:shots.length,shots:[],blocked:[],review:[],saiSang:[]};
 const output=within(folder,'.mrdee/context/motion.json');
 const browser=await moTrinhDuyet(540,960);
 try{
  const page=await browser.newPage();
  const address=new URL(url);
  address.searchParams.set('quality','proxy');
  await page.goto(address.href);
  await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:90000});
  if(await page.title()!=='ready')throw Error(await page.title());
  // Khớp tay chân rà trước, vì chỉ tính tư thế nên nhanh hơn vẽ hình.
  result.khop=await soiKhop(page,plan,ranges);
  const saiKhop=result.khop.filter(x=>!x.nhac);
  if(saiKhop.length){
   atomic(output,result);
   throw Error('Khớp tay chân sai trước render · '+saiKhop.slice(0,8).map(dong).join(' / ')+(saiKhop.length>8?' / và '+(saiKhop.length-8)+' lỗi nữa':'')+' · xem .mrdee/context/motion.json');
  }
  // Tập bật dang14: đo chân chạm sàn, mông chạm ghế và tay chân lòi khỏi vải. Phần vải cần trang riêng có tay chân tô màu.
  if(plan.dang14===1){
   const vai=await browser.newPage();await toMau(vai);await vai.goto(address.href);
   await vai.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:90000,polling:100});
   if(await vai.title()!=='ready')throw Error(await vai.title());
   const [a,b]=await Promise.all([doCham(page,plan.shots,ranges),doVai(vai,plan.shots,ranges)]);await vai.close();
   const ca=[...a.loi,...b.loi];result.dang=ca.filter(l=>!l.thoang);result.nhacDang=ca.filter(l=>l.thoang).map(dongPhim);
   if(result.dang.length){
    atomic(output,result);
    throw Error('Dáng hoặc vải sai trước render · '+result.dang.slice(0,8).map(dongPhim).join(' / ')+(result.dang.length>8?' / và '+(result.dang.length-8)+' lỗi nữa':'')+' · xem .mrdee/context/motion.json');
   }
  }
  for(const s of shots){
   const row=await page.evaluate(async({a,b,id})=>{
    const cv=document.createElement('canvas');cv.width=108;cv.height=192;
    const ctx=cv.getContext('2d',{willReadFrequently:true});
    let samples=0;
    const sample=async f=>{
      await window.renderAt(f/30);
      const stamp=window.__v9Frame;
      if(stamp?.shot!==id||stamp?.frame!==f||!stamp.v13)throw Error('Kiểm tra lại bộ dựng '+id+' #'+f);
      ctx.drawImage(window.mrdee.canvas,0,0,cv.width,cv.height);
      samples++;
      return ctx.getImageData(0,0,cv.width,cv.height).data;
    };
    const diff=(u,v)=>{
      let sum=0;
      for(let i=0;i<u.length;i+=4)for(let c=0;c<3;c++)sum+=Math.abs(u[i+c]-v[i+c]);
      return sum/(u.length*.75);
    };
    for(const f of window.__insertFrames14??[]){
      if(f<a||f>=b)continue;
      await sample(f);
      const issues=window.__checkInsert14(f);
      if(issues.length)throw Error(issues.join(' / '));
    }
    let den=null,prev,last,still=0,quiet=0,min=255,sang=null,gio=null;
    const spans=[];
    for(let f=a;;f=Math.min(f+5,b-1)){
      const pixels=await sample(f);
      if(den===null){let n=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]<14)n++;if(n>2000)den=f}
      if(f===a){sang=window.__sangDoVat?.()??null;gio=window.__v9Frame.time}
      if(prev){
        const d=diff(prev,pixels);min=Math.min(d,min);
        quiet=d<.18?quiet+f-last:0;
        if(quiet>=10)spans.push([Math.max(a,f-quiet-2),Math.min(b,f+5)]);
      }
      prev=pixels;last=f;
      if(f===b-1)break;
    }
    // Recheck all 12 consecutive frames around a suspect sample. No cut may bridge two shots.
    let first=null;
    if(spans.length){
      prev=null;
      for(let f=spans[0][0];f<spans.at(-1)[1];f++){
        const pixels=await sample(f);
        still=prev&&diff(prev,pixels)<.02?still+1:0;
        if(still>=11){first=f-11;break}
        prev=pixels;
      }
    }
    return {id,samples,first,den,min:+min.toFixed(4),quiet:!!spans.length,sang,gio};
   },{a:s.a,b:s.b,id:s.id});
   result.shots.push({...row,key:s.cacheKey});
   if(row.first!==null)result.blocked.push(row.id+' #'+row.first);
   if(row.quiet)result.review.push(row.id);
   if(plan.dang14===1&&row.den!==null&&!s.den14)(result.den??=[]).push(row.id+' #'+row.den);
   // Đồ vật phải sáng theo giờ và nen của chính cảnh này, không phụ thuộc cảnh nào được vẽ trước. Tập không dùng dep14 thì v9.js tự lo.
   const dung=sangGio[row.gio]*(s.dep?.nen??1);
   if(row.sang!==null&&!(Math.abs(row.sang-dung)<=.005))result.saiSang.push(`${row.id} (${row.gio}) ${row.sang.toFixed(2)} thay vì ${dung.toFixed(2)}`);
   atomic(output,result);
   onShot(result);
  }
 }finally{await browser.close()}
 if(result.saiSang.length)throw Error('Đồ vật sáng sai giờ của cảnh, chưa xuất khung nào · '+result.saiSang.join(', ')+' · xem .mrdee/context/motion.json');
 if(result.den)throw Error('Khung có mảng đen trước render · '+result.den.join(', ')+' · cảnh cố ý để đen thì ghi "den14":true · xem .mrdee/context/motion.json');
 if(result.blocked.length)throw Error('Phát hiện 12 khung gần đứng trước render · '+result.blocked.join(', ')+' · xem .mrdee/context/motion.json');
 return result;
}
