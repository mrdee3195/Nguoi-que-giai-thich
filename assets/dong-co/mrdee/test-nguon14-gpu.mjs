// Gọi qua test-nguon14.mjs --gpu. Dựng thật một tập thử 6 cảnh, 30 khung, hai phòng xen kẽ, theo đúng lệnh xuất của phim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawnSync,spawn} from 'node:child_process';
import {digest} from './catalog.mjs';
import {khoNguon,banCuaKhoa} from './nguon14.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
// Cùng nguồn, cùng khung thì màu trung bình lệch dưới mức này.
const MAU=1;
export async function chay(){
 const dir=fs.mkdtempSync(path.join(root,'VIDEO/nguon14-test-')),id=path.basename(dir),out=path.join(dir,'_tmp_frames/mrdee');
 const file=n=>path.join(dir,n),doc=n=>JSON.parse(fs.readFileSync(file(n),'utf8')),ghi=(n,a)=>fs.writeFileSync(file(n),typeof a==='string'?a:JSON.stringify(a,null,1));
 const lap=()=>JSON.parse(execFileSync(process.execPath,['dong-co/lap-v9.mjs',dir],{cwd:root,windowsHide:true,encoding:'utf8',stdio:'pipe'}));
 const xuat=(...co)=>{
   const t=Date.now(),r=spawnSync(process.execPath,['dong-co/mrdee/server.mjs','export',dir,...co],{cwd:root,windowsHide:true,encoding:'utf8'});
   const gon=(r.stdout+r.stderr).split('\n').filter(l=>/^(Sẽ|Giữ|Tệp|Lý do|Dừng|Đủ|Không)/.test(l));
   console.log('  '+((Date.now()-t)/1000).toFixed(0)+' giây · '+gon.join('\n  '));
   if(![0,3].includes(r.status)){const l=path.join(out,'render.log');console.log((r.stdout+r.stderr).slice(-1500),fs.existsSync(l)?fs.readFileSync(l,'utf8').slice(-1500):'')}
   return {ma:r.status,ra:r.stdout};
 };
 // Chạy lệnh xuất rồi tự ngắt cả cây tiến trình của chính nó khi điều kiện đạt.
 const ngat=(co,dung)=>new Promise((ok,fail)=>{
   const c=spawn(process.execPath,['dong-co/mrdee/server.mjs','export',dir,...co],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});let ra='',xong=false;
   c.stdout.on('data',b=>{ra+=b});c.stderr.on('data',b=>{ra+=b});
   const han=setTimeout(()=>het('quá 150 giây'),150000),nhin=setInterval(()=>{if(!xong&&dung(ra)){xong=true;giet()}},150);
   const giet=()=>spawnSync('taskkill',['/PID',String(c.pid),'/T','/F'],{windowsHide:true}),het=l=>{clearTimeout(han);clearInterval(nhin);if(!xong){giet();fail(Error(l+'\n'+ra.slice(-1500)))}};
   c.once('close',code=>{if(!xong)return het('dừng sớm, mã '+code);clearTimeout(han);clearInterval(nhin);ok(ra)});
 });
 const anh=()=>Array.from({length:30},(_,f)=>digest(fs.readFileSync(path.join(out,'f'+String(f).padStart(4,'0')+'.jpg'))));
 const khoa=()=>doc('timeline-v9.json').shots.map(s=>s.cacheKey);
 // Cảnh nào có khung thay trên đĩa. Dựng lại luôn ra byte khác vì hạt ngẫu nhiên, nên trùng byte nghĩa là được giữ.
 const thay=(a,b)=>[0,1,2,3,4,5].filter(i=>a.slice(i*5,i*5+5).some((x,j)=>x!==b[i*5+j]));
 // Lệch màu trung bình lớn nhất trong ba kênh giữa hai bộ khung. Hạt nhiễu của lớp bóng khuất tự triệt tiêu khi lấy trung bình.
 const lechMau=(A,B,khung)=>JSON.parse(execFileSync('python',['-I','-c',`import sys,json
from PIL import Image,ImageStat
a,b,*k=sys.argv[1:]
m=lambda d,n:ImageStat.Stat(Image.open(d+'/f%04d.jpg'%int(n)).convert('RGB')).mean
print(json.dumps(max(abs(x-y) for n in k for x,y in zip(m(a,n),m(b,n)))))`,A,B,...khung.map(String)],{windowsHide:true,encoding:'utf8'}));
 // Gọi thẳng một bản render.mjs cho dải a-b như khi vá tay, khung ghi vào thư mục riêng.
 const dungRieng=async(lenh,ten,a,b)=>{
  const ra=file('_tmp_frames/'+ten);fs.mkdirSync(ra,{recursive:true});const luu=[];
  const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x'),f=path.join(root,decodeURIComponent(u.pathname));
   if(q.method==='POST'){const c=[];q.on('data',d=>c.push(d));q.on('end',()=>{luu.push(u.searchParams.get('name'));fs.writeFileSync(path.join(ra,path.basename(luu.at(-1))),Buffer.concat(c));r.end('ok')});return}
   if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}
   r.writeHead(200,{'Content-Type':{'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  try{const loi=await new Promise(ok=>{let s='';const c=spawn(process.execPath,[lenh,`http://127.0.0.1:${srv.address().port}/VIDEO/${id}/video.html`,String(a),String(b)],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});c.stdout.on('data',d=>s+=d);c.stderr.on('data',d=>s+=d);c.on('close',m=>ok(m?s:''))});assert.equal(loi,'')}
  finally{srv.closeAllConnections();srv.close()}
  assert.deepEqual(luu,Array.from({length:b-a+1},(_,i)=>'f'+String(a+i).padStart(4,'0')+'.jpg'),'chỉ được lưu đúng dải đã gọi');
  return ra;
 };
 const MOC=(tu,den,x)=>`// Lịch vai dùng chung cho mọi cảnh\nexport const lech=t=>t>=${tu}/30&&t<${den}/30?${x}:0;\n`;
 const KHU=(mau,ghiChu='')=>`// Bối cảnh dùng chung ${ghiChu}\nexport const TUONG='${mau}';\n`;
 try{
  execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true});
  const p=doc('ke-hoach-v9.json');
  Object.assign(p,{demo:false,duration:1,props:{},events:[],approved:Object.fromEntries(Object.keys(p.approved).map(k=>[k,true]))});
  p.assets.push('moc.js','khu.js');
  p.shots=Array.from({length:6},(_,i)=>({id:'S'+i,start:i/6,room:i%2?'san':'nha',time:i%2?'sunset':i?'day':'night',purpose:'Kiểm khóa nguồn '+i,layer:'doi',actors:{an:{pos:[-.2+.05*i,0,0]}},show:[],
    camera:{eye:[.2*(i%3-1),1.3,3-.1*i],look:[0,1,0],angle:'goc'+i,hold:true}}));
  ghi('ke-hoach-v9.json',p);
  ghi('voice/loi-doc.txt','Đạo');ghi('voice/moc-chu.json',[{w:'Đạo',role:'narrator',line:0,s:0,e:.5}]);ghi('voice/doan.json',[]);ghi('voice/thoai.json',[]);
  const wav=Buffer.alloc(44+96000);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  [[16,16,4],[20,1,2],[22,1,2],[24,48000,4],[28,96000,4],[32,2,2],[34,16,2]].forEach(([o,v,n])=>wav.writeUIntLE(v,o,n));wav.write('data',36);wav.writeUInt32LE(96000,40);
  fs.writeFileSync(file('voice/voice-sach.wav'),wav);
  ghi('moc.js',MOC(0,0,0));ghi('khu.js',KHU('#b8c0b7'));
  ghi('canh.js',`import {THREE as T} from '../../dong-co/dong-co.js';
import {lech} from './moc.js';
import {TUONG} from './khu.js';
export async function build(api){
 const hop=(g,x,y,z,w,h,d,color)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.8}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m};
 const nha=api.room('nha'),san=api.room('san');let dau;
 for(const g of [nha,san])hop(g,0,-.05,0,9,.1,9,'#8f7a5e');
 const tuong=hop(nha,0,1.4,-1.5,7,2.9,.1,TUONG);hop(san,-1.1,.5,-.8,.6,1,.6,'#7d5b45');hop(san,1.4,.9,-1.2,.3,1.8,.3,'#5f7a4a');
 // Khoá giả: phim vẽ từ cảnh khác S0 thì tường tối hẳn. Thay cho mọi trạng thái lỡ khoá theo cảnh vẽ đầu tiên.
 const cu=api.perform10;api.perform10=ctx=>{dau??=ctx.shot.id;if(dau!=='S0')tuong.material.color.set('#20242a');cu?.call(api,ctx);ctx.st.x+=lech(ctx.t)};
}
`);
  assert.ok(lap().ready);

  console.log('1. Xuất lần đầu');
  let r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 6\/6 cảnh, 30\/30 khung/);
  const kho=khoNguon(dir),k0=khoa(),ban=banCuaKhoa(kho,k0[0]);
  assert.ok(ban.du());for(const n of ['@/moc.js','@/khu.js','@/canh.js','@/timeline-v9.json','dong-co/dong-co.js','dong-co/v9.js'])assert.ok(ban.tep[n],'chưa chụp '+n);

  console.log('1b. Cảnh S2 dựng riêng phải cùng màu với lượt dựng liền từ khung 0');
  const lien=file('_tmp_frames/lien'),S2=[10,11,12,13,14];fs.cpSync(out,lien,{recursive:true});
  fs.rmSync(path.join(out,'f0012.jpg'));
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 1\/6 cảnh, 1\/30 khung · S2\n/);
  const mauHang=lechMau(out,lien,[12]);console.log('  qua lệnh xuất lệch '+mauHang.toFixed(2)+' mức');
  const mauTay=lechMau(await dungRieng('dong-co/render.mjs','rieng',10,14),lien,S2);console.log('  gọi thẳng render.mjs lệch '+mauTay.toFixed(2)+' mức');
  const goc=fs.readFileSync(path.join(root,'dong-co/render.mjs'),'utf8'),boLam=goc.replace('lam=!!plan&&expected>0;','lam=false;');
  fs.writeFileSync(file('_tmp_frames/render-bo.mjs'),boLam.replace(/from '\.\/([^']+)'/g,(_,n)=>`from '${pathToFileURL(path.join(root,'dong-co',n))}'`));
  const mauBo=lechMau(await dungRieng(file('_tmp_frames/render-bo.mjs'),'bo',10,14),lien,S2);console.log('  bỏ bước vẽ khung 0 thì lệch '+mauBo.toFixed(2)+' mức');
  assert.ok(mauHang<MAU,'lệnh xuất làm lệch màu '+mauHang);assert.ok(mauTay<MAU,'render.mjs làm lệch màu '+mauTay);
  assert.notEqual(boLam,goc,'không tìm thấy dòng vẽ khung 0 trong render.mjs');assert.ok(mauBo>3*MAU,'bỏ bước vẽ khung 0 mà vẫn khớp thì phép thử này không bắt được lỗi: '+mauBo);
  const a=anh();

  console.log('2. Sửa lịch vai từ khung 16 tới 18, nằm trong cảnh S3');
  ghi('moc.js',MOC(16,19,.12));lap();const k1=khoa();
  assert.ok(k0.every((k,i)=>k!==k1[i]),'mọi cảnh phải đổi khóa thì phép thử mới có nghĩa');
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 1\/6 cảnh, 5\/30 khung · S3\n/);assert.match(r.ra,/Giữ 5 cảnh/);assert.match(r.ra,/moc\.js/);
  const b=anh();assert.deepEqual(thay(a,b),[3]);
  // Khung dựng thử để so với ảnh cũ cũng phải vẽ khung 0 trước. Thiếu bước đó thì cảnh ngày lệch trung bình trên 30 mức.
  const chung=doc('_tmp_frames/mrdee/'+fs.readdirSync(out).filter(n=>n.startsWith('bang-chung-')).sort().at(-1)).canh;
  console.log('  khung dựng thử lệch nhiều nhất từng ô: '+chung.map(c=>c.id+' '+c.lech).join(', '));
  assert.deepEqual(chung.map(c=>c.id),['S0','S1','S2','S4','S5']);assert.ok(chung.every(c=>c.lech<mauBo),'khung dựng thử lệch màu');

  console.log('3. Đổi màu tường dùng chung của phòng nha');
  ghi('khu.js',KHU('#b9c0b7'));lap();
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 3\/6 cảnh, 15\/30 khung · S0, S2, S4\n/);
  const c=anh();assert.deepEqual(thay(b,c),[0,2,4]);

  console.log('4. Chỉ sửa chú thích');
  ghi('khu.js',KHU('#b9c0b7','của hai phòng'));lap();
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 0\/6 cảnh, 0\/30 khung/);assert.deepEqual(thay(c,anh()),[]);
  const proof=doc('_tmp_frames/mrdee/complete.json');assert.deepEqual(proof.keys,khoa());

  console.log('4b. Đổi giờ cảnh mở phim từ đêm sang ngày: chỉ cảnh đó dựng lại, cảnh khác giữ nguyên độ sáng');
  const k4=khoa(),cu4=file('_tmp_frames/cu4');fs.cpSync(out,cu4,{recursive:true});p.shots[0].time='day';ghi('ke-hoach-v9.json',p);lap();
  assert.deepEqual(khoa().map((k,i)=>k!==k4[i]),[true,false,false,false,false,false]);
  for(const f of ['f0012.jpg','f0017.jpg'])fs.rmSync(path.join(out,f));
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 3\/6 cảnh, 7\/30 khung · S0, S2, S3\n/);
  const mauDau=lechMau(out,cu4,[12,17]);console.log('  cảnh ngày và cảnh chiều dựng lại lệch '+mauDau.toFixed(2)+' mức');
  assert.ok(mauDau<MAU,'độ sáng cảnh khác đổi theo giờ cảnh mở phim: '+mauDau);

  console.log('5. Mất bản chụp nguồn thì dựng lại hết, không đoán');
  fs.appendFileSync(path.join(kho,'khoa.jsonl'),khoa().map(key=>JSON.stringify({key,ban:null})+'\n').join(''));
  ghi('khu.js',KHU('#b9c0b7','của cả hai phòng'));lap();
  r=xuat();assert.equal(r.ma,0);assert.match(r.ra,/Sẽ dựng lại 6\/6 cảnh, 30\/30 khung/);assert.match(r.ra,/chưa có bản chụp nguồn/);assert.match(r.ra,/Đủ 30 khung · dùng lại 0 /);

  console.log('6. Phim đã xuất mà sắp dựng lại cả phim thì dừng hỏi');
  p.duration=12;p.shots.forEach((s,i)=>{s.start=2*i});ghi('ke-hoach-v9.json',p);lap();
  const d=anh();r=xuat();assert.equal(r.ma,3);assert.match(r.ra,/Dừng · phim đã xuất mà sắp dựng lại 6\/6 cảnh, 360\/360 khung/);assert.deepEqual(anh(),d);
  const f=spawnSync(process.execPath,['dong-co/mrdee/flow14.mjs','VIDEO/'+id,'movie'],{cwd:root,windowsHide:true,encoding:'utf8'});
  assert.equal(f.status,3);assert.match(f.stdout,/--dung-lai-het/);assert.deepEqual(anh(),d);

  console.log('7. Đồng ý dựng lại hết, bị ngắt ở cảnh thứ ba, rồi sửa chú thích và chạy tiếp');
  const dem=()=>fs.readFileSync(path.join(out,'verified.jsonl'),'utf8').split(khoa()[2]).length-1;
  await ngat(['--dung-lai-het'],()=>dem()>=5);
  assert.ok(dem()<60,'phải ngắt khi cảnh S2 còn dở');
  ghi('khu.js',KHU('#b9c0b7','của hai căn phòng'));lap();
  const ra=await ngat([],text=>/Sẽ dựng lại.*\n/.test(text));
  console.log('  '+ra.split('\n').filter(l=>/^(Sẽ|Giữ|Lý do)/.test(l)).join('\n  '));
  assert.match(ra,/Sẽ dựng lại 4\/6 cảnh, 240\/360 khung · S2, S3, S4, S5/);
  console.log('PASS • sửa lịch một vai, sửa bối cảnh chung, sửa chú thích, khớp màu dải giữa phim, đổi giờ cảnh đầu, mất bản chụp, dừng hỏi, đồng ý, bị ngắt');
 }finally{
  // Chỉ xoá thư mục do phép thử này tạo.
  if(path.basename(dir).startsWith('nguon14-test-')&&!process.argv.includes('--giu'))fs.rmSync(dir,{recursive:true,force:true,maxRetries:8,retryDelay:300});
 }
}
