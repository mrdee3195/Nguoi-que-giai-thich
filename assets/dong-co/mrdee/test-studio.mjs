// Mở Studio thật trên một tập tạm: các thẻ, tủ đồ, hoàn tác, lưu rồi mở lại. Tập tạm tự xóa.
//   node dong-co/mrdee/test-studio.mjs [thư mục lưu ảnh]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {service} from './server.mjs';
import {moTrinhDuyet} from '../trinh-duyet.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),parent=path.join(root,'VIDEO');
const dir=fs.mkdtempSync(path.join(parent,'studio-test-')),id=path.basename(dir),anh=process.argv[2];
const doc=n=>JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'));
let may,trinh;
try{
 execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true});
 may=service();await new Promise(ok=>may.listen(0,'127.0.0.1',ok));trinh=await moTrinhDuyet(1440,928);
 const trang=await trinh.newPage(),loi=[];
 trang.on('pageerror',e=>loi.push(e.message));trang.on('console',m=>{if(m.type()==='error')loi.push(m.text().slice(0,240))});
 const mo=async()=>{
  await trang.goto('http://127.0.0.1:'+may.address().port+'/?id='+encodeURIComponent('VIDEO/'+id)+'&proxy=1#mau-vai');
  await trang.waitForFunction(()=>{const e=document.querySelector('#loading');return e?.hidden||/error:/.test(e?.textContent)},{timeout:60000});
  assert(await trang.$eval('#loading',e=>e.hidden),await trang.$eval('#loading',e=>e.textContent));
 };
 await mo();
 const the=await trang.$$eval('#tabs [data-tab]',b=>b.map(x=>x.dataset.tab));assert(the.length>=5);
 for(const t of the){
  await trang.$eval(`#tabs [data-tab="${t}"]`,b=>b.click());
  assert((await trang.$eval('#panel',e=>e.textContent)).length>10,'thẻ trống '+t);
  if(anh){fs.mkdirSync(anh,{recursive:true});await trang.screenshot({path:path.join(anh,t.replace(/\W/g,'_')+'.png')})}
 }
 await trang.$eval('#tabs [data-tab="Nhân vật"]',b=>b.click());
 await trang.waitForSelector('.wardrobe [data-value="designer"] canvas',{timeout:15000});
 await trang.$eval('.wardrobe [data-value="designer"]',b=>b.click());
 const ao=()=>trang.evaluate(()=>document.querySelector('#view').contentWindow.mrdee.plan.shots[0].studio?.actors?.an??null);
 await trang.waitForFunction(()=>document.querySelector('#view').contentWindow.mrdee.plan.shots[0].studio?.actors?.an);
 const mac=await ao();
 await trang.$eval('#undo',b=>b.click());await trang.waitForFunction(()=>!document.querySelector('#view').contentWindow.mrdee.plan.shots[0].studio?.actors?.an?.hair);
 await trang.$eval('#redo',b=>b.click());await trang.waitForFunction(()=>document.querySelector('#view').contentWindow.mrdee.plan.shots[0].studio?.actors?.an?.hair);
 const cho=trang.waitForResponse(r=>r.url().includes('/api/save'),{timeout:15000});
 await trang.$eval('#save',b=>b.click());assert((await cho).ok());
 assert.equal(doc('mrdee.json').shots.cho.actors.an.hair,mac.hair);
 await mo();assert.equal((await ao()).hair,mac.hair);
 assert.deepEqual(loi,[]);
 console.log('PASS · Studio mở '+the.length+' thẻ, thay đồ, hoàn tác, lưu, mở lại');
}finally{
 await trinh?.close();if(may){may.closeAllConnections();may.close()}
 assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(parent));fs.rmSync(dir,{recursive:true,maxRetries:3});
}
