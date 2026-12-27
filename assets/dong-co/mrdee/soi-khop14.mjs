// Soi khớp cả phim theo từng khung, chỉ tính tư thế nên không cần render.
//   node dong-co/mrdee/soi-khop14.mjs VIDEO/<tập> [giây đầu] [giây cuối]      thoát 1 khi có lỗi
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {timLoi,dong} from './khop14.js';

/** page đã mở video.html. ranges: [[khung đầu, khung cuối], ...]. */
export async function soiKhop(page,plan,ranges){
  if(plan.khop14!==1)return [];
  const khung=[];
  for(const s of plan.shots){
    const fs=[];
    for(let f=s.a;f<s.b;f++)if(ranges.some(([a,b])=>f>=a&&f<=b))fs.push(f);
    for(let i=0;i<fs.length;i+=240)khung.push(...await page.evaluate((fs,shot)=>{
      if(!window.__soiKhop)throw Error('Trang chưa nạp khớp tay V14');
      return fs.map(f=>({f,shot,vai:structuredClone(window.__soiKhop(f/30))}));
    },fs.slice(i,i+240),s.id));
  }
  return timLoi(khung);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)(async()=>{
  // Không await ở ngoài cùng: server.mjs nạp motion14, motion14 lại nạp chính tệp này.
  const {moTrinhDuyet}=await import('../trinh-duyet.mjs'),{service}=await import('./server.mjs');
  const root=path.resolve(import.meta.dirname,'../..'),dir=path.resolve(process.argv[2]),[a=0,b=1e9]=process.argv.slice(3).map(Number);
  const server=service();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await moTrinhDuyet(540,960);
  try{
    const page=await browser.newPage(),rel=path.relative(root,dir).split(path.sep).map(encodeURIComponent).join('/');
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+rel+'/video.html?quality=proxy');
    await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:180000});
    if(await page.title()!=='ready')throw Error(await page.title());
    const plan=await page.evaluate(()=>({khop14:window.mrdee.plan.khop14,shots:window.mrdee.plan.shots.map(s=>({id:s.id,a:s.a,b:s.b}))}));
    if(plan.khop14!==1)throw Error('Tập này chưa bật khop14 trong ke-hoach-v9.json');
    const t0=Date.now(),ra=await soiKhop(page,plan,[[Math.round(a*30),Math.round(b*30)]]),loi=ra.filter(x=>!x.nhac),nhac=ra.filter(x=>x.nhac);
    console.log(loi.length?'LỖI KHỚP ('+loi.length+'):\n'+loi.map(dong).join('\n'):'Khớp sạch: '+plan.shots.length+' cảnh.');
    if(nhac.length)console.log('Nhắc, không chặn ('+nhac.length+'):\n'+nhac.map(dong).join('\n'));
    console.log('Soi trong '+((Date.now()-t0)/1000).toFixed(1)+' giây');
    if(loi.length)process.exitCode=1;
  }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e.message);process.exit(1)});
