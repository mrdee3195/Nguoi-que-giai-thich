// node dong-co/mrdee/test-nguon14.mjs [--gpu]
// Phép thử thuần chạy trong thư mục tạm của máy. --gpu dựng thật một tập thử nhỏ trong VIDEO rồi xoá.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {digest,atomic} from './catalog.mjs';
import {scan,saveFrame} from './render-queue.mjs';
import {BanChup,khoNguon,banCuaKhoa,ungVien,canHoi,ghiGiu,khacNguon} from './nguon14.mjs';
const jpg=(...x)=>Buffer.from([255,216,...x,255,217]);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nguon14-'));
try{
 const folder=path.join(tmp,'VIDEO/thu'),out=path.join(folder,'_tmp_frames/mrdee');
 fs.mkdirSync(out,{recursive:true});
 const K=n=>digest('khoa '+n),plan=(...keys)=>({frames:3*keys.length,shots:keys.map((k,i)=>({id:'S'+i,a:3*i,b:3*i+3,cacheKey:K(k)}))});
 const cu=plan('a','b','c'),kho=khoNguon(folder);

 // 1. Kho nguồn: lưu theo nội dung, tệp trùng chỉ giữ một bản, đường dẫn của tập không dính tên thư mục.
 const x=new BanChup(folder,'VIDEO/thu');
 x.ghi('VIDEO/thu/moc.js',Buffer.from('lịch 1'));x.ghi('dong-co/v9.js',Buffer.from('lõi'));x.ghi('dong-co/v8.js',Buffer.from('lõi'));
 assert.ok(x.gan(cu.shots,cu.shots));
 const ban=banCuaKhoa(kho,K('a'));
 assert.deepEqual(Object.keys(ban.tep).sort(),['@/moc.js','dong-co/v8.js','dong-co/v9.js']);
 assert.equal(ban.doc('@/moc.js').toString(),'lịch 1');
 assert.equal(fs.readdirSync(path.join(kho,'tep')).length,2);
 assert.equal(banCuaKhoa(kho,K('chưa có')),null);

 // 2. Nguồn đổi ngay trong lúc dựng thì lượt đó không được làm bằng chứng.
 const y=new BanChup(folder,'VIDEO/thu');
 y.ghi('dong-co/v9.js',Buffer.from('một'));y.ghi('dong-co/v9.js',Buffer.from('hai'));
 assert.equal(y.gan(plan('d').shots,plan('d').shots),false);assert.equal(banCuaKhoa(kho,K('d')),null);

 // 3. Cảnh dựng dở ở hai lượt với nguồn khác nhau cũng không được làm bằng chứng. Nguồn hợp nhau thì được.
 const z=new BanChup(folder,'VIDEO/thu');z.ghi('VIDEO/thu/moc.js',Buffer.from('lịch 1'));z.ghi('dong-co/them.js',Buffer.from('nạp muộn'));
 z.gan(cu.shots.slice(0,1),[]);assert.ok(banCuaKhoa(kho,K('a')).tep['dong-co/them.js']);
 const w=new BanChup(folder,'VIDEO/thu');w.ghi('VIDEO/thu/moc.js',Buffer.from('lịch 2'));
 w.gan(cu.shots.slice(0,2),[cu.shots[1]]);
 assert.equal(banCuaKhoa(kho,K('a')),null);assert.equal(banCuaKhoa(kho,K('b')).doc('@/moc.js').toString(),'lịch 2');

 // 4. Tệp trong kho bị hỏng thì coi như không có nguồn cũ.
 const c=banCuaKhoa(kho,K('c'));fs.writeFileSync(path.join(kho,'tep',c.tep['@/moc.js']),'hỏng');
 assert.throws(()=>c.doc('@/moc.js'),/hỏng/);assert.equal(banCuaKhoa(kho,K('c')).du(),false);
 console.log('PASS • kho nguồn, nguồn đổi giữa chừng, dựng dở, tệp hỏng');

 // 5. Chỉ xét cảnh mà mọi khung thiếu khóa đều còn ảnh lành và cùng một khóa cũ.
 for(let f=0;f<9;f++)saveFrame(out,cu,f,jpg(f));
 const moi=plan('a','B','C');
 assert.deepEqual(ungVien(moi,out).map(v=>[v.s.id,v.khoa,v.khung]),[['S1',K('b'),[3,4,5]],['S2',K('c'),[6,7,8]]]);
 fs.writeFileSync(path.join(out,'f0007.jpg'),'rách');
 assert.deepEqual(ungVien(moi,out).map(v=>v.s.id),['S1']);
 saveFrame(out,moi,3,jpg(33));assert.deepEqual(ungVien(moi,out)[0].khung,[4,5]);
 saveFrame(out,plan('a','khác','c'),4,jpg(44));assert.deepEqual(ungVien(moi,out),[]);

 // 6. Dòng chuyển khóa: giữ nguyên ảnh, ghi rõ khóa cũ và tệp bằng chứng, cảnh khác không bị đụng.
 for(let f=3;f<6;f++)saveFrame(out,cu,f,jpg(f));
 const v=ungVien(moi,out)[0],truoc=fs.readFileSync(path.join(out,'f0004.jpg'));
 ghiGiu(out,[{...v,ban:'x'.repeat(64),vanTay:'v',lech:1}],{ghiChu:'thử'});
 assert.deepEqual(scan(moi,out).ranges,[[6,8]]);assert.ok(truoc.equals(fs.readFileSync(path.join(out,'f0004.jpg'))));
 const dong=fs.readFileSync(path.join(out,'verified.jsonl'),'utf8').trim().split('\n').slice(-3).map(l=>JSON.parse(l));
 assert.deepEqual(dong.map(d=>[d.f,d.key,d.tu]),[3,4,5].map(f=>[f,K('B'),K('b')]));
 const bc=JSON.parse(fs.readFileSync(path.join(out,dong[0].bangChung)));
 assert.equal(bc.canh[0].id,'S1');assert.equal(bc.canh[0].vanTay,'v');
 console.log('PASS • chọn cảnh để so, chuyển khóa kèm bằng chứng');

 // 7. Kênh vân tay không nhìn thấy (phông chữ, CSS, khâu lưu ảnh) đổi thì không giữ gì.
 const A={'a.js':'1','dong-co/nen.js':'1','tai-nguyen/x.ttf':'1'};
 assert.deepEqual(khacNguon(A,{...A,'a.js':'2'}),{doi:['a.js'],mu:[]});
 assert.deepEqual(khacNguon(A,{...A,'tai-nguyen/x.ttf':'2'}).mu,['tai-nguyen/x.ttf']);
 assert.deepEqual(khacNguon(A,{...A,'tai-nguyen/y.woff2':'1'}).mu,['tai-nguyen/y.woff2']);
 assert.deepEqual(khacNguon(A,{...A,'dong-co/nen.js':'2'}).mu,['dong-co/nen.js']);

 // 8. Dừng hỏi: đã xuất, từ nửa số khung, từ 300 khung. Xuất lần đầu và dựng tiếp lượt dở thì không hỏi.
 const p={frames:5340};
 assert.equal(canHoi(p,[[0,5339]],true),true);assert.equal(canHoi(p,[[0,2669]],true),true);
 assert.equal(canHoi(p,[[0,2668]],true),false);assert.equal(canHoi(p,[[0,5339]],false),false);
 assert.equal(canHoi({frames:90},[[0,89]],true),false);assert.equal(canHoi({frames:300},[[0,299]],true),true);
 console.log('PASS • kênh không nhìn thấy, luật dừng hỏi');
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
if(process.argv.includes('--gpu'))await (await import('./test-nguon14-gpu.mjs')).chay();
