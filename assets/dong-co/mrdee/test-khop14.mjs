// node dong-co/mrdee/test-khop14.mjs [--gpu] [--phim tệp.mp4]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {khopTay,khopChan,gapGoi,cung,gap,timLoi,dong,DAI,TAM_VOI} from './khop14.js';
import {roi,mocRoi,nem,daVuot,chong,doChong,nang} from './nhip14.js';
import {dongTac,DAI_N,MOC_N,nhipBac} from './dong-tac14.js';
import {hongX,beNgang} from './ong14.js';
import {check} from './actions14/catalog.js';
import {muonDang} from './actions14/player.js';

const root=path.resolve(import.meta.dirname,'../..');
// ---- phần tính ----
// Quần áo phải thấy đúng dáng của động tác kho, vẽ xong trả lại dáng gốc kể cả khi lỗi.
{const st={pose:1,anim:2,foot:3};muonDang(st,{pose:4,anim:5,foot:6},()=>assert.deepEqual(st,{pose:4,anim:5,foot:6}));assert.throws(()=>muonDang(st,{pose:7},()=>{throw Error('x')}));assert.deepEqual(st,{pose:1,anim:2,foot:3})}
for(const d of [.1,.3,.5,.7])assert(Math.abs(cung(d,gap(d,DAI))-DAI)<1e-4);
const dai=a=>{let s=0,p=[0,0];for(let i=1;i<=200;i++){const u=i/200,q=[u*a[0]+2*u*(1-u)*a[2],u*a[1]+2*u*(1-u)*a[3]];s+=Math.hypot(q[0]-p[0],q[1]-p[1]);p=q}return s};
for(const build of ['thin','normal','fat'])for(let x=-1.6;x<=1.6;x+=.1)for(let y=-3.4;y<=-.6;y+=.1)for(const bend of [0,.2]){
  const vao={pose:{},anim:{handR:[x,y,1],bend}},cu=structuredClone(vao),r=khopTay({build},vao);
  assert.deepEqual(vao,cu);
  const a=r.pose.armR,d=Math.hypot(a[0],a[1]),l=dai(a);
  assert(a.every(Number.isFinite)&&d<=TAM_VOI+1e-6&&l<=TAM_VOI*1.03,build+' '+x+' '+y+' '+l);
  if(r.tin.R.hut<1e-9)assert(Math.hypot(r.tin.R.tay[0]-x,r.tin.R.tay[1]-y)<1e-6,'tay phải chạm đúng đích');
  assert(Math.abs(r.anim.bend-bend)<=.2401);
}
// Đường tay liền mạch: đích dời 1 phần trăm thì khuỷu không được giật.
for(let g=0;g<360;g+=5){let c;for(let i=0;i<=120;i++){const h=.25+i*.008,q=khopTay({},{pose:{},anim:{handR:[.32+h*Math.cos(g*Math.PI/180),-2.02+h*Math.sin(g*Math.PI/180),1]}}).tin.R;if(c)assert(Math.hypot(q.khuyu[0]-c[0],q.khuyu[1]-c[1])<.05);c=q.khuyu}}
// Bàn tay đi vòng quanh vai, kể cả sát vai: khuỷu không được chạy nhanh quá hai lần bàn tay.
for(const s of [-1,1])for(const r of [.12,.2,.3,.45,.6,.72]){let c;for(let g=0;g<=720;g++){const a=g*Math.PI/360,q=khopTay({},{pose:{},anim:{[s<0?'handL':'handR']:[s*.32+r*Math.cos(a),-2.02+r*Math.sin(a),1]}}).tin[s<0?'L':'R'];
  if(c){const h=Math.hypot(q.tay[0]-c.tay[0],q.tay[1]-c.tay[1]),k=Math.hypot(q.khuyu[0]-c.khuyu[0],q.khuyu[1]-c.khuyu[1]);assert(k<h*2.2+.002,'khuỷu xoay nhanh r='+r+' góc '+g/2+' tỉ lệ '+(k/h).toFixed(2))}c=q}}
{const nghi=khopTay({},{pose:{},anim:{}});assert.deepEqual(nghi.pose.armL.slice(0,3).map(v=>+v.toFixed(3)),[-.2,.7,.12]);
 const chan=khopTay({},{pose:{},anim:{handR:[.3,-1.7,1]}},{chiChan:true}).pose.armR;assert.equal(chan[2],-.12);
 const ep=k=>khopTay({},{pose:{},anim:{handR:[.35,-1.7,1],khuyu:{R:k}}}).pose.armR[2];assert(ep(1)>0&&ep(-1)<0)}
// Rơi: chạm đúng lúc, nảy thấp dần, nằm yên. Ném đúng hai đầu.
{const o={cao:1.2,nay:.35},m=mocRoi(o);assert(Math.abs(m[0][0]-Math.sqrt(2.4/9.8))<1e-9);assert.equal(roi(0,o).y,1.2);assert(roi(m[2][0]+.1,o).yen);
 for(let t=0;t<2;t+=.01)assert(roi(t,o).y>=-1e-9);for(const [t] of m)assert(roi(t+1e-6,o).y<1e-3);
 assert.deepEqual(nem(0,[0,1,0],[2,.5,1],.8),[0,1,0]);nem(.8,[0,1,0],[2,.5,1],.8).forEach((v,i)=>assert(Math.abs(v-[2,.5,1][i])<1e-9))}
{let min=0,max=0;for(let u=0;u<=1;u+=.01){min=Math.min(min,daVuot(u));max=Math.max(max,daVuot(u))}assert(min<-.05&&max>1.05&&Math.abs(daVuot(1)-1)<1e-9&&daVuot(0)===0);assert(nang(.2)<.2&&nang(.8)>.8)}
{const D=[.1,.1,.08,.12],c=chong(D,1),d0=doChong(D,0),d9=doChong(D,9);assert.equal(c.length,4);d0.forEach((p,i)=>i<3||assert(p.y>.25));d9.forEach(p=>assert(p.yen));
 for(const n of [3,4,6,9]){const H=Array.from({length:n},(_,i)=>.08+.01*(i%4)),R=.3,e=doChong(H,9,{rong:R});
  // Đổ xong không món nào xuyên món nào, món nào cũng có chỗ tựa.
  for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert(Math.abs(e[i].x-e[j].x)>=R-1e-6||e[i].y>=e[j].y+H[j]-1e-6||e[j].y>=e[i].y+H[i]-1e-6,'hộp xuyên nhau '+n+' '+i+' '+j);
  e.forEach((p,i)=>assert(p.y<1e-9||e.some((q,j)=>j!==i&&Math.abs(q.x-p.x)<R/2&&Math.abs(q.y+H[j]-p.y)<1e-6),'hộp lơ lửng '+n+' '+i))}}
// Động tác: bắt đầu và kết thúc hợp lý, từng khung liền mạch.
for(const code of Object.keys(DAI_N)){
  check({code});assert.throws(()=>check({code,skin:'x'}));assert(MOC_N[code].every(([t])=>t>0&&t<=DAI_N[code]));
  let c,cg;for(let t=0;t<=DAI_N[code]+.2;t+=1/60){const q=dongTac(code,t);if(q.goi){const g=khopChan({},{foot:q.foot,anim:q},q.huong);if(cg)for(const k of ['legL','legR','goiL','goiR'])assert(Math.abs(g[k]-cg[k])*(k[0]==='g'?.4:1)<.2,code+' gối giật '+k+' lúc '+t.toFixed(2)+' '+(g[k]-cg[k]).toFixed(2));cg=g}
    for(const k of ['dx','foot','lean','bend','cao','le','footL','footR'])if(c&&q[k]!==undefined&&c[k]!==undefined)assert(Math.abs(q[k]-c[k])<.2,code+' '+k+' giật lúc '+t.toFixed(2));c=q}
}
for(const code of ['N01','N03']){const a=dongTac(code,0),b=dongTac(code,9);assert(Math.abs(a.foot-2.68)<1e-6&&Math.abs(b.foot-2.68)<.01);assert(Math.abs(b.bend)<1e-6)}
// Khớp gối thật: đùi bằng ống chân, tổng dài không đổi, gối luôn ở phía mặt.
for(const [foot,anim] of [[2.68,{footL:.2,footR:-.3}],[2.3,{footL:.4,footR:-.4}],[2.1,{footL:.1,footR:.5,liftR:.4}],[2.68,{footL:.3,footR:0,liftL:.5}]]){
  const a={xoay:1,...anim},g=gapGoi({},{foot,anim:a}),hip=hongX(.8*beNgang(1),1);
  for(const [s,k] of [[-1,'L'],[1,'R']]){
    const h=[s*hip,.04],c=[s*(hip+.02)+(a['foot'+k]||0),foot-1.41+.116-(a['lift'+k]||0)],d=Math.hypot(c[0]-h[0],c[1]-h[1]),K=g['gap'+k],x=Math.hypot(K[0]-h[0],K[1]-h[1]),y=Math.hypot(K[0]-c[0],K[1]-c[1]);
    assert(Math.abs(x-y)<1e-6);if(d<1.349)assert(Math.abs(x+y-1.349)<1e-6,'chân đổi dài');assert((K[0]-h[0])*(c[1]-h[1])-(K[1]-h[1])*(c[0]-h[0])>=-1e-9,'gối gập ngược');
  }
}
// Nhảy bậc: mỗi cú đáp đúng mặt bậc, lúc bay chân luôn cao hơn mép bậc.
for(const v of [{},{bac:2,rong:.9,cao:.5}]){const n=nhipBac(v.cao),b=v.bac||3,c=v.cao||.36,r=v.rong||.7;for(let i=1;i<=b;i++){const q=dongTac('N10',i*n.vong+1e-4,v);assert(Math.abs(q.cao-c*i)<.02&&Math.abs(q.dx-r*i)<.02)}
  for(let t=0;t<b*n.vong;t+=.01){const q=dongTac('N10',t,v);for(const k of ['L','R']){const x=q.dx+q['foot'+k]+.17,y=q.cao+q['lift'+k],mat=c*Math.max(0,Math.min(b,Math.floor(x/r+.5)));if(q.bay)assert(y>mat-.03,'vấp mép bậc '+t.toFixed(2)+' '+y.toFixed(2)+' '+mat.toFixed(2))}}}
// Bàn chân trụ của cú vấp đứng yên trên đất.
{let c;for(let t=0;t<1.4;t+=1/30){const q=dongTac('N01',t),p={L:q.dx+q.footL,R:q.dx+q.footR};if(c)for(const k of ['L','R'])if(q['lift'+k]<.001&&c.q['lift'+k]<.001)assert(Math.abs(p[k]-c.p[k])<.03,'N01 chân trượt '+t.toFixed(2)+' '+(p[k]-c.p[k]));c={q,p}}}
console.log('PASS · chiều dài tay, chạm đích, khuỷu liền mạch, rơi nảy, nhịp, động tác N');

if(process.argv.includes('--gpu')||process.argv.includes('--phim')){
 const {service}=await import('./server.mjs'),{moTrinhDuyet}=await import('../trinh-duyet.mjs'),{previewMotion}=await import('./motion14.mjs');
 const parent=fs.realpathSync(path.join(root,'VIDEO')),dir=fs.mkdtempSync(path.join(parent,'khop14-test-')),id=path.basename(dir);
 const file=f=>path.join(dir,f),read=f=>JSON.parse(fs.readFileSync(file(f),'utf8')),write=(f,x)=>fs.writeFileSync(file(f),typeof x==='string'?x:JSON.stringify(x));
 let server,browser;
 try{
  execFileSync('python',['-I','-X','utf8','dong-co/scripts/khoi_tao.py','video','.',id],{cwd:root,windowsHide:true});
  const src=read('ke-hoach-v9.json');assert.equal(src.khop14,1,'tập mới phải bật khop14');
  const lap=()=>execFileSync(process.execPath,['dong-co/lap-v9.mjs',dir],{cwd:root,windowsHide:true,encoding:'utf8',stdio:'pipe'});
  // Bỏ cờ ở tập chưa có timeline thì bị chặn, để không lặng lẽ quay về tay giãn.
  {const {khop14,...thieu}=src;fs.rmSync(file('timeline-v9.json'),{force:true});write('ke-hoach-v9.json',thieu);assert.throws(lap,/khop14/)}
  const may=x=>({eye:[x,1.25,5.9],look:[x,.82,0],fov:36,hold:true}),vai=(x,o={})=>({pos:[x,0,0],expr:'neutral',...o});
  Object.assign(src,{duration:10.2,props:{coc:{pos:[-.5,1.02,.2],owner:'an',side:'R',power:0}},anchors:{},gallops:[],ambience:[],rooms14:{},
   events:[{id:'dat',kind:'place',at:2,actor:'an',prop:'coc',to:[-.17,.8,.25],lead:14,release:10}],
   cast:{an:{identity:'an'},be:{identity:'be'}},shots:[
   {id:'A',start:0,room:'khu',time:'day',purpose:'Cầm và đặt cốc',show:['coc'],actors:{an:vai(-.6),be:vai(.6,{expr:'happy'})},camera:may(0)},
   {id:'B',start:3,room:'khu',time:'day',purpose:'Vấp và ngồi bệt',show:[],actors:{an:vai(-.75),be:vai(.4)},camera:may(0)},
   {id:'C',start:5.4,room:'khu',time:'sunset',purpose:'Ngã ngửa',show:[],actors:{an:vai(.7)},camera:may(0)},
   {id:'D',start:7.8,room:'khu',time:'day',purpose:'Nhảy xuống làm đổ chồng hộp',show:[],actors:{be:vai(.45)},camera:may(0)}]});
  write('ke-hoach-v9.json',src);
  const an={tailoring:'detail',shirt:'shirtLong',color:'#b5cee5',pants:'officeDrapeM',pantsColor:'#302943',watch:'classic'},be={tailoring:'detail',shirt:'tee',color:'#d06a4a',pants:'denim'},dien=(e,code,start)=>({...e,action14:{code,start}});
  write('mrdee.json',{version:11,shots:{A:{actors:{an,be}},B:{actors:{an:dien(an,'N01',.3),be:dien(be,'N04',.5)}},C:{actors:{an:dien(an,'N02',.6)}},D:{actors:{be:dien(be,'N03',.4)}}}});
  write('cast.js',"window.CAST={an:{name:'An',build:'normal',seed:21,shoes:'#282637',body:{color:'#416795',dark:'#202638'}},be:{name:'Bé',build:'thin',seed:62,shoes:'#433831',body:{color:'#b26448',dark:'#302722'}}};window.CAST.sage=window.V10Lao;");
  write('canh.js',`import * as T from 'three';import {chong,doChong} from '../../dong-co/mrdee/nhip14.js';
   const hop=(g,w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.7}));m.castShadow=m.receiveShadow=true;g.add(m);return m};
   export async function build(api){const g=api.room('khu');hop(g,8,.1,6,'#b99a76').position.set(0,-.05,0);hop(g,8,4,.1,'#d9c8a8').position.set(0,2,-1.4);
    const ban=hop(g,.46,.8,.4,'#7c5236');ban.position.set(-.05,.4,.3);
    const coc=new T.Group(),than=new T.Mesh(new T.CylinderGeometry(.055,.045,.13,24),new T.MeshStandardMaterial({color:'#e9d9b5',roughness:.3}));than.position.y=.065;than.castShadow=true;coc.add(than);
    api.prop('coc',coc,{grip:[0,.065,0],ground:.8,width:.16,depth:.12});
    const thung=hop(g,.34,.24,.2,'#c98a4b'),D=[.13,.12,.14,.12,.11,.1],mau=['#9c4a3a','#3f7a78','#d09a3a','#5a6f9a','#a8674a','#70925a'],T0=9.06;
    const chongHop=D.map((h,i)=>hop(g,.3-.012*i,h,.24,mau[i]));
    api.perform10=ctx=>{const {id,st,t,shot}=ctx;const hong=window.__hong;
     if(shot.id==='A'&&id==='be'){const y=.92+.12*Math.sin(t*2.2),p=[.6,y,.24];thung.position.set(...p);
      api.khop14.cham(ctx,'L',[p[0]-.17,y,.3],{vat:thung});api.khop14.cham(ctx,'R',[p[0]+.17,y,.3],{vat:thung});
      if(hong==='xa')api.khop14.cham(ctx,'R',[2.6,1.2,.2]);if(hong==='giat'&&Math.floor(t*30)%2)st.anim.khuyu={L:1,R:-1};
      if(hong==='truot')st.x+=t*.9;if(hong==='lun')st.anim.liftL=-.1;if(hong==='bay')st.anim.liftL=st.anim.liftR=.2}};
    api.animate=({t})=>{ban.visible=thung.visible=t<3;const P=t<T0?chong(D,t):doChong(D,t-T0,{t0:T0,huong:-1,rong:.3});
     chongHop.forEach((m,i)=>{m.visible=t>=7.8;const p=P[i],h=D[i]/2;m.position.set(-.1+p.x,p.y+h,.35);m.rotation.z=p.goc})};
    window.fixture=api}`);
  lap();
  const p=read('timeline-v9.json');assert(p.shots.every(s=>s.inputs11['../../dong-co/mrdee/khop14.js']));
  server=service();await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await moTrinhDuyet(540,960);
  const url='http://127.0.0.1:'+server.address().port+'/VIDEO/'+id+'/video.html',page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});
  await page.goto(url+'?quality=proxy');await page.waitForFunction(()=>document.title==='ready'||document.title.startsWith('error:'),{timeout:60000});assert.equal(await page.title(),'ready',errors.join('\n'));
  const soi=hong=>page.evaluate(h=>{window.__hong=h;const S=[['A',0,89],['B',90,161],['C',162,233],['D',234,305]];return S.flatMap(([shot,a,b])=>Array.from({length:b-a+1},(_,i)=>({f:a+i,shot,vai:structuredClone(window.__soiKhop((a+i)/30))})))},hong).then(timLoi);
  // Máy soi phải đi theo thời gian và thấy đủ vai trong khung.
  const nk=await page.evaluate(()=>{window.__hong='';return [.5,1].map(t=>structuredClone(window.__soiKhop(t)))});
  assert.deepEqual(Object.keys(nk[0]).sort(),['an','be']);assert(Math.abs(nk[0].be.R.tay[1]-nk[1].be.R.tay[1])>.01,'máy soi đứng hình');
  const sach=await soi('');assert.deepEqual(sach.map(dong),[],'phim đúng không được báo lỗi');
  for(const [h,mau] of [['xa',/tay phải hụt vật/],['giat',/khuỷu (trái|phải) giật/],['truot',/người trôi mà chân không bước/],['lun',/chân trái lún đất/],['bay',/hai chân hở đất/]]){
   const l=(await soi(h)).map(dong);assert(l.some(x=>mau.test(x)),h+': '+l.join('\n'));console.log('  bắt đúng · '+l.find(x=>mau.test(x)))}
  // Nắm tay: hiện khi đang cầm, tắt khi đã buông, soi khớp không làm đổi hình.
  const nam=await page.evaluate(()=>{window.__hong='';const dem=t=>{renderAt(t);const o=[];fixture.scene.traverse(m=>{if(m.name?.startsWith('nam-tay')&&m.visible)o.push(m.name.slice(8))});return o.sort()},c=Object.assign(document.createElement('canvas'),{width:540,height:960}),g=c.getContext('2d',{willReadFrequently:true}),anh=t=>{renderAt(t);g.drawImage(fixture.canvas,0,0,540,960);return g.getImageData(0,0,540,960).data.slice()},
   // Card đồ họa có thể làm tròn lệch 1/255 giữa hai lần tô cùng một nét, động cơ cũ cũng vậy.
   lech=(p,q)=>{let m=0;for(let i=0;i<p.length;i++)m=Math.max(m,Math.abs(p[i]-q[i]));return m};
   const truoc=anh(1);window.__soiKhop(2.5);return {cam:dem(1),buong:dem(2.8),giong:lech(truoc,anh(1))<=3}});
  assert.deepEqual(nam,{cam:['anR','beL','beR'],buong:['beL','beR'],giong:true});
  const phim=process.argv.indexOf('--phim');
  if(phim>0){
   const out=path.resolve(process.argv[phim+1]),kh=file('_khung');fs.mkdirSync(kh);
   for(let f=0;f<306;f++)fs.writeFileSync(path.join(kh,String(f).padStart(4,'0')+'.jpg'),Buffer.from((await page.evaluate(t=>{renderAt(t);return fixture.canvas.toDataURL('image/jpeg',.92)},f/30)).split(',')[1],'base64'));
   const r=spawnSync('ffmpeg',['-y','-v','error','-framerate','30','-i',path.join(kh,'%04d.jpg'),'-c:v','libx264','-crf','18','-pix_fmt','yuv420p',out],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);console.log('Phim thử',out);
  }else{
   // Bước rà trước khi xuất cũng phải chặn phim có lỗi khớp.
   await previewMotion(url,p,[[0,20]],dir);
   write('canh.js',fs.readFileSync(file('canh.js'),'utf8').replace("const hong=window.__hong","const hong='xa'"));lap();
   await assert.rejects(previewMotion(url,read('timeline-v9.json'),[[0,20]],dir),/Khớp tay chân sai trước render · A · be · tay phải hụt vật/);
  }
  assert.deepEqual(errors,[]);console.log('PASS · nắm tay trong 3D, máy soi bắt năm loại lỗi, chặn trước khi xuất');
 }finally{
  if(browser)await browser.close();if(server){server.closeAllConnections();server.close()}
  const real=fs.realpathSync(dir);assert.equal(path.dirname(real),parent);assert.match(path.basename(real),/^khop14-test-[a-z0-9]+$/i);fs.rmSync(real,{recursive:true,force:true});
 }
}
